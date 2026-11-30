<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessCvAnalysisJob;
use App\Models\AiUsageLog;
use App\Models\AnalysisReport;
use App\Models\CvAnalysis;
use App\Models\CvDocument;
use App\Models\JobDescription;
use App\Models\JobMatch;
use App\Services\CvAnalysisService;
use App\Services\CvParsingService;
use App\Services\JobMatchingService;
use App\Services\ReportExportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class CvAnalysisController extends Controller
{
    public function upload(Request $request, CvParsingService $parsingService): RedirectResponse
    {
        $request->validate([
            'cv_file' => ['required', 'file', 'mimes:pdf', 'max:10240'],
        ], [
            'cv_file.required' => 'Silakan pilih file PDF CV untuk diunggah.',
            'cv_file.file' => 'Unggahan harus berupa file dokumen yang valid.',
            'cv_file.mimes' => 'Format file tidak didukung. Hanya file PDF yang diperbolehkan.',
            'cv_file.max' => 'Ukuran file melebihi batas maksimum 10 MB.',
        ]);

        $file = $request->file('cv_file');
        $originalFilename = $file->getClientOriginalName();
        $storedFilename = Str::uuid()->toString() . '.pdf';
        $relativePath = 'cv_documents/' . $storedFilename;

        Storage::disk('local')->putFileAs('cv_documents', $file, $storedFilename);
        $absolutePath = Storage::disk('local')->path($relativePath);

        $document = CvDocument::create([
            'original_filename' => $originalFilename,
            'stored_filename' => $storedFilename,
            'file_path' => $relativePath,
            'mime_type' => $file->getClientMimeType() ?: 'application/pdf',
            'file_size' => $file->getSize(),
            'extracted_text' => null,
            'extraction_status' => 'extracting',
        ]);

        $extraction = $parsingService->extractFromPath($absolutePath);

        if ($extraction['status'] === 'scanned_pdf') {
            $document->update([
                'extracted_text' => $extraction['text'],
                'extraction_status' => 'scanned_pdf',
            ]);

            return redirect()
                ->route('analyzer')
                ->with('error', $extraction['error']);
        }

        if ($extraction['status'] !== 'completed' || empty($extraction['text'])) {
            $document->update([
                'extracted_text' => null,
                'extraction_status' => 'failed',
            ]);

            return redirect()
                ->route('analyzer')
                ->with('error', $extraction['error'] ?? 'Gagal mengekstrak teks dari dokumen PDF.');
        }

        $document->update([
            'extracted_text' => $extraction['text'],
            'extraction_status' => 'completed',
        ]);

        if ($request->boolean('start_analysis', true)) {
            $analysis = CvAnalysis::create([
                'cv_document_id' => $document->id,
                'overall_score' => null,
                'summary' => null,
                'analysis_status' => 'pending',
                'ai_model' => (string) config('services.gemini.model', 'gemini-2.5-flash'),
                'analysis_version' => '2.0.0',
                'error_message' => null,
            ]);

            ProcessCvAnalysisJob::dispatch($analysis->id);

            return redirect()
                ->route('analyses.show', $analysis->id)
                ->with('success', 'Dokumen CV berhasil diekstrak dan dikirim ke antrean analisis AI.');
        }

        return redirect()
            ->route('analyzer')
            ->with('success', 'Dokumen CV berhasil diunggah dan teks PDF telah diekstrak.');
    }

    public function analyzeDocument(CvDocument $document): RedirectResponse
    {
        if ($document->extraction_status === 'scanned_pdf') {
            return redirect()
                ->route('analyzer')
                ->with('error', 'Dokumen ini adalah PDF hasil scan tanpa teks yang dapat dipilih (membutuhkan OCR).');
        }

        if ($document->extraction_status !== 'completed' || trim((string) $document->extracted_text) === '') {
            return redirect()
                ->route('analyzer')
                ->with('error', 'Dokumen ini tidak memiliki teks hasil ekstraksi yang valid untuk dianalisis.');
        }

        $analysis = CvAnalysis::create([
            'cv_document_id' => $document->id,
            'overall_score' => null,
            'summary' => null,
            'analysis_status' => 'pending',
            'ai_model' => (string) config('services.gemini.model', 'gemini-2.5-flash'),
            'analysis_version' => '2.0.0',
            'error_message' => null,
        ]);

        ProcessCvAnalysisJob::dispatch($analysis->id);

        return redirect()
            ->route('analyses.show', $analysis->id)
            ->with('success', 'Sesi analisis baru telah dijadwalkan pada background queue.');
    }

    public function show(CvAnalysis $analysis): Response
    {
        $analysis->load(['document', 'categories.feedback', 'reports']);

        $categories = $analysis->categories->map(function ($cat) {
            return [
                'id' => $cat->id,
                'category_key' => $cat->category_key,
                'category_name' => $cat->category_name,
                'weight' => $cat->weight,
                'score' => $cat->score,
                'interpretation' => CvAnalysisService::interpretScore($cat->score),
                'evaluation' => $cat->evaluation,
                'strengths' => $cat->feedback
                    ->where('feedback_type', 'strength')
                    ->pluck('explanation')
                    ->values(),
                'weaknesses' => $cat->feedback
                    ->where('feedback_type', 'weakness')
                    ->pluck('explanation')
                    ->values(),
                'recommendations' => $cat->feedback
                    ->where('feedback_type', 'recommendation')
                    ->pluck('explanation')
                    ->values(),
                'rewrites' => $cat->feedback
                    ->where('feedback_type', 'rewrite')
                    ->map(fn ($rw) => [
                        'id' => $rw->id,
                        'original_text' => $rw->original_text,
                        'suggested_text' => $rw->suggested_text,
                        'explanation' => $rw->explanation,
                    ])
                    ->values(),
            ];
        })->values();

        $atsCategory = $analysis->categories->firstWhere('category_key', 'ats_readability');
        $atsDetails = [
            'score' => $atsCategory?->score,
            'interpretation' => CvAnalysisService::interpretScore($atsCategory?->score),
            'evaluation' => $atsCategory?->evaluation,
            'issues' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_issue')->pluck('explanation')->values()
                : [],
            'recommendations' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_recommendation')->pluck('explanation')->values()
                : [],
            'technical_notes' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_technical_note')->pluck('explanation')->values()
                : [],
        ];

        $latestReport = $analysis->reports->sortByDesc('generated_at')->first();

        return Inertia::render('AnalysisResult', [
            'analysis' => [
                'id' => $analysis->id,
                'overall_score' => $analysis->overall_score,
                'interpretation' => CvAnalysisService::interpretScore($analysis->overall_score),
                'summary' => $analysis->summary,
                'analysis_status' => $analysis->analysis_status,
                'ai_model' => $analysis->ai_model,
                'analysis_version' => $analysis->analysis_version,
                'error_message' => $analysis->error_message,
                'completed_at' => $analysis->completed_at?->format('d M Y, H:i'),
                'created_at' => $analysis->created_at?->format('d M Y, H:i'),
                'has_report' => $latestReport !== null,
                'report_generated_at' => $latestReport?->generated_at?->format('d M Y, H:i'),
                'document' => $analysis->document ? [
                    'id' => $analysis->document->id,
                    'original_filename' => $analysis->document->original_filename,
                    'file_size_kb' => round($analysis->document->file_size / 1024, 1),
                    'extraction_status' => $analysis->document->extraction_status,
                    'extracted_preview' => Str::limit((string) $analysis->document->extracted_text, 600),
                ] : null,
                'categories' => $categories,
                'ats' => $atsDetails,
            ],
        ]);
    }

    public function downloadReport(
        CvAnalysis $analysis,
        ReportExportService $reportService
    ): StreamedResponse|RedirectResponse {
        if ($analysis->analysis_status !== 'completed') {
            return redirect()
                ->route('analyses.show', $analysis->id)
                ->with('error', 'Laporan PDF hanya dapat diunduh setelah analisis CV selesai.');
        }

        try {
            $report = $reportService->getOrGenerateReport($analysis);

            if (! Storage::disk('local')->exists($report->report_path)) {
                $report = $reportService->getOrGenerateReport($analysis, forceRegenerate: true);
            }

            if (! Storage::disk('local')->exists($report->report_path)) {
                return redirect()
                    ->route('analyses.show', $analysis->id)
                    ->with('error', 'File laporan PDF tidak ditemukan di penyimpanan lokal.');
            }

            $baseFilename = $analysis->document
                ? pathinfo($analysis->document->original_filename, PATHINFO_FILENAME)
                : 'cv-analysis-' . $analysis->id;

            $downloadName = Str::slug($baseFilename) . '-laporan-evaluasi.pdf';

            return Storage::disk('local')->download($report->report_path, $downloadName, [
                'Content-Type' => 'application/pdf',
            ]);
        } catch (Throwable $e) {
            return redirect()
                ->route('analyses.show', $analysis->id)
                ->with('error', 'Gagal membuat laporan PDF: ' . $e->getMessage());
        }
    }

    public function storeJobMatch(
        Request $request,
        JobMatchingService $jobMatchingService
    ): RedirectResponse {
        $validated = $request->validate([
            'cv_analysis_id' => ['required', 'integer', 'exists:cv_analyses,id'],
            'job_title' => ['required', 'string', 'max:255'],
            'company_name' => ['nullable', 'string', 'max:255'],
            'required_skills' => ['nullable', 'string', 'max:1000'],
            'description' => ['required', 'string', 'min:20'],
        ], [
            'cv_analysis_id.required' => 'Silakan pilih salah satu hasil analisis CV terlebih dahulu.',
            'cv_analysis_id.exists' => 'Hasil analisis CV yang dipilih tidak ditemukan.',
            'job_title.required' => 'Nama posisi (Job Title) wajib diisi.',
            'description.required' => 'Deskripsi pekerjaan lengkap wajib diisi.',
            'description.min' => 'Deskripsi pekerjaan terlalu singkat (minimal 20 karakter).',
        ]);

        $analysis = CvAnalysis::with('document')->findOrFail($validated['cv_analysis_id']);

        if ($analysis->analysis_status !== 'completed') {
            return redirect()
                ->route('job-matching')
                ->with('error', 'Pilih analisis CV yang telah berstatus completed.');
        }

        $jobDescription = JobDescription::create([
            'job_title' => $validated['job_title'],
            'company_name' => $validated['company_name'] ?? null,
            'required_skills' => $validated['required_skills'] ?? null,
            'description' => $validated['description'],
        ]);

        try {
            $match = $jobMatchingService->matchAndStore($analysis, $jobDescription);

            return redirect()
                ->route('job-matching', ['match_id' => $match->id])
                ->with('success', 'Pencocokan CV terhadap deskripsi pekerjaan berhasil diselesaikan.');
        } catch (Throwable $e) {
            return redirect()
                ->route('job-matching')
                ->with('error', $e->getMessage());
        }
    }

    public function destroyJobMatch(JobMatch $jobMatch): RedirectResponse
    {
        $jobDescription = $jobMatch->jobDescription;
        $jobMatch->delete();

        if ($jobDescription && $jobDescription->matches()->count() === 0) {
            $jobDescription->delete();
        }

        return redirect()
            ->route('job-matching')
            ->with('success', 'Catatan hasil pencocokan pekerjaan berhasil dihapus.');
    }

    public function destroyAnalysis(CvAnalysis $analysis): RedirectResponse
    {
        $analysis->load('reports');

        foreach ($analysis->reports as $report) {
            if ($report->report_path && Storage::disk('local')->exists($report->report_path)) {
                Storage::disk('local')->delete($report->report_path);
            }
        }

        $analysis->delete();

        return redirect()
            ->route('history')
            ->with('success', 'Data analisis CV beserta laporan terkait berhasil dihapus.');
    }

    public function destroyDocument(CvDocument $document): RedirectResponse
    {
        $document->load('analyses.reports');

        foreach ($document->analyses as $analysis) {
            foreach ($analysis->reports as $report) {
                if ($report->report_path && Storage::disk('local')->exists($report->report_path)) {
                    Storage::disk('local')->delete($report->report_path);
                }
            }
        }

        if ($document->file_path && Storage::disk('local')->exists($document->file_path)) {
            Storage::disk('local')->delete($document->file_path);
        }

        $document->delete();

        return redirect()
            ->route('analyzer')
            ->with('success', 'Dokumen PDF CV beserta seluruh riwayat analisisnya berhasil dihapus dari penyimpanan lokal.');
    }

    public function purgeAllData(): RedirectResponse
    {
        Storage::disk('local')->deleteDirectory('cv_documents');
        Storage::disk('local')->deleteDirectory('analysis_reports');

        JobMatch::query()->delete();
        JobDescription::query()->delete();
        AnalysisReport::query()->delete();
        CvAnalysis::query()->delete();
        CvDocument::query()->delete();
        AiUsageLog::query()->delete();

        return redirect()
            ->route('settings')
            ->with('success', 'Seluruh dokumen CV, riwayat analisis, laporan PDF, dan log AI lokal berhasil dibersihkan.');
    }
}

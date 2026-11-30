<?php

namespace App\Services;

use App\Models\AnalysisReport;
use App\Models\CvAnalysis;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class ReportExportService
{
    /**
     * Generate or retrieve a saved A4 PDF evaluation report from existing database analysis data (PRD Section 10).
     * Never makes a second AI request.
     */
    public function getOrGenerateReport(CvAnalysis $analysis, bool $forceRegenerate = false): AnalysisReport
    {
        if ($analysis->analysis_status !== 'completed') {
            throw new RuntimeException('Laporan PDF hanya dapat dibuat untuk analisis CV yang telah selesai (completed).');
        }

        $analysis->loadMissing(['document', 'categories.feedback', 'reports']);

        if (! $forceRegenerate) {
            /** @var AnalysisReport|null $existing */
            $existing = $analysis->reports()->latest('generated_at')->first();
            if ($existing && $existing->report_path && Storage::disk('local')->exists($existing->report_path)) {
                return $existing;
            }
        }

        $viewData = $this->buildReportViewData($analysis);

        $pdf = Pdf::loadView('reports.cv_analysis', $viewData)
            ->setPaper('a4', 'portrait');

        $filename = sprintf(
            'cvsion-report-analysis-%d-%s.pdf',
            $analysis->id,
            Str::random(8)
        );
        $relativePath = 'analysis_reports/' . $filename;

        Storage::disk('local')->put($relativePath, $pdf->output());

        return AnalysisReport::create([
            'cv_analysis_id' => $analysis->id,
            'report_path' => $relativePath,
            'generated_at' => now(),
        ]);
    }

    /**
     * Prepare structured view data for the A4 report Blade template.
     *
     * @return array<string, mixed>
     */
    public function buildReportViewData(CvAnalysis $analysis): array
    {
        $analysis->loadMissing(['document', 'categories.feedback']);

        $categories = $analysis->categories->map(function ($cat) {
            return [
                'key' => $cat->category_key,
                'name' => $cat->category_name,
                'weight' => $cat->weight,
                'score' => $cat->score,
                'interpretation' => CvAnalysisService::interpretScore($cat->score),
                'evaluation' => $cat->evaluation,
                'strengths' => $cat->feedback->where('feedback_type', 'strength')->pluck('explanation')->all(),
                'weaknesses' => $cat->feedback->where('feedback_type', 'weakness')->pluck('explanation')->all(),
                'recommendations' => $cat->feedback->where('feedback_type', 'recommendation')->pluck('explanation')->all(),
                'rewrites' => $cat->feedback->where('feedback_type', 'rewrite')->map(fn ($rw) => [
                    'original_text' => $rw->original_text,
                    'suggested_text' => $rw->suggested_text,
                    'explanation' => $rw->explanation,
                ])->all(),
            ];
        })->all();

        $atsCategory = $analysis->categories->firstWhere('category_key', 'ats_readability');
        $ats = [
            'score' => $atsCategory?->score ?? 0,
            'interpretation' => CvAnalysisService::interpretScore($atsCategory?->score),
            'evaluation' => $atsCategory?->evaluation,
            'issues' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_issue')->pluck('explanation')->all()
                : [],
            'recommendations' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_recommendation')->pluck('explanation')->all()
                : [],
            'technical_notes' => $atsCategory
                ? $atsCategory->feedback->where('feedback_type', 'ats_technical_note')->pluck('explanation')->all()
                : [],
        ];

        $strengths = [];
        $weaknesses = [];
        $recommendations = [];
        $rewrites = [];

        foreach ($categories as $cat) {
            foreach ($cat['strengths'] as $s) {
                $strengths[] = ['category' => $cat['name'], 'text' => $s];
            }
            foreach ($cat['weaknesses'] as $w) {
                $weaknesses[] = ['category' => $cat['name'], 'text' => $w];
            }
            foreach ($cat['recommendations'] as $r) {
                $recommendations[] = ['category' => $cat['name'], 'text' => $r];
            }
            foreach ($cat['rewrites'] as $rw) {
                $rewrites[] = array_merge(['category' => $cat['name']], $rw);
            }
        }

        return [
            'analysis' => $analysis,
            'document' => $analysis->document,
            'overallScore' => $analysis->overall_score ?? 0,
            'interpretation' => CvAnalysisService::interpretScore($analysis->overall_score),
            'categories' => $categories,
            'strengths' => $strengths,
            'weaknesses' => $weaknesses,
            'recommendations' => $recommendations,
            'rewrites' => $rewrites,
            'ats' => $ats,
            'generatedAt' => now()->format('d M Y, H:i'),
        ];
    }
}

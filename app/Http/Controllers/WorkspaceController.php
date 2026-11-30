<?php

namespace App\Http\Controllers;

use App\Models\AiUsageLog;
use App\Models\AnalysisReport;
use App\Models\CvAnalysis;
use App\Models\CvDocument;
use App\Models\JobMatch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class WorkspaceController extends Controller
{
    public function dashboard(): Response
    {
        try {
            $totalAnalyzed = CvAnalysis::where('analysis_status', 'completed')->count();
            $averageScore = $totalAnalyzed > 0
                ? (int) round((float) CvAnalysis::where('analysis_status', 'completed')->avg('overall_score'))
                : null;
            $highestScore = $totalAnalyzed > 0
                ? (int) CvAnalysis::where('analysis_status', 'completed')->max('overall_score')
                : null;

            $latestAnalysis = CvAnalysis::with(['document', 'categories'])
                ->where('analysis_status', 'completed')
                ->latest('completed_at')
                ->first();

            $recentAnalyses = CvAnalysis::with('document')
                ->latest('created_at')
                ->limit(5)
                ->get()
                ->map(fn (CvAnalysis $analysis) => [
                    'id' => $analysis->id,
                    'filename' => $analysis->document?->original_filename ?? 'Dokumen CV',
                    'overall_score' => $analysis->overall_score,
                    'interpretation' => $this->interpretScore($analysis->overall_score),
                    'analysis_status' => $analysis->analysis_status,
                    'completed_at' => $analysis->completed_at?->format('d M Y, H:i'),
                    'created_at' => $analysis->created_at?->format('d M Y, H:i'),
                ]);

            return Inertia::render('Dashboard', [
                'stats' => [
                    'total_analyzed' => $totalAnalyzed,
                    'average_score' => $averageScore,
                    'highest_score' => $highestScore,
                    'highest_interpretation' => $this->interpretScore($highestScore),
                    'average_interpretation' => $this->interpretScore($averageScore),
                ],
                'latestAnalysis' => $latestAnalysis ? [
                    'id' => $latestAnalysis->id,
                    'filename' => $latestAnalysis->document?->original_filename ?? 'Dokumen CV',
                    'overall_score' => $latestAnalysis->overall_score,
                    'interpretation' => $this->interpretScore($latestAnalysis->overall_score),
                    'summary' => $latestAnalysis->summary,
                    'completed_at' => $latestAnalysis->completed_at?->format('d M Y, H:i'),
                ] : null,
                'recentAnalyses' => $recentAnalyses,
                'dbError' => null,
            ]);
        } catch (\Throwable $e) {
            return Inertia::render('Dashboard', [
                'stats' => [
                    'total_analyzed' => 0,
                    'average_score' => null,
                    'highest_score' => null,
                    'highest_interpretation' => null,
                    'average_interpretation' => null,
                ],
                'latestAnalysis' => null,
                'recentAnalyses' => [],
                'dbError' => 'Koneksi database belum tersedia. Pastikan layanan MySQL aktif dan migrasi telah dijalankan.',
            ]);
        }
    }

    public function analyzer(): Response
    {
        try {
            $documents = CvDocument::with(['analyses' => function ($query) {
                $query->latest('created_at')->limit(1);
            }])
                ->latest('created_at')
                ->limit(25)
                ->get()
                ->map(function (CvDocument $doc) {
                    $latestAnalysis = $doc->analyses->first();

                    return [
                        'id' => $doc->id,
                        'original_filename' => $doc->original_filename,
                        'file_size_kb' => round($doc->file_size / 1024, 1),
                        'extraction_status' => $doc->extraction_status,
                        'extracted_char_count' => $doc->extracted_text ? mb_strlen($doc->extracted_text) : 0,
                        'extracted_preview' => $doc->extracted_text ? Str::limit($doc->extracted_text, 220) : null,
                        'created_at' => $doc->created_at?->format('d M Y, H:i'),
                        'latest_analysis_id' => $latestAnalysis?->id,
                        'latest_analysis_status' => $latestAnalysis?->analysis_status,
                        'latest_analysis_score' => $latestAnalysis?->overall_score,
                    ];
                });

            return Inertia::render('Analyzer', [
                'documents' => $documents,
                'rubricWeights' => $this->rubricWeights(),
                'geminiConfigured' => filled(config('services.gemini.api_key')),
                'dbError' => null,
            ]);
        } catch (\Throwable $e) {
            return Inertia::render('Analyzer', [
                'documents' => [],
                'rubricWeights' => $this->rubricWeights(),
                'geminiConfigured' => filled(config('services.gemini.api_key')),
                'dbError' => 'Koneksi database belum tersedia.',
            ]);
        }
    }

    public function jobMatching(Request $request): Response
    {
        try {
            $completedAnalyses = CvAnalysis::with('document')
                ->where('analysis_status', 'completed')
                ->latest('completed_at')
                ->get()
                ->map(fn (CvAnalysis $a) => [
                    'id' => $a->id,
                    'filename' => $a->document?->original_filename ?? 'Dokumen CV',
                    'overall_score' => $a->overall_score,
                    'completed_at' => $a->completed_at?->format('d M Y, H:i'),
                ]);

            $recentMatchesModels = JobMatch::with(['analysis.document', 'jobDescription'])
                ->latest('created_at')
                ->limit(15)
                ->get();

            $selectedMatchId = (int) $request->query('match_id', 0);
            $activeMatchModel = $selectedMatchId > 0
                ? $recentMatchesModels->firstWhere('id', $selectedMatchId) ?? JobMatch::with(['analysis.document', 'jobDescription'])->find($selectedMatchId)
                : $recentMatchesModels->first();

            $recentMatches = $recentMatchesModels->map(fn (JobMatch $m) => [
                'id' => $m->id,
                'job_title' => $m->jobDescription?->job_title,
                'company_name' => $m->jobDescription?->company_name,
                'cv_analysis_id' => $m->cv_analysis_id,
                'cv_filename' => $m->analysis?->document?->original_filename,
                'match_score' => $m->match_score,
                'created_at' => $m->created_at?->format('d M Y, H:i'),
            ]);

            $activeMatch = $activeMatchModel ? [
                'id' => $activeMatchModel->id,
                'job_title' => $activeMatchModel->jobDescription?->job_title,
                'company_name' => $activeMatchModel->jobDescription?->company_name,
                'required_skills' => $activeMatchModel->jobDescription?->required_skills,
                'description' => $activeMatchModel->jobDescription?->description,
                'cv_analysis_id' => $activeMatchModel->cv_analysis_id,
                'cv_filename' => $activeMatchModel->analysis?->document?->original_filename,
                'match_score' => $activeMatchModel->match_score,
                'result' => $activeMatchModel->result_json,
                'created_at' => $activeMatchModel->created_at?->format('d M Y, H:i'),
            ] : null;

            return Inertia::render('JobMatching', [
                'completedAnalyses' => $completedAnalyses,
                'recentMatches' => $recentMatches,
                'activeMatch' => $activeMatch,
                'geminiConfigured' => filled(config('services.gemini.api_key')),
                'dbError' => null,
            ]);
        } catch (\Throwable $e) {
            return Inertia::render('JobMatching', [
                'completedAnalyses' => [],
                'recentMatches' => [],
                'activeMatch' => null,
                'geminiConfigured' => filled(config('services.gemini.api_key')),
                'dbError' => 'Koneksi database belum tersedia.',
            ]);
        }
    }

    public function history(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $sort = (string) $request->query('sort', 'latest');
        $dateFrom = trim((string) $request->query('date_from', ''));
        $dateTo = trim((string) $request->query('date_to', ''));
        $compareLeftId = (int) $request->query('compare_left', 0);
        $compareRightId = (int) $request->query('compare_right', 0);

        try {
            $query = CvAnalysis::with(['document', 'reports', 'categories']);

            if ($search !== '') {
                $query->whereHas('document', function ($q) use ($search) {
                    $q->where('original_filename', 'like', '%' . $search . '%');
                });
            }

            if ($dateFrom !== '') {
                $query->whereDate('created_at', '>=', $dateFrom);
            }

            if ($dateTo !== '') {
                $query->whereDate('created_at', '<=', $dateTo);
            }

            if ($sort === 'score_desc') {
                $query->orderByDesc('overall_score');
            } elseif ($sort === 'score_asc') {
                $query->orderBy('overall_score');
            } else {
                $query->latest('created_at');
            }

            $models = $query->get();

            $analyses = $models->map(fn (CvAnalysis $a) => [
                'id' => $a->id,
                'filename' => $a->document?->original_filename ?? 'Dokumen CV',
                'upload_date' => $a->document?->created_at?->format('d M Y, H:i'),
                'analysis_date' => $a->completed_at?->format('d M Y, H:i') ?? $a->created_at?->format('d M Y, H:i'),
                'overall_score' => $a->overall_score,
                'interpretation' => $this->interpretScore($a->overall_score),
                'analysis_status' => $a->analysis_status,
                'has_report' => $a->reports->isNotEmpty(),
                'categories' => $a->categories->map(fn ($c) => [
                    'key' => $c->category_key,
                    'name' => $c->category_name,
                    'weight' => $c->weight,
                    'score' => $c->score,
                ])->values(),
            ]);

            $comparison = null;
            if ($compareLeftId > 0 && $compareRightId > 0 && $compareLeftId !== $compareRightId) {
                $left = $models->firstWhere('id', $compareLeftId)
                    ?? CvAnalysis::with(['document', 'categories'])->find($compareLeftId);
                $right = $models->firstWhere('id', $compareRightId)
                    ?? CvAnalysis::with(['document', 'categories'])->find($compareRightId);

                if ($left && $right) {
                    $comparison = [
                        'left' => $this->formatForComparison($left),
                        'right' => $this->formatForComparison($right),
                    ];
                }
            }

            return Inertia::render('History', [
                'analyses' => $analyses,
                'filters' => [
                    'search' => $search,
                    'sort' => $sort,
                    'date_from' => $dateFrom,
                    'date_to' => $dateTo,
                    'compare_left' => $compareLeftId > 0 ? $compareLeftId : null,
                    'compare_right' => $compareRightId > 0 ? $compareRightId : null,
                ],
                'comparison' => $comparison,
                'rubricWeights' => $this->rubricWeights(),
                'dbError' => null,
            ]);
        } catch (\Throwable $e) {
            return Inertia::render('History', [
                'analyses' => [],
                'filters' => [
                    'search' => $search,
                    'sort' => $sort,
                    'date_from' => $dateFrom,
                    'date_to' => $dateTo,
                    'compare_left' => null,
                    'compare_right' => null,
                ],
                'comparison' => null,
                'rubricWeights' => $this->rubricWeights(),
                'dbError' => 'Koneksi database belum tersedia.',
            ]);
        }
    }

    public function settings(): Response
    {
        $apiKeyConfigured = filled(config('services.gemini.api_key'));
        $modelName = (string) config('services.gemini.model', 'gemini-2.5-flash');
        $timeout = (int) config('services.gemini.timeout', 60);

        $dbConnected = false;
        $totalDocuments = 0;
        $totalAnalyses = 0;
        $totalReports = 0;
        $totalJobMatches = 0;
        $totalUsageLogs = 0;
        $recentLogs = [];

        try {
            DB::connection()->getPdo();
            $dbConnected = true;
            $totalDocuments = CvDocument::count();
            $totalAnalyses = CvAnalysis::count();
            $totalReports = AnalysisReport::count();
            $totalJobMatches = JobMatch::count();
            $totalUsageLogs = AiUsageLog::count();
            $recentLogs = AiUsageLog::latest('created_at')
                ->limit(10)
                ->get()
                ->map(fn (AiUsageLog $log) => [
                    'id' => $log->id,
                    'feature_name' => $log->feature_name,
                    'model_name' => $log->model_name,
                    'input_tokens' => $log->input_tokens,
                    'output_tokens' => $log->output_tokens,
                    'status' => $log->status,
                    'error_message' => $log->error_message,
                    'created_at' => $log->created_at?->format('d M Y, H:i'),
                ]);
        } catch (\Throwable $e) {
            $dbConnected = false;
        }

        return Inertia::render('Settings', [
            'config' => [
                'gemini_configured' => $apiKeyConfigured,
                'gemini_model' => $modelName,
                'gemini_timeout' => $timeout,
                'db_connection' => config('database.default'),
                'db_database' => config('database.connections.mysql.database'),
                'db_connected' => $dbConnected,
                'queue_connection' => config('queue.default'),
                'storage_disk' => config('filesystems.default'),
            ],
            'storageCounts' => [
                'documents' => $totalDocuments,
                'analyses' => $totalAnalyses,
                'reports' => $totalReports,
                'job_matches' => $totalJobMatches,
                'usage_logs' => $totalUsageLogs,
            ],
            'recentLogs' => $recentLogs,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatForComparison(CvAnalysis $analysis): array
    {
        $categoryScores = [];
        foreach ($analysis->categories as $cat) {
            $categoryScores[$cat->category_key] = $cat->score;
        }

        return [
            'id' => $analysis->id,
            'filename' => $analysis->document?->original_filename ?? 'Dokumen CV',
            'analysis_date' => $analysis->completed_at?->format('d M Y, H:i') ?? $analysis->created_at?->format('d M Y, H:i'),
            'overall_score' => $analysis->overall_score,
            'interpretation' => $this->interpretScore($analysis->overall_score),
            'category_scores' => $categoryScores,
        ];
    }

    private function interpretScore(?int $score): ?string
    {
        if ($score === null) {
            return null;
        }

        return match (true) {
            $score >= 90 => 'Excellent',
            $score >= 80 => 'Very Good',
            $score >= 70 => 'Good',
            $score >= 60 => 'Needs Improvement',
            default => 'Requires Major Improvement',
        };
    }

    /**
     * @return array<int, array{key: string, name: string, weight: int}>
     */
    private function rubricWeights(): array
    {
        return [
            ['key' => 'cv_structure', 'name' => 'CV Structure', 'weight' => 15],
            ['key' => 'professional_summary', 'name' => 'Professional Summary', 'weight' => 10],
            ['key' => 'work_experience', 'name' => 'Work Experience', 'weight' => 20],
            ['key' => 'skills_relevance', 'name' => 'Skills & Relevance', 'weight' => 15],
            ['key' => 'education', 'name' => 'Education', 'weight' => 10],
            ['key' => 'achievements', 'name' => 'Achievements', 'weight' => 10],
            ['key' => 'language_grammar', 'name' => 'Language & Grammar', 'weight' => 10],
            ['key' => 'ats_readability', 'name' => 'ATS Readability', 'weight' => 10],
        ];
    }
}

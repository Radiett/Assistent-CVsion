<?php

namespace App\Http\Middleware;

use App\Models\CvAnalysis;
use App\Models\CvDocument;
use App\Models\JobMatch;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'appName' => config('app.name', 'Asisstent CVsion'),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'workspaceTelemetry' => fn () => $this->resolveWorkspaceTelemetry(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveWorkspaceTelemetry(): array
    {
        $geminiConfigured = filled(config('services.gemini.api_key'));
        $geminiModel = (string) config('services.gemini.model', 'gemini-2.5-flash');

        try {
            $totalDocuments = CvDocument::count();
            $completedAnalyses = CvAnalysis::where('analysis_status', 'completed')->count();
            $highestScore = $completedAnalyses > 0
                ? (int) CvAnalysis::where('analysis_status', 'completed')->max('overall_score')
                : null;
            $totalJobMatches = JobMatch::count();

            $latestAnalysis = CvAnalysis::with('document')
                ->where('analysis_status', 'completed')
                ->latest('completed_at')
                ->first();

            $latestMatch = JobMatch::with('jobDescription')
                ->latest('created_at')
                ->first();

            return [
                'db_online' => true,
                'gemini_configured' => $geminiConfigured,
                'gemini_model' => $geminiModel,
                'total_documents' => $totalDocuments,
                'completed_analyses' => $completedAnalyses,
                'highest_score' => $highestScore,
                'total_job_matches' => $totalJobMatches,
                'latest_analysis' => $latestAnalysis ? [
                    'id' => $latestAnalysis->id,
                    'filename' => $latestAnalysis->document?->original_filename ?? 'Dokumen CV',
                    'overall_score' => $latestAnalysis->overall_score,
                    'completed_at' => $latestAnalysis->completed_at?->format('d M Y, H:i'),
                ] : null,
                'latest_match' => $latestMatch ? [
                    'id' => $latestMatch->id,
                    'job_title' => $latestMatch->jobDescription?->job_title ?? 'Posisi Target',
                    'match_score' => $latestMatch->match_score,
                ] : null,
            ];
        } catch (\Throwable $e) {
            return [
                'db_online' => false,
                'gemini_configured' => $geminiConfigured,
                'gemini_model' => $geminiModel,
                'total_documents' => 0,
                'completed_analyses' => 0,
                'highest_score' => null,
                'total_job_matches' => 0,
                'latest_analysis' => null,
                'latest_match' => null,
            ];
        }
    }
}

<?php

namespace App\Jobs;

use App\Models\CvAnalysis;
use App\Services\CvAnalysisService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class ProcessCvAnalysisJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 120;

    public function __construct(
        public readonly int $cvAnalysisId
    ) {}

    public function handle(CvAnalysisService $cvAnalysisService): void
    {
        $analysis = CvAnalysis::with('document')->find($this->cvAnalysisId);
        if (! $analysis) {
            return;
        }

        $analysis->update([
            'analysis_status' => 'analyzing',
            'error_message' => null,
        ]);

        try {
            $cvAnalysisService->analyzeAndStore($analysis);
        } catch (Throwable $e) {
            $analysis->update([
                'analysis_status' => 'failed',
                'error_message' => $e->getMessage(),
            ]);
        }
    }

    public function failed(?Throwable $exception): void
    {
        $analysis = CvAnalysis::find($this->cvAnalysisId);
        if ($analysis) {
            $analysis->update([
                'analysis_status' => 'failed',
                'error_message' => $exception?->getMessage() ?? 'Background job analisis CV mengalami kegagalan.',
            ]);
        }
    }
}

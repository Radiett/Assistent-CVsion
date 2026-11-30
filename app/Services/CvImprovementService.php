<?php

namespace App\Services;

class CvImprovementService
{
    /**
     * Validate and normalize before/after rewrite suggestions according to PRD Section 6.3 AI Integrity Rules.
     *
     * @param  array<int, mixed>  $rawSuggestions
     * @return array<int, array{original_text: string, suggested_text: string, explanation: string}>
     */
    public function sanitizeRewriteSuggestions(array $rawSuggestions): array
    {
        $valid = [];

        foreach ($rawSuggestions as $item) {
            if (! is_array($item)) {
                continue;
            }

            $original = trim((string) ($item['original_text'] ?? ''));
            $suggested = trim((string) ($item['suggested_text'] ?? ''));
            $explanation = trim((string) ($item['explanation'] ?? ''));

            if ($original === '' || $suggested === '' || $explanation === '') {
                continue;
            }

            // Strip any accidental em dashes from AI generated explanation or suggestion
            $suggested = str_replace([' — ', '—'], [', ', ', '], $suggested);
            $explanation = str_replace([' — ', '—'], [', ', ', '], $explanation);

            $valid[] = [
                'original_text' => $original,
                'suggested_text' => $suggested,
                'explanation' => $explanation,
            ];
        }

        return $valid;
    }
}

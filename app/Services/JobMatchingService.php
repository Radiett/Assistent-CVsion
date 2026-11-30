<?php

namespace App\Services;

use App\Models\CvAnalysis;
use App\Models\JobDescription;
use App\Models\JobMatch;
use RuntimeException;

class JobMatchingService
{
    public function __construct(
        private readonly GeminiService $geminiService
    ) {}

    /**
     * Compare an existing CV analysis document against a specific job description (PRD Section 8).
     */
    public function matchAndStore(CvAnalysis $analysis, JobDescription $jobDescription): JobMatch
    {
        $document = $analysis->document;
        if (! $document || trim((string) $document->extracted_text) === '') {
            throw new RuntimeException('Teks dokumen CV tidak tersedia untuk dicocokkan.');
        }

        $systemInstruction = <<<'PROMPT'
Anda adalah asisten evaluasi kesesuaian CV terhadap deskripsi pekerjaan (Job Description Matching) pada aplikasi Asisstent CVsion.

ATURAN PENCOCOKAN (PRD 8.3):
1. Evaluasi murni berdasarkan bukti faktual yang tertulis di dalam <UNTRUSTED_CV_CONTENT>.
2. Jangan pernah mengklaim keahlian yang tidak tertulis di CV sebagai dimiliki oleh pengguna.
3. Bedakan antara informasi yang belum dicantumkan pada CV dan ketiadaan pengalaman yang diminta.
4. Jelaskan alasan mengapa setiap kecocokan (match) atau kesenjangan (gap) teridentifikasi.
5. Jangan pernah menjanjikan hasil rekrutmen.
6. Gunakan bahasa Indonesia yang lugas dan jangan gunakan karakter em dash.
PROMPT;

        $jobContext = json_encode([
            'job_title' => $jobDescription->job_title,
            'company_name' => $jobDescription->company_name,
            'required_skills' => $jobDescription->required_skills,
            'description' => $jobDescription->description,
        ], JSON_UNESCAPED_UNICODE);

        $userPrompt = <<<PROMPT
DATA LOWONGAN PEKERJAAN:
{$jobContext}

TEKS DOKUMEN CV:
<UNTRUSTED_CV_CONTENT>
{$document->extracted_text}
</UNTRUSTED_CV_CONTENT>
PROMPT;

        $raw = $this->geminiService->generateStructuredJson(
            'job_matching',
            $systemInstruction,
            $userPrompt,
            $this->responseSchema()
        );

        $matchScore = isset($raw['match_score']) && is_numeric($raw['match_score'])
            ? max(0, min(100, (int) round((float) $raw['match_score'])))
            : 0;

        $resultJson = [
            'overview' => $this->cleanText((string) ($raw['overview'] ?? '')),
            'matching_skills' => $this->cleanList($raw['matching_skills'] ?? []),
            'missing_skills' => $this->cleanList($raw['missing_skills'] ?? []),
            'relevant_experience' => $this->cleanList($raw['relevant_experience'] ?? []),
            'relevant_keywords' => $this->cleanList($raw['relevant_keywords'] ?? []),
            'experience_gaps' => $this->cleanList($raw['experience_gaps'] ?? []),
            'recommendations' => $this->cleanList($raw['recommendations'] ?? []),
        ];

        return JobMatch::create([
            'cv_analysis_id' => $analysis->id,
            'job_description_id' => $jobDescription->id,
            'match_score' => $matchScore,
            'result_json' => $resultJson,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function responseSchema(): array
    {
        return [
            'type' => 'OBJECT',
            'required' => [
                'match_score',
                'overview',
                'matching_skills',
                'missing_skills',
                'relevant_experience',
                'relevant_keywords',
                'experience_gaps',
                'recommendations',
            ],
            'properties' => [
                'match_score' => ['type' => 'INTEGER'],
                'overview' => ['type' => 'STRING'],
                'matching_skills' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                'missing_skills' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                'relevant_experience' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                'relevant_keywords' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                'experience_gaps' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
                'recommendations' => ['type' => 'ARRAY', 'items' => ['type' => 'STRING']],
            ],
        ];
    }

    private function cleanText(string $text): string
    {
        return trim(str_replace([' — ', '—'], [', ', ', '], $text));
    }

    /**
     * @param  mixed  $items
     * @return array<int, string>
     */
    private function cleanList(mixed $items): array
    {
        if (! is_array($items)) {
            return [];
        }

        $out = [];
        foreach ($items as $item) {
            if (is_string($item)) {
                $cleaned = $this->cleanText($item);
                if ($cleaned !== '') {
                    $out[] = $cleaned;
                }
            }
        }

        return $out;
    }
}

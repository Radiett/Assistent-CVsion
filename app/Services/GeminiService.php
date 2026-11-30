<?php

namespace App\Services;

use App\Models\AiUsageLog;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Throwable;

class GeminiService
{
    /**
     * Fallback models in priority order if the primary model experiences 503 high demand or 404 retirement.
     *
     * @var array<int, string>
     */
    private const FALLBACK_MODELS = [
        'gemini-flash-lite-latest',
        'gemini-3.5-flash-lite',
        'gemini-3.8-flash',
        'gemini-flash-latest',
    ];

    /**
     * Send a structured JSON prompt to Google Gemini API with automatic model fallback, controlled retry, timeout, and usage logging.
     *
     * @param  string  $featureName
     * @param  string  $systemInstruction
     * @param  string  $userPrompt
     * @param  array<string, mixed>|null  $responseSchema
     * @return array<string, mixed>
     */
    public function generateStructuredJson(
        string $featureName,
        string $systemInstruction,
        string $userPrompt,
        ?array $responseSchema = null
    ): array {
        $apiKey = trim((string) config('services.gemini.api_key'));
        $primaryModel = trim((string) config('services.gemini.model', 'gemini-flash-lite-latest'));
        $timeout = (int) config('services.gemini.timeout', 60);

        if ($apiKey === '') {
            $this->logUsage($featureName, $primaryModel, 0, 0, 'failed', 'Missing GEMINI_API_KEY configuration.');
            throw new RuntimeException('GEMINI_API_KEY belum dikonfigurasi di file .env aplikasi.');
        }

        $generationConfig = [
            'temperature' => 0.2,
            'responseMimeType' => 'application/json',
        ];

        if ($responseSchema !== null) {
            $generationConfig['responseSchema'] = $responseSchema;
        }

        $payload = [
            'systemInstruction' => [
                'parts' => [
                    ['text' => $systemInstruction],
                ],
            ],
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        ['text' => $userPrompt],
                    ],
                ],
            ],
            'generationConfig' => $generationConfig,
        ];

        $modelsToTry = array_values(array_unique(array_merge([$primaryModel], self::FALLBACK_MODELS)));
        $lastErrorMessage = 'Permintaan ke Gemini API gagal.';

        foreach ($modelsToTry as $model) {
            $endpoint = sprintf(
                'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s',
                urlencode($model),
                urlencode($apiKey)
            );

            try {
                $response = Http::timeout($timeout)->post($endpoint, $payload);

                if ($response->failed()) {
                    $status = $response->status();
                    $apiErrorMsg = (string) ($response->json('error.message') ?? '');

                    // If 404 (model retired) or 429/503 (high demand), try the next fallback model
                    if (in_array($status, [404, 429, 500, 502, 503, 504], true)) {
                        $this->logUsage($featureName, $model, 0, 0, 'failed', 'HTTP ' . $status . ': ' . $apiErrorMsg);
                        $lastErrorMessage = match ($status) {
                            404 => 'Model Gemini (' . $model . ') tidak tersedia (HTTP 404).',
                            429 => 'Batas kuota atau rate limit Google Gemini API tercapai (HTTP 429).',
                            default => 'Layanan Google Gemini API sedang mengalami lonjakan trafik tinggi (HTTP ' . $status . ').',
                        };
                        continue;
                    }

                    $errorMessage = 'Kunci API Gemini tidak valid atau akses ditolak (HTTP ' . $status . '). ' . $apiErrorMsg;
                    $this->logUsage($featureName, $model, 0, 0, 'failed', 'HTTP ' . $status . ': ' . $apiErrorMsg);
                    throw new RuntimeException(trim($errorMessage));
                }

                $body = $response->json();
                if (! is_array($body)) {
                    $this->logUsage($featureName, $model, 0, 0, 'failed', 'Empty or non-JSON HTTP response from Gemini.');
                    throw new RuntimeException('Respons dari Gemini API tidak valid.');
                }

                $inputTokens = (int) ($body['usageMetadata']['promptTokenCount'] ?? 0);
                $outputTokens = (int) ($body['usageMetadata']['candidatesTokenCount'] ?? 0);

                $parts = $body['candidates'][0]['content']['parts'] ?? [];
                $rawText = '';
                if (is_array($parts)) {
                    foreach ($parts as $part) {
                        if (is_array($part) && isset($part['text']) && is_string($part['text'])) {
                            $rawText .= $part['text'];
                        }
                    }
                }

                if ($rawText === '') {
                    $this->logUsage($featureName, $model, $inputTokens, $outputTokens, 'failed', 'Empty candidate text in Gemini response.');
                    throw new RuntimeException('Gemini API tidak mengembalikan teks hasil analisis.');
                }

                $decoded = $this->decodeJsonPayload($rawText);
                $this->logUsage($featureName, $model, $inputTokens, $outputTokens, 'completed', null);

                return $decoded;
            } catch (ConnectionException) {
                $this->logUsage($featureName, $model, 0, 0, 'failed', 'Connection timeout or network error.');
                $lastErrorMessage = 'Koneksi ke Google Gemini API melewati batas waktu (timeout).';
                continue;
            }
        }

        throw new RuntimeException($lastErrorMessage);
    }

    /**
     * Strip accidental markdown code fences if present and decode JSON safely.
     *
     * @return array<string, mixed>
     */
    private function decodeJsonPayload(string $rawText): array
    {
        $cleaned = trim($rawText);
        if (str_starts_with($cleaned, '```')) {
            $cleaned = preg_replace('/^```(?:json)?\s*/i', '', $cleaned) ?? $cleaned;
            $cleaned = preg_replace('/\s*```$/', '', $cleaned) ?? $cleaned;
        }

        $decoded = json_decode(trim($cleaned), true);

        if (! is_array($decoded) || json_last_error() !== JSON_ERROR_NONE) {
            throw new RuntimeException('Respons AI tidak sesuai dengan format struktur JSON yang diharapkan.');
        }

        return $decoded;
    }

    private function logUsage(
        string $featureName,
        string $modelName,
        int $inputTokens,
        int $outputTokens,
        string $status,
        ?string $errorMessage
    ): void {
        try {
            AiUsageLog::create([
                'feature_name' => $featureName,
                'model_name' => $modelName,
                'input_tokens' => $inputTokens,
                'output_tokens' => $outputTokens,
                'status' => $status,
                'error_message' => $errorMessage,
                'created_at' => now(),
            ]);
        } catch (Throwable) {
            // Avoid failing the primary transaction if usage logging encounters a DB error
        }
    }
}

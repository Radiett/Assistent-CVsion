<?php

namespace App\Services;

use RuntimeException;
use Smalot\PdfParser\Parser;
use Throwable;

class CvParsingService
{
    private const MIN_EXTRACTED_CHARS = 50;

    /**
     * Extract text from a stored PDF file and validate whether it has selectable text.
     *
     * @return array{status: 'completed'|'scanned_pdf'|'failed', text: string|null, error: string|null, page_count: int}
     */
    public function extractFromPath(string $absolutePath): array
    {
        if (! is_file($absolutePath) || ! is_readable($absolutePath)) {
            return [
                'status' => 'failed',
                'text' => null,
                'error' => 'File PDF tidak ditemukan atau tidak dapat dibaca dari penyimpanan lokal.',
                'page_count' => 0,
            ];
        }

        // Verify PDF magic header (%PDF-)
        $handle = @fopen($absolutePath, 'rb');
        if ($handle === false) {
            return [
                'status' => 'failed',
                'text' => null,
                'error' => 'Gagal membuka file PDF untuk validasi header.',
                'page_count' => 0,
            ];
        }

        $header = fread($handle, 5);
        fclose($handle);

        if ($header !== '%PDF-') {
            return [
                'status' => 'failed',
                'text' => null,
                'error' => 'Dokumen bukan file PDF yang valid atau file rusak (corrupted).',
                'page_count' => 0,
            ];
        }

        try {
            $parser = new Parser();
            $pdf = $parser->parseFile($absolutePath);
            $pages = $pdf->getPages();
            $pageCount = count($pages);

            $rawText = $pdf->getText();
            $cleanedText = $this->normalizeText($rawText);

            if (mb_strlen($cleanedText) < self::MIN_EXTRACTED_CHARS) {
                return [
                    'status' => 'scanned_pdf',
                    'text' => $cleanedText !== '' ? $cleanedText : null,
                    'error' => 'Dokumen PDF tidak memiliki teks yang dapat dipilih (hasil scan/gambar). Fitur OCR diperlukan untuk membaca dokumen hasil scan.',
                    'page_count' => $pageCount,
                ];
            }

            return [
                'status' => 'completed',
                'text' => $cleanedText,
                'error' => null,
                'page_count' => $pageCount,
            ];
        } catch (Throwable $e) {
            return [
                'status' => 'failed',
                'text' => null,
                'error' => 'Gagal mengekstrak teks dari PDF. File mungkin terenkripsi, terproteksi kata sandi, atau rusak.',
                'page_count' => 0,
            ];
        }
    }

    public function normalizeText(string $text): string
    {
        // Remove null bytes and normalize line endings
        $text = str_replace("\0", '', $text);
        $text = str_replace(["\r\n", "\r"], "\n", $text);

        // Collapse excessive horizontal whitespace while keeping line breaks
        $text = preg_replace('/[ \t]+/u', ' ', $text) ?? $text;
        $text = preg_replace('/\n{3,}/u', "\n\n", $text) ?? $text;

        return trim($text);
    }
}

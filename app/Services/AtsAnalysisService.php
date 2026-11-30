<?php

namespace App\Services;

class AtsAnalysisService
{
    /**
     * Perform deterministic technical extraction checks on the raw CV text (PRD Section 7).
     *
     * @return array{
     *     has_email: bool,
     *     has_phone: bool,
     *     detected_headings: array<int, string>,
     *     word_count: int,
     *     technical_notes: array<int, string>,
     *     local_issues: array<int, string>
     * }
     */
    public function inspectExtractedText(string $extractedText): array
    {
        $hasEmail = (bool) preg_match('/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/', $extractedText);
        $hasPhone = (bool) preg_match('/(\+62|62|08|\+1|[0-9]{3}[\-\s\.])[0-9\-\s\.]{7,14}/', $extractedText);

        $standardHeadings = [
            'Experience' => ['work experience', 'professional experience', 'employment history', 'pengalaman kerja', 'riwayat pekerjaan'],
            'Education' => ['education', 'academic background', 'pendidikan', 'riwayat pendidikan'],
            'Skills' => ['skills', 'technical skills', 'core competencies', 'keahlian', 'keterampilan'],
            'Summary' => ['summary', 'professional summary', 'profile', 'about me', 'ringkasan', 'profil profesional'],
            'Achievements' => ['achievements', 'awards', 'certifications', 'projects', 'pencapaian', 'sertifikasi', 'proyek'],
        ];

        $lowerText = mb_strtolower($extractedText);
        $detectedHeadings = [];

        foreach ($standardHeadings as $group => $keywords) {
            foreach ($keywords as $keyword) {
                if (str_contains($lowerText, $keyword)) {
                    $detectedHeadings[] = $group;
                    break;
                }
            }
        }

        $words = preg_split('/\s+/u', trim($extractedText), -1, PREG_SPLIT_NO_EMPTY);
        $wordCount = is_array($words) ? count($words) : 0;

        $technicalNotes = [];
        $localIssues = [];

        $technicalNotes[] = sprintf('Total kata yang berhasil diekstrak dari PDF: %d kata.', $wordCount);

        if ($hasEmail && $hasPhone) {
            $technicalNotes[] = 'Informasi kontak dasar (alamat email dan nomor telepon) terdeteksi dalam teks yang dapat diekstrak.';
        } else {
            if (! $hasEmail) {
                $localIssues[] = 'Alamat email tidak terdeteksi pada teks PDF. Pastikan email ditulis sebagai teks biasa, bukan di dalam gambar atau header tersembunyi.';
            }
            if (! $hasPhone) {
                $localIssues[] = 'Nomor telepon tidak terdeteksi dengan format standar.';
            }
        }

        if (count($detectedHeadings) >= 3) {
            $technicalNotes[] = 'Heading bagian utama terdeteksi: ' . implode(', ', $detectedHeadings) . '.';
        } else {
            $localIssues[] = 'Beberapa heading standar ATS (seperti Work Experience, Education, atau Skills) sulit dikenali secara otomatis.';
        }

        if ($wordCount < 120) {
            $localIssues[] = 'Jumlah kata pada CV terlalu sedikit (' . $wordCount . ' kata), sehingga sistem ATS mungkin kekurangan konteks kata kunci.';
        } elseif ($wordCount > 1500) {
            $localIssues[] = 'Jumlah kata pada CV cukup panjang (' . $wordCount . ' kata). Pertimbangkan meringkas pengalaman agar lebih padat.';
        }

        return [
            'has_email' => $hasEmail,
            'has_phone' => $hasPhone,
            'detected_headings' => $detectedHeadings,
            'word_count' => $wordCount,
            'technical_notes' => $technicalNotes,
            'local_issues' => $localIssues,
        ];
    }
}

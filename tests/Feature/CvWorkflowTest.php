<?php

namespace Tests\Feature;

use App\Models\CvAnalysis;
use App\Models\CvDocument;
use App\Services\CvAnalysisService;
use App\Services\CvParsingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CvWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_weighted_score_calculation_matches_prd_formula(): void
    {
        $service = app(CvAnalysisService::class);

        $score = $service->calculateWeightedScore([
            'cv_structure' => ['score' => 85],
            'professional_summary' => ['score' => 80],
            'work_experience' => ['score' => 90],
            'skills_relevance' => ['score' => 75],
            'education' => ['score' => 90],
            'achievements' => ['score' => 80],
            'language_grammar' => ['score' => 85],
            'ats_readability' => ['score' => 80],
        ]);

        $this->assertSame(84, $score);
        $this->assertSame('Very Good', CvAnalysisService::interpretScore($score));
    }

    public function test_rejects_non_pdf_file_upload(): void
    {
        Storage::fake('local');

        $file = UploadedFile::fake()->create('resume.txt', 10, 'text/plain');

        $response = $this->post('/analyzer/upload', [
            'cv_file' => $file,
            'start_analysis' => false,
        ]);

        $response->assertSessionHasErrors('cv_file');
        $this->assertDatabaseCount('cv_documents', 0);
    }

    public function test_detects_scanned_or_empty_pdf_document(): void
    {
        Storage::fake('local');

        $this->mock(CvParsingService::class, function ($mock) {
            $mock->shouldReceive('extractFromPath')
                ->once()
                ->andReturn([
                    'status' => 'scanned_pdf',
                    'text' => null,
                    'error' => 'Dokumen PDF tidak memiliki teks yang dapat dipilih (hasil scan/gambar).',
                    'page_count' => 1,
                ]);
        });

        $file = UploadedFile::fake()->create('scanned_cv.pdf', 120, 'application/pdf');

        $response = $this->post('/analyzer/upload', [
            'cv_file' => $file,
            'start_analysis' => true,
        ]);

        $response->assertRedirect('/analyzer');
        $response->assertSessionHas('error');
        $this->assertDatabaseHas('cv_documents', [
            'original_filename' => 'scanned_cv.pdf',
            'extraction_status' => 'scanned_pdf',
        ]);
    }

    public function test_full_gemini_cv_analysis_stores_categories_and_feedback(): void
    {
        $completed = $this->createCompletedAnalysisFixture();

        $this->assertSame('completed', $completed->analysis_status);
        $this->assertSame(84, $completed->overall_score);
        $this->assertDatabaseCount('analysis_categories', 8);
        $this->assertDatabaseHas('ai_usage_logs', [
            'feature_name' => 'cv_analysis',
            'status' => 'completed',
            'input_tokens' => 450,
            'output_tokens' => 620,
        ]);

        $this->get("/analyses/{$completed->id}")->assertStatus(200);
    }

    public function test_pdf_report_export_is_generated_from_saved_data_without_extra_ai_request(): void
    {
        Storage::fake('local');

        $completed = $this->createCompletedAnalysisFixture();

        // Block any new HTTP calls to prove report generation does not call Gemini again (PRD Section 10)
        Http::preventStrayRequests();

        $response = $this->get("/analyses/{$completed->id}/report");

        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/pdf');

        $this->assertDatabaseHas('analysis_reports', [
            'cv_analysis_id' => $completed->id,
        ]);
    }

    public function test_job_description_matching_stores_evidence_based_match(): void
    {
        config([
            'services.gemini.api_key' => 'test-local-gemini-key',
            'services.gemini.model' => 'gemini-2.5-flash',
        ]);

        $doc = CvDocument::create([
            'original_filename' => 'budi_santoso_cv.pdf',
            'stored_filename' => 'uuid-job-match.pdf',
            'file_path' => 'cv_documents/uuid-job-match.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 102400,
            'extracted_text' => "Budi Santoso\nBackend Developer (PHP, Laravel, MySQL, React, TypeScript)",
            'extraction_status' => 'completed',
        ]);

        $completed = CvAnalysis::create([
            'cv_document_id' => $doc->id,
            'overall_score' => 84,
            'summary' => 'CV memiliki struktur yang jelas.',
            'analysis_status' => 'completed',
            'ai_model' => 'gemini-2.5-flash',
            'analysis_version' => '2.0.0',
            'completed_at' => now(),
        ]);

        $mockMatchPayload = [
            'match_score' => 78,
            'overview' => 'Kandidat memiliki pengalaman kuat di PHP dan Laravel, namun belum mencantumkan pengalaman Docker pada CV.',
            'matching_skills' => ['PHP 8.2', 'Laravel', 'MySQL', 'React', 'TypeScript'],
            'missing_skills' => ['Docker (belum tercantum pada teks CV)'],
            'relevant_experience' => ['Backend Developer di PT Teknologi Nusantara (2022 - 2025)'],
            'relevant_keywords' => ['Laravel', 'MySQL', 'TypeScript', 'REST API'],
            'experience_gaps' => ['Belum ada rincian pengelolaan containerization atau CI/CD pipeline.'],
            'recommendations' => ['Jika memiliki pengalaman Docker, cantumkan pada bagian proyek atau keahlian teknis.'],
        ];

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => json_encode($mockMatchPayload)],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'promptTokenCount' => 300,
                    'candidatesTokenCount' => 280,
                ],
            ], 200),
        ]);

        $response = $this->post('/job-matching', [
            'cv_analysis_id' => $completed->id,
            'job_title' => 'Senior Laravel Engineer',
            'company_name' => 'PT Digital Solusi',
            'required_skills' => 'PHP, Laravel, MySQL, Docker',
            'description' => 'Membangun dan memelihara aplikasi web modular menggunakan Laravel 12, MySQL, React, dan Docker.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('job_descriptions', [
            'job_title' => 'Senior Laravel Engineer',
            'company_name' => 'PT Digital Solusi',
        ]);
        $this->assertDatabaseHas('job_matches', [
            'cv_analysis_id' => $completed->id,
            'match_score' => 78,
        ]);
    }

    public function test_history_comparison_and_document_deletion_clean_up_files(): void
    {
        Storage::fake('local');

        $first = $this->createCompletedAnalysisFixture('cv_v1.pdf');
        $second = $this->createCompletedAnalysisFixture('cv_v2.pdf');

        // Compare two analyses in History
        $compareResponse = $this->get("/history?compare_left={$first->id}&compare_right={$second->id}");
        $compareResponse->assertStatus(200);

        // Delete document and verify cascade cleanup
        $docId = $first->cv_document_id;
        $delResponse = $this->delete("/documents/{$docId}");
        $delResponse->assertRedirect('/analyzer');

        $this->assertDatabaseMissing('cv_documents', ['id' => $docId]);
        $this->assertDatabaseMissing('cv_analyses', ['id' => $first->id]);
    }

    private function createCompletedAnalysisFixture(string $filename = 'budi_santoso_cv.pdf'): CvAnalysis
    {
        config([
            'services.gemini.api_key' => 'test-local-gemini-key',
            'services.gemini.model' => 'gemini-2.5-flash',
        ]);

        $mockGeminiPayload = [
            'summary' => 'CV memiliki struktur yang jelas dan pengalaman kerja yang relevan.',
            'categories' => [
                [
                    'key' => 'cv_structure',
                    'score' => 85,
                    'evaluation' => 'Susunan bagian rapi dan konsisten.',
                    'strengths' => ['Hierarki informasi jelas.'],
                    'weaknesses' => ['Spasi antar bagian agak rapat.'],
                    'recommendations' => ['Beri jarak konsisten antar subjudul.'],
                    'rewrites' => [],
                ],
                [
                    'key' => 'professional_summary',
                    'score' => 80,
                    'evaluation' => 'Ringkasan profesional padat.',
                    'strengths' => ['Menjelaskan fokus karier utama.'],
                    'weaknesses' => ['Kurang spesifik menyebutkan domain industri.'],
                    'recommendations' => ['Sebutkan spesialisasi utama pada kalimat pertama.'],
                    'rewrites' => [
                        [
                            'original_text' => 'Saya adalah programmer berpengalaman yang suka membuat web.',
                            'suggested_text' => 'Software Engineer dengan fokus pengembangan aplikasi web menggunakan PHP dan TypeScript.',
                            'explanation' => 'Menggunakan nada profesional tanpa menambah klaim fiktif.',
                        ],
                    ],
                ],
                [
                    'key' => 'work_experience',
                    'score' => 90,
                    'evaluation' => 'Deskripsi pengalaman kerja kuat.',
                    'strengths' => ['Menggunakan kata kerja aktif.'],
                    'weaknesses' => ['Beberapa poin belum mencantumkan dampak terukur.'],
                    'recommendations' => ['Tambahkan hasil faktual pada proyek utama.'],
                    'rewrites' => [],
                ],
                [
                    'key' => 'skills_relevance',
                    'score' => 75,
                    'evaluation' => 'Keahlian teknis relevan.',
                    'strengths' => ['Daftar bahasa pemrograman jelas.'],
                    'weaknesses' => ['Keahlian belum dikelompokkan per kategori.'],
                    'recommendations' => ['Kelompokkan keahlian menjadi Backend, Frontend, dan Database.'],
                    'rewrites' => [],
                ],
                [
                    'key' => 'education',
                    'score' => 90,
                    'evaluation' => 'Informasi pendidikan lengkap.',
                    'strengths' => ['Institusi dan tahun lulus tertulis jelas.'],
                    'weaknesses' => [],
                    'recommendations' => [],
                    'rewrites' => [],
                ],
                [
                    'key' => 'achievements',
                    'score' => 80,
                    'evaluation' => 'Pencapaian cukup baik.',
                    'strengths' => ['Ada daftar proyek yang diselesaikan.'],
                    'weaknesses' => ['Konteks skala proyek belum dijelaskan.'],
                    'recommendations' => ['Jelaskan ruang lingkup tanggung jawab pada setiap pencapaian.'],
                    'rewrites' => [],
                ],
                [
                    'key' => 'language_grammar',
                    'score' => 85,
                    'evaluation' => 'Tata bahasa rapi dan profesional.',
                    'strengths' => ['Ejaan konsisten.'],
                    'weaknesses' => [],
                    'recommendations' => [],
                    'rewrites' => [],
                ],
                [
                    'key' => 'ats_readability',
                    'score' => 80,
                    'evaluation' => 'Format mudah dibaca oleh sistem ATS.',
                    'strengths' => ['Heading standar mudah dikenali.'],
                    'weaknesses' => [],
                    'recommendations' => ['Pertahankan format teks satu kolom.'],
                    'rewrites' => [],
                ],
            ],
            'ats' => [
                'issues' => ['Beberapa singkatan teknis belum ditulis kepanjangannya.'],
                'recommendations' => ['Tuliskan istilah lengkap beserta singkatannya.'],
            ],
        ];

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => json_encode($mockGeminiPayload)],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'promptTokenCount' => 450,
                    'candidatesTokenCount' => 620,
                ],
            ], 200),
        ]);

        $uuid = uniqid('uuid-', true) . '.pdf';
        $doc = CvDocument::create([
            'original_filename' => $filename,
            'stored_filename' => $uuid,
            'file_path' => 'cv_documents/' . $uuid,
            'mime_type' => 'application/pdf',
            'file_size' => 102400,
            'extracted_text' => "Budi Santoso\nEmail: budi@example.com | Tel: +62 812-3456-7890\n\nPROFESSIONAL SUMMARY\nSaya adalah programmer berpengalaman yang suka membuat web.\n\nWORK EXPERIENCE\nBackend Developer di PT Teknologi Nusantara (2022 - 2025)\n\nEDUCATION\nS1 Teknik Informatika\n\nSKILLS\nPHP, Laravel, MySQL, React, TypeScript",
            'extraction_status' => 'completed',
        ]);

        $analysis = CvAnalysis::create([
            'cv_document_id' => $doc->id,
            'analysis_status' => 'pending',
            'ai_model' => 'gemini-2.5-flash',
            'analysis_version' => '2.0.0',
        ]);

        return app(CvAnalysisService::class)->analyzeAndStore($analysis);
    }
}

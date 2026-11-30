<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 11.1 cv_documents
        Schema::create('cv_documents', function (Blueprint $table) {
            $table->id();
            $table->string('original_filename');
            $table->string('stored_filename')->unique();
            $table->string('file_path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->longText('extracted_text')->nullable();
            $table->string('extraction_status', 50)->default('pending')->index();
            $table->timestamps();
        });

        // 11.2 cv_analyses
        Schema::create('cv_analyses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cv_document_id')->constrained('cv_documents')->cascadeOnDelete();
            $table->unsignedTinyInteger('overall_score')->nullable()->index();
            $table->text('summary')->nullable();
            $table->string('analysis_status', 50)->default('pending')->index();
            $table->string('ai_model', 100)->nullable();
            $table->string('analysis_version', 30)->default('2.0.0');
            $table->text('error_message')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();
        });

        // 11.3 analysis_categories
        Schema::create('analysis_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cv_analysis_id')->constrained('cv_analyses')->cascadeOnDelete();
            $table->string('category_key', 64)->index();
            $table->string('category_name', 120);
            $table->unsignedTinyInteger('weight');
            $table->unsignedTinyInteger('score');
            $table->text('evaluation');
            $table->timestamps();
        });

        // 11.4 analysis_feedback
        Schema::create('analysis_feedback', function (Blueprint $table) {
            $table->id();
            $table->foreignId('analysis_category_id')->constrained('analysis_categories')->cascadeOnDelete();
            $table->string('feedback_type', 50)->index();
            $table->text('original_text')->nullable();
            $table->text('suggested_text')->nullable();
            $table->text('explanation');
            $table->timestamps();
        });

        // 11.5 job_descriptions
        Schema::create('job_descriptions', function (Blueprint $table) {
            $table->id();
            $table->string('job_title');
            $table->string('company_name')->nullable();
            $table->longText('description');
            $table->text('required_skills')->nullable();
            $table->timestamps();
        });

        // 11.6 job_matches
        Schema::create('job_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cv_analysis_id')->constrained('cv_analyses')->cascadeOnDelete();
            $table->foreignId('job_description_id')->constrained('job_descriptions')->cascadeOnDelete();
            $table->unsignedTinyInteger('match_score');
            $table->json('result_json');
            $table->timestamps();
        });

        // 11.7 analysis_reports
        Schema::create('analysis_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cv_analysis_id')->constrained('cv_analyses')->cascadeOnDelete();
            $table->string('report_path');
            $table->timestamp('generated_at');
            $table->timestamps();
        });

        // 11.8 ai_usage_logs
        Schema::create('ai_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->string('feature_name', 100)->index();
            $table->string('model_name', 100);
            $table->unsignedInteger('input_tokens')->default(0);
            $table->unsignedInteger('output_tokens')->default(0);
            $table->string('status', 50)->index();
            $table->text('error_message')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_usage_logs');
        Schema::dropIfExists('analysis_reports');
        Schema::dropIfExists('job_matches');
        Schema::dropIfExists('job_descriptions');
        Schema::dropIfExists('analysis_feedback');
        Schema::dropIfExists('analysis_categories');
        Schema::dropIfExists('cv_analyses');
        Schema::dropIfExists('cv_documents');
    }
};

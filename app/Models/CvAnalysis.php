<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CvAnalysis extends Model
{
    protected $fillable = [
        'cv_document_id',
        'overall_score',
        'summary',
        'analysis_status',
        'ai_model',
        'analysis_version',
        'error_message',
        'completed_at',
    ];

    protected $casts = [
        'overall_score' => 'integer',
        'completed_at' => 'datetime',
    ];

    public function document(): BelongsTo
    {
        return $this->belongsTo(CvDocument::class, 'cv_document_id');
    }

    public function categories(): HasMany
    {
        return $this->hasMany(AnalysisCategory::class);
    }

    public function jobMatches(): HasMany
    {
        return $this->hasMany(JobMatch::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(AnalysisReport::class);
    }
}

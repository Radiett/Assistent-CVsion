<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AnalysisCategory extends Model
{
    protected $fillable = [
        'cv_analysis_id',
        'category_key',
        'category_name',
        'weight',
        'score',
        'evaluation',
    ];

    protected $casts = [
        'weight' => 'integer',
        'score' => 'integer',
    ];

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(CvAnalysis::class, 'cv_analysis_id');
    }

    public function feedback(): HasMany
    {
        return $this->hasMany(AnalysisFeedback::class);
    }
}

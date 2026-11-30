<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AnalysisFeedback extends Model
{
    protected $table = 'analysis_feedback';

    protected $fillable = [
        'analysis_category_id',
        'feedback_type',
        'original_text',
        'suggested_text',
        'explanation',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(AnalysisCategory::class, 'analysis_category_id');
    }
}

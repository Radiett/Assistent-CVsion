<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobMatch extends Model
{
    protected $fillable = [
        'cv_analysis_id',
        'job_description_id',
        'match_score',
        'result_json',
    ];

    protected $casts = [
        'match_score' => 'integer',
        'result_json' => 'array',
    ];

    public function analysis(): BelongsTo
    {
        return $this->belongsTo(CvAnalysis::class, 'cv_analysis_id');
    }

    public function jobDescription(): BelongsTo
    {
        return $this->belongsTo(JobDescription::class, 'job_description_id');
    }
}

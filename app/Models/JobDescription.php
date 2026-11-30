<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JobDescription extends Model
{
    protected $fillable = [
        'job_title',
        'company_name',
        'description',
        'required_skills',
    ];

    public function matches(): HasMany
    {
        return $this->hasMany(JobMatch::class);
    }
}

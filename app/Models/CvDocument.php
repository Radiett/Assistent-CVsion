<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CvDocument extends Model
{
    protected $fillable = [
        'original_filename',
        'stored_filename',
        'file_path',
        'mime_type',
        'file_size',
        'extracted_text',
        'extraction_status',
    ];

    protected $casts = [
        'file_size' => 'integer',
    ];

    public function analyses(): HasMany
    {
        return $this->hasMany(CvAnalysis::class);
    }
}

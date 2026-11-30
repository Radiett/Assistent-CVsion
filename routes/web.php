<?php

use App\Http\Controllers\CvAnalysisController;
use App\Http\Controllers\WorkspaceController;
use Illuminate\Support\Facades\Route;

Route::get('/', [WorkspaceController::class, 'dashboard'])->name('dashboard');
Route::get('/analyzer', [WorkspaceController::class, 'analyzer'])->name('analyzer');
Route::post('/analyzer/upload', [CvAnalysisController::class, 'upload'])->name('analyzer.upload');
Route::post('/documents/{document}/analyze', [CvAnalysisController::class, 'analyzeDocument'])->name('documents.analyze');
Route::delete('/documents/{document}', [CvAnalysisController::class, 'destroyDocument'])->name('documents.destroy');

Route::get('/analyses/{analysis}', [CvAnalysisController::class, 'show'])->name('analyses.show');
Route::get('/analyses/{analysis}/report', [CvAnalysisController::class, 'downloadReport'])->name('analyses.report');
Route::delete('/analyses/{analysis}', [CvAnalysisController::class, 'destroyAnalysis'])->name('analyses.destroy');

Route::get('/job-matching', [WorkspaceController::class, 'jobMatching'])->name('job-matching');
Route::post('/job-matching', [CvAnalysisController::class, 'storeJobMatch'])->name('job-matching.store');
Route::delete('/job-matching/{jobMatch}', [CvAnalysisController::class, 'destroyJobMatch'])->name('job-matching.destroy');

Route::get('/history', [WorkspaceController::class, 'history'])->name('history');
Route::get('/settings', [WorkspaceController::class, 'settings'])->name('settings');
Route::delete('/settings/purge', [CvAnalysisController::class, 'purgeAllData'])->name('settings.purge');

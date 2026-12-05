<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ResourceController;
use App\Http\Controllers\SemesterController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SetupController;
use App\Http\Controllers\StepController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('/setup', [SetupController::class, 'create']);
    Route::post('/setup', [SetupController::class, 'store'])->middleware('throttle:5,1');
    Route::get('/login', [AuthController::class, 'create'])->name('login');
    Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:5,1');
});
Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'destroy']);
    Route::get('/', DashboardController::class)->name('dashboard');
    Route::get('/reports', ReportController::class);
    Route::post('/semesters/copy', [SemesterController::class, 'copy']);
    Route::get('/planner', [DashboardController::class, 'planner']);
    Route::get('/fitness', [StepController::class, 'index']);
    Route::post('/fitness/lifestyle/{section}',[\App\Http\Controllers\LifestyleController::class,'save']);
    Route::put('/fitness/preferences',[\App\Http\Controllers\LifestyleController::class,'preferences']);
    Route::delete('/fitness/water-reminders',[\App\Http\Controllers\LifestyleController::class,'cancelReminders']);
    Route::post('/fitness/water-reminders',[\App\Http\Controllers\LifestyleController::class,'reminders']);
    Route::delete('/fitness/lifestyle/{date}',[\App\Http\Controllers\LifestyleController::class,'destroy']);
    Route::post('/fitness', [StepController::class, 'store']);
    Route::delete('/fitness/{date}', [StepController::class, 'destroy']);
    Route::get('/finance', [FinanceController::class, 'index']);
    Route::post('/finance/transactions', [FinanceController::class, 'store'])->middleware('throttle:60,1');
    Route::post('/finance/transactions/{id}/reverse', [FinanceController::class, 'reverse']);
    Route::post('/finance/contributions', [FinanceController::class, 'contribute']);
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::post('/settings/export', [SettingsController::class, 'export']);
    Route::delete('/settings/account', [SettingsController::class, 'destroy']);
    Route::get('/manage/{resource}', [ResourceController::class, 'index']);
    Route::post('/manage/{resource}', [ResourceController::class, 'store']);
    Route::put('/manage/{resource}/{id}', [ResourceController::class, 'update']);
    Route::delete('/manage/{resource}/{id}', [ResourceController::class, 'destroy']);
});

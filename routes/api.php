<?php

use App\Http\Controllers\ActivityController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
    Route::post('/devices', [ActivityController::class, 'register']);
    Route::post('/activity/sync', [ActivityController::class, 'sync']);
    Route::get('/activity', [ActivityController::class, 'history']);
    Route::get('/activity/status', [ActivityController::class, 'status']);
    Route::delete('/activity', [ActivityController::class, 'destroy']);
    Route::delete('/devices/{id}', [ActivityController::class, 'revoke']);
});

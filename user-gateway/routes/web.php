<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Log;

Route::get('/', function () {
    Log::alert("This is a new Alert!");
    Log::critical("This is a critical error message");
    Log::debug("This is a debug message");
    Log::emergency("There is an emergency! Help!?!?!?!");
    Log::error("Houston, we have an error");
    Log::info("An informative message");
    Log::notice("Notice!");
    Log::warning("Be warned, be very warned");
    return view('welcome');
});
Route::get('logs', [\Rap2hpoutre\LaravelLogViewer\LogViewerController::class, 'index']);

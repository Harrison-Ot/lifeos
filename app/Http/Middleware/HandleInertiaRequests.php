<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function share(Request $request): array
    {
        Inertia::encryptHistory();

        return [...parent::share($request), 'csrfToken' => $request->session()->token(),
            'auth' => ['user' => $request->user()?->only('id', 'name', 'email', 'timezone', 'date_format', 'time_format')], 'flash' => ['success' => fn () => $request->session()->get('success')], 'modules' => config('lifeos')];
    }
}

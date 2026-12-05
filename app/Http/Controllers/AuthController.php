<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function create(Request $r)
    {
        if (app()->environment('local') && in_array($r->ip(), ['127.0.0.1', '::1']) && ! User::exists()) {
            return redirect('/setup');
        }

        return Inertia::render('Login');
    }

    public function store(Request $r)
    {
        $data = $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        if (! Auth::attempt($data, $r->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }
        $r->session()->regenerate();
        Inertia::clearHistory();

        return redirect()->intended('/');
    }

    public function destroy(Request $r)
    {
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();
        Inertia::clearHistory();

        return redirect('/login');
    }
}

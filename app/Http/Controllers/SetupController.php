<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\OwnerSetup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;

class SetupController extends Controller
{
    private function allowed(Request $r): void
    {
        abort_unless(app()->environment('local') && in_array($r->ip(), ['127.0.0.1', '::1']) && ! User::exists(), 404);
    }

    public function create(Request $r)
    {
        $this->allowed($r);

        return Inertia::render('Setup');
    }

    public function store(Request $r, OwnerSetup $setup)
    {
        $this->allowed($r);
        $d = $r->validate(['name' => 'required|string|max:100', 'email' => 'required|email|max:255', 'password' => ['required', 'confirmed', Password::min(12)->letters()->numbers()]]);
        $user = Cache::lock('owner-bootstrap', 10)->block(5, function () use ($r, $d, $setup) {
            $this->allowed($r);

            return DB::transaction(function () use ($d, $setup) {
                $user = User::create($d);
                $setup->seed($user);

                return $user;
            });
        });
        Auth::login($user);
        $r->session()->regenerate();

        return redirect('/');
    }
}

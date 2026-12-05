<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Notifications\PrivateReminder;
use App\Services\EventReminderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class SendReminders extends Command
{
    protected $signature = 'lifeos:reminders';

    protected $description = 'Queue private reminders outside user quiet hours';

    public function handle(): int
    {
        User::query()->each(function ($user) {
            $time = now()->timezone($user->timezone)->format('H:i');
            $start = $user->quiet_start;
            $end = $user->quiet_end;
            $quiet = $start === $end ? false : ($start < $end ? ($time >= $start && $time < $end) : ($time >= $start || $time < $end));
            if ($quiet) {
                return;
            }
            DB::transaction(function () use ($user) {
                $due = DB::table('reminders')->where('user_id', $user->id)->where('status', 'pending')->where('remind_at', '<=', now())->lockForUpdate()->get();
                foreach ($due as $r) {
                    $user->notify((new PrivateReminder($r->id))->afterCommit());
                    DB::table('reminders')->where('id', $r->id)->update(['status' => 'queued', 'updated_at' => now()]);
                    app(EventReminderService::class)->next($r);
                }
            });
        });

        return self::SUCCESS;
    }
}

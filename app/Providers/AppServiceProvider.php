<?php

namespace App\Providers;

use App\Notifications\PrivateReminder;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Event::listen(NotificationSent::class, function ($event) {
            if ($event->notification instanceof PrivateReminder && $event->notification->reminderId) {
                DB::table('reminders')->where('user_id', $event->notifiable->id)->where('id', $event->notification->reminderId)->update(['status' => 'delivered', 'updated_at' => now()]);
            }
        });
        if ($this->app->isProduction()) {
            config(['session.secure' => true, 'session.encrypt' => true, 'app.debug' => false]);
            URL::forceScheme('https');
        }
    }
}

<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;

class PrivateReminder extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public ?int $reminderId = null) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return ['message' => 'You have a LifeOS reminder. Open your private planner to view it.'];
    }
}

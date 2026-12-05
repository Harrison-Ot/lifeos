<?php

namespace App\Policies;

use App\Models\DomainRecord;
use App\Models\User;

class DomainRecordPolicy
{
    public function view(User $user, DomainRecord $record): bool
    {
        return $user->id === $record->user_id;
    }

    public function update(User $user, DomainRecord $record): bool
    {
        return $this->view($user, $record);
    }

    public function delete(User $user, DomainRecord $record): bool
    {
        return $this->view($user, $record);
    }
}

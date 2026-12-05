<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LifestyleDay extends Model
{
    protected $fillable = ['date', 'pushups', 'best_set', 'squats', 'plank_seconds', 'movement_minutes', 'water_ml', 'weight_kg', 'breakfast', 'lunch', 'dinner', 'snacks'];

    protected function casts(): array
    {
        return ['pushups' => 'integer', 'best_set' => 'integer', 'squats' => 'integer', 'plank_seconds' => 'integer', 'movement_minutes' => 'integer', 'water_ml' => 'integer', 'weight_kg' => 'decimal:2', 'breakfast' => 'encrypted', 'lunch' => 'encrypted', 'dinner' => 'encrypted', 'snacks' => 'encrypted'];
    }
}

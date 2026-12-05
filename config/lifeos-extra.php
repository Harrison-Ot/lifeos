<?php

$goalFields = ['title' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'], 'due_on' => ['type' => 'date', 'required' => false, 'rules' => 'nullable|date_format:Y-m-d'], 'status' => ['type' => 'select', 'required' => true, 'rules' => 'required|in:active,completed,paused', 'options' => ['active', 'completed', 'paused']], 'notes' => ['type' => 'private', 'required' => false, 'rules' => 'nullable|string|max:20000']];

return [
    'spiritual-goals' => ['group' => 'Spiritual', 'table' => 'spiritual_goals', 'fields' => $goalFields],
    'habit-goals' => ['group' => 'Wellness', 'table' => 'habit_goals', 'fields' => $goalFields],
    'bible-reading-plans' => ['group' => 'Spiritual', 'table' => 'bible_reading_plans', 'fields' => ['title' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'], 'scripture' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'], 'starts_on' => ['type' => 'date', 'required' => true, 'rules' => 'required|date_format:Y-m-d'], 'ends_on' => ['type' => 'date', 'required' => true, 'rules' => 'required|date_format:Y-m-d|after_or_equal:starts_on'], 'status' => ['type' => 'select', 'required' => true, 'rules' => 'required|in:active,completed', 'options' => ['active', 'completed']]]],
    'revision-targets' => ['group' => 'Academics', 'table' => 'revision_targets', 'fields' => ['unit_id' => ['type' => 'ref', 'resource' => 'units', 'required' => true, 'rules' => 'required|integer'], 'title' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'], 'weekly_minutes' => ['type' => 'int', 'required' => true, 'rules' => 'required|integer|min:1|max:10080'], 'due_on' => ['type' => 'date', 'required' => false, 'rules' => 'nullable|date_format:Y-m-d']]],
    'learning-topics' => ['group' => 'Engineering', 'table' => 'learning_topics', 'fields' => ['learning_goal_id' => ['type' => 'ref', 'resource' => 'learning-goals', 'required' => true, 'rules' => 'required|integer'], 'title' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'], 'exercise' => ['type' => 'text', 'required' => false, 'rules' => 'nullable|string|max:20000'], 'completed' => ['type' => 'bool', 'required' => true, 'rules' => 'required|boolean']]],
    'debt-repayment-schedules' => ['group' => 'Finance', 'table' => 'debt_repayment_schedules', 'fields' => [
        'debt_id' => ['type' => 'debt', 'required' => true, 'rules' => 'required|integer'],
        'title' => ['type' => 'str', 'required' => true, 'rules' => 'required|string|max:255'],
        'amount_minor' => ['type' => 'money', 'required' => true, 'rules' => 'required|integer|min:1|max:9000000000000'],
        'due_on' => ['type' => 'date', 'required' => true, 'rules' => 'required|date_format:Y-m-d'],
        'status' => ['type' => 'select', 'required' => true, 'rules' => 'required|in:planned,completed,cancelled', 'options' => ['planned', 'completed', 'cancelled']],
    ]],
];

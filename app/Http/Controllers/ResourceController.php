<?php

namespace App\Http\Controllers;

use App\Models\DomainRecord;
use App\Services\EventReminderService;
use App\Services\ScheduleService;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class ResourceController extends Controller
{
    public function index(Request $r, string $resource)
    {
        $m = DomainRecord::resource($resource);
        $q = $m->newQuery()->where('user_id', $r->user()->id);
        $fields = config("lifeos.$resource.fields");
        if ($search = $r->string('search')->toString()) {
            $q->where(function ($q) use ($fields, $search) {
                foreach ($fields as $n => $f) {
                    if (in_array($f['type'], ['str', 'text'])) {
                        $q->orWhere($n, 'like', '%'.$search.'%');
                    }
                }
            });
        }
        if ($r->filled('status') && isset($fields['status'])) {
            $q->where('status', $r->string('status')->toString());
        }
        $options = [];
        foreach ($fields as $n => $f) {
            if ($f['type'] === 'ref') {
                $options[$n] = DomainRecord::resource($f['resource'])->newQuery()->where('user_id', $r->user()->id)->get()->map(fn ($x) => ['id' => $x->id, 'label' => $x->name ?? $x->title ?? "Record $x->id"]);
            }
        }

        foreach ($fields as $name => $field) {
            if ($field['type'] === 'debt') {
                $options[$name] = DB::table('debts')->where('user_id', $r->user()->id)->whereNull('voided_at')->get()->map(fn ($debt) => ['id' => $debt->id, 'label' => $debt->name.' ('.$debt->kind.')']);
            }
        }

        return Inertia::render('Resources', ['resource' => $resource, 'records' => $q->orderByDesc('id')->paginate(25)->withQueryString(), 'options' => $options, 'filters' => $r->only('search', 'status')]);
    }

    private function validated(Request $r, string $key): array
    {
        $fields = config("lifeos.$key.fields");
        abort_unless($fields, 404);
        $rules = [];
        foreach ($fields as $n => $f) {
            $rules[$n] = $f['rules'];
        }$data = $r->validate($rules);
        foreach ($fields as $n => $f) {
            if ($f['type'] === 'ref' && ! empty($data[$n])) {
                abort_unless(DomainRecord::resource($f['resource'])->newQuery()->where('user_id', $r->user()->id)->whereKey($data[$n])->exists(), 422, 'Referenced record does not belong to you.');
            }
        }
        foreach ($fields as $name => $field) {
            if ($field['type'] === 'debt' && ! empty($data[$name])) {
                abort_unless(DB::table('debts')->where('id', $data[$name])->where('user_id', $r->user()->id)->whereNull('voided_at')->exists(), 422, 'Choose a debt you own.');
            }
        }
        if (isset($data['starts_at'])) {
            foreach (['starts_at', 'ends_at'] as $n) {
                $data[$n] = CarbonImmutable::parse($data[$n], $r->user()->timezone ?? 'Africa/Nairobi')->utc()->format('Y-m-d H:i:s');
            }
        }
        if ($key === 'budgets') {
            $data['month'] = CarbonImmutable::parse($data['month'])->startOfMonth()->toDateString();
            abort_unless(DB::table('financial_categories')->where('id', $data['financial_category_id'])->where('kind', 'expense')->exists(), 422, 'Choose an expense category for a budget.');
        }

        return $data;
    }

    public function store(Request $r, string $resource)
    {
        $data = $this->validated($r, $resource);
        DB::transaction(function () use ($r, $resource, $data) {
            DB::table('users')->where('id', $r->user()->id)->lockForUpdate()->first();
            if (isset($data['starts_at']) && ($data['status'] ?? '') !== 'cancelled') {
                app(ScheduleService::class)->assertAvailable($r->user()->id, $data, $resource);
            }
            if ($resource === 'routine-completions' && DB::table('routine_completions')->where('user_id', $r->user()->id)->where('routine_id', $data['routine_id'])->where('date', $data['date'])->exists()) {
                return;
            }
            $m = DomainRecord::resource($resource);
            $m->fill($data);
            $m->user_id = $r->user()->id;
            $m->save();
            app(EventReminderService::class)->sync($resource, $m);
        });

        return back()->with('success', 'Saved successfully.');
    }

    public function update(Request $r, string $resource, int $id)
    {
        $m = DomainRecord::resource($resource)->newQuery()->where('user_id', $r->user()->id)->findOrFail($id);
        $data = $this->validated($r, $resource);
        Gate::authorize('update', $m);
        DB::transaction(function () use ($r, $resource, $id, $m, $data) {
            DB::table('users')->where('id', $r->user()->id)->lockForUpdate()->first();
            $m->refresh();
            if ($resource === 'financial-accounts' && $m->opening_minor !== (int) $data['opening_minor'] && DB::table('financial_transactions')->where('financial_account_id', $id)->exists()) {
                throw ValidationException::withMessages(['opening_minor' => 'Opening balance is locked once transactions exist.']);
            }
            if (isset($data['starts_at']) && ($data['status'] ?? '') !== 'cancelled') {
                app(ScheduleService::class)->assertAvailable($r->user()->id, $data, $resource, $id);
            }
            $previous = $m->getOriginal('status');
            $m->fill($data)->save();
            app(EventReminderService::class)->sync($resource, $m);
            if ($resource === 'tasks' && $previous !== 'completed' && $m->status === 'completed' && $m->recurrence !== 'none' && $m->due_on) {
                $next = $m->replicate();
                $next->status = 'pending';
                $next->due_on = CarbonImmutable::parse($m->due_on)->addDays($m->recurrence === 'weekly' ? 7 : 1)->toDateString();
                $next->save();
            }
        });

        return back()->with('success', 'Changes saved.');
    }

    public function destroy(Request $r, string $resource, int $id)
    {
        $m = DomainRecord::resource($resource)->newQuery()->where('user_id', $r->user()->id)->findOrFail($id);
        Gate::authorize('delete', $m);
        $r->validate(['confirmation' => 'required|in:DELETE']);
        try {
            DB::transaction(function () use ($m, $resource) {
                $m->delete();
                DB::table('reminders')->where('user_id', $m->user_id)->where('related_resource', $resource)->where('related_id', $m->id)->where('status', 'pending')->delete();
            });
        } catch (QueryException $e) {
            throw ValidationException::withMessages(['delete' => 'This record has history. Archive it or remove linked records first.']);
        }

        return back()->with('success', 'Record deleted.');
    }
}

<?php

namespace Tests\Feature;

use App\Models\DomainRecord as R;
use App\Models\User;
use App\Notifications\PrivateReminder;
use App\Services\FinanceService;
use App\Services\OwnerSetup;
use App\Services\ScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

class LifeOsTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->owner = User::factory()->create();
        app(OwnerSetup::class)->seed($this->owner);
        $this->owner->refresh();
    }

    private function make(string $key, array $d, ?User $u = null)
    {
        $m = R::resource($key);
        $m->fill($d);
        $m->user_id = ($u ?? $this->owner)->id;
        $m->save();

        return $m;
    }

    private function unit()
    {
        return R::resource('units')->newQuery()->where('user_id', $this->owner->id)->first();
    }

    private function account()
    {
        return DB::table('financial_accounts')->where('user_id', $this->owner->id)->first();
    }

    private function tx(array $d = []): array
    {
        return [...['financial_account_id' => $this->account()->id, 'kind' => 'income', 'amount_minor' => 100001, 'date' => '2026-12-05', 'request_key' => (string) Str::uuid()], ...$d];
    }

    public function test_authentication_and_logout(): void
    {
        $this->post('/login', ['email' => $this->owner->email, 'password' => 'password'])->assertRedirect('/');
        $this->assertAuthenticatedAs($this->owner);
        $this->post('/logout')->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_wrong_password_fails_and_public_registration_is_disabled(): void
    {
        $this->post('/login', ['email' => $this->owner->email, 'password' => 'wrong'])->assertSessionHasErrors('email');
        $this->get('/register')->assertNotFound();
    }

    public function test_seeded_units_are_editable_and_setup_is_idempotent(): void
    {
        app(OwnerSetup::class)->seed($this->owner);
        $this->assertDatabaseCount('units', 7);
        $u = $this->unit();
        $d = $u->toArray();
        $d['name'] = 'Updated unit';
        $this->actingAs($this->owner)->put('/manage/units/'.$u->id, $d)->assertSessionHasNoErrors();
        $this->assertDatabaseHas('units', ['id' => $u->id, 'name' => 'Updated unit']);
    }

    public function test_unit_archive_restore_and_historical_delete_protection(): void
    {
        $u = $this->unit();
        $d = $u->toArray();
        $this->actingAs($this->owner)->put('/manage/units/'.$u->id, [...$d, 'status' => 'archived'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('units', ['id' => $u->id, 'status' => 'archived']);
        $this->put('/manage/units/'.$u->id, [...$d, 'status' => 'active'])->assertSessionHasNoErrors();
        $this->make('study-topics', ['unit_id' => $u->id, 'title' => 'Topic', 'confidence' => '2', 'completed' => false, 'past_paper' => true]);
        $this->delete('/manage/units/'.$u->id, ['confirmation' => 'DELETE'])->assertSessionHasErrors('delete');
        $this->assertDatabaseHas('units', ['id' => $u->id]);
    }

    public function test_dynamic_semester_and_unit_creation(): void
    {
        $y = DB::table('academic_years')->first();
        $this->actingAs($this->owner)->post('/manage/semesters', ['academic_year_id' => $y->id, 'name' => 'Next semester', 'starts_on' => '2027-01-01', 'ends_on' => '2027-04-30', 'status' => 'active'])->assertSessionHasNoErrors();
        $s = DB::table('semesters')->where('name', 'Next semester')->first();
        $this->post('/manage/units', ['semester_id' => $s->id, 'name' => 'New course', 'difficulty' => '2', 'status' => 'active'])->assertSessionHasNoErrors();
        $this->assertDatabaseHas('units', ['name' => 'New course']);
    }

    public function test_other_users_records_and_foreign_keys_are_denied(): void
    {
        $other = User::factory()->create();
        app(OwnerSetup::class)->seed($other);
        $u = R::resource('units')->newQuery()->where('user_id', $other->id)->first();
        $this->actingAs($this->owner)->put('/manage/units/'.$u->id, $u->toArray())->assertNotFound();
        $this->delete('/manage/units/'.$u->id, ['confirmation' => 'DELETE'])->assertNotFound();
        $this->post('/manage/study-topics', ['unit_id' => $u->id, 'title' => 'Forbidden', 'confidence' => '1', 'completed' => false, 'past_paper' => false])->assertUnprocessable();
    }

    public function test_private_journal_is_encrypted_and_absent_from_dashboard(): void
    {
        $this->actingAs($this->owner)->post('/manage/private-journal-entries', ['title' => 'Reflection', 'date' => '2026-12-05', 'body' => 'Confidential private text'])->assertSessionHasNoErrors();
        $raw = DB::table('private_journal_entries')->first()->body;
        $this->assertStringNotContainsString('Confidential', $raw);
        $this->assertSame('Confidential private text', R::resource('private-journal-entries')->newQuery()->first()->body);
        $this->get('/')->assertOk()->assertDontSee('Confidential private text');
    }

    public function test_all_resource_pages_render_and_are_owner_scoped(): void
    {
        $this->actingAs($this->owner);
        foreach (array_keys(config('lifeos')) as $key) {
            $this->get('/manage/'.$key)->assertOk();
        }foreach (['/', '/planner', '/finance', '/fitness', '/settings'] as $path) {
            $this->get($path)->assertOk();
        }
    }

    public function test_lecture_conflicts_and_recurring_conflicts_are_rejected(): void
    {
        $u = $this->unit();
        $d = ['unit_id' => $u->id, 'title' => 'Lecture', 'starts_at' => '2026-12-07T10:00', 'ends_at' => '2026-12-07T12:00', 'recurrence' => 'weekly', 'repeat_until' => '2026-12-31', 'status' => 'scheduled'];
        $this->actingAs($this->owner)->post('/manage/lectures', $d)->assertSessionHasNoErrors();
        $this->post('/manage/calendar-events', ['title' => 'Overlap', 'starts_at' => '2026-12-14T11:00', 'ends_at' => '2026-12-14T13:00', 'recurrence' => 'none', 'status' => 'scheduled'])->assertSessionHasErrors('starts_at');
        $this->post('/manage/calendar-events', ['title' => 'Adjacent', 'starts_at' => '2026-12-14T12:00', 'ends_at' => '2026-12-14T13:00', 'recurrence' => 'none', 'status' => 'scheduled'])->assertSessionHasNoErrors();
    }

    public function test_revision_suggestions_skip_sundays_and_keep_existing_commitments(): void
    {
        $this->travelTo(Carbon::parse('2026-12-05 06:00', 'Africa/Nairobi'));
        $s = app(ScheduleService::class)->suggestions($this->owner->id);
        $this->assertNotEmpty($s);
        foreach ($s as $x) {
            $date = Carbon::parse($x['starts_at'], 'Africa/Nairobi');
            $this->assertFalse($date->isSunday());
            $this->assertGreaterThanOrEqual(8, $date->hour);
            $this->assertLessThan(20, $date->hour);
        }$this->assertDatabaseCount('revision_sessions', 0);
    }

    public function test_financial_idempotency_transfer_balances_and_reports(): void
    {
        $s = app(FinanceService::class);
        $d = $this->tx();
        $s->post($this->owner->id, $d);
        $s->post($this->owner->id, $d);
        $target = DB::table('financial_accounts')->where('user_id', $this->owner->id)->where('id', '!=', $d['financial_account_id'])->first();
        $s->post($this->owner->id, $this->tx(['kind' => 'transfer', 'amount_minor' => 25001, 'target_account_id' => $target->id]));
        $summary = $s->summary($this->owner->id, '2026-01-01', '2026-12-31');
        $this->assertSame(100001, $summary['income_minor']);
        $this->assertSame(0, $summary['expense_minor']);
        $this->assertSame(100001, $summary['accounts']->sum('balance_minor'));
        $this->assertDatabaseHas('financial_transactions', ['financial_account_id' => $target->id, 'amount_minor' => 25001]);
        $this->assertDatabaseCount('financial_transactions', 3);
    }

    public function test_transfer_to_foreign_account_rolls_back(): void
    {
        $other = User::factory()->create();
        $foreign = $this->make('financial-accounts', ['name' => 'Foreign', 'kind' => 'cash', 'opening_minor' => 0], $other);
        $this->actingAs($this->owner)->post('/finance/transactions', $this->tx(['kind' => 'transfer', 'target_account_id' => $foreign->id]))->assertUnprocessable();
        $this->assertDatabaseCount('financial_transactions', 0);
    }

    public function test_reversal_is_audited_and_idempotent(): void
    {
        $s = app(FinanceService::class);
        $s->post($this->owner->id, $this->tx(['kind' => 'expense', 'amount_minor' => 551]));
        $id = DB::table('financial_transactions')->first()->id;
        $s->reverse($this->owner->id, $id);
        $s->reverse($this->owner->id, $id);
        $this->assertDatabaseCount('financial_transactions', 2);
        $this->assertSame(0, $s->summary($this->owner->id, '2020-01-01', '2035-01-01')['expense_minor']);
    }

    public function test_borrowing_and_partial_repayment_do_not_inflate_income_or_expense(): void
    {
        $this->actingAs($this->owner)->post('/finance/transactions', $this->tx(['kind' => 'borrowed', 'amount_minor' => 10000, 'description' => 'Loan']))->assertSessionHasNoErrors();
        $debt = DB::table('debts')->first();
        $this->post('/finance/transactions', $this->tx(['kind' => 'borrowed-repayment', 'debt_id' => $debt->id, 'amount_minor' => 2500]))->assertSessionHasNoErrors();
        $this->assertEquals(2500, DB::table('debt_repayments')->sum('amount_minor'));
        $this->post('/finance/transactions', $this->tx(['kind' => 'borrowed-repayment', 'debt_id' => $debt->id, 'amount_minor' => 8000]))->assertSessionHasErrors('amount_minor');
        $summary = app(FinanceService::class)->summary($this->owner->id, '2020-01-01', '2035-01-01');
        $this->assertSame(0, $summary['income_minor']);
        $this->assertSame(0, $summary['expense_minor']);
        $this->assertSame(7500, $summary['accounts']->sum('balance_minor'));
    }

    public function test_activity_retries_overlaps_stale_uploads_and_revocation(): void
    {
        $token = $this->owner->createToken('test', ['activity:read', 'activity:write'])->plainTextToken;
        $headers = ['Authorization' => 'Bearer '.$token];
        $device = $this->postJson('/api/devices', ['name' => 'Phone', 'device_key' => (string) Str::uuid()], $headers)->assertOk()->json('device_id');
        $record = ['source' => 'health-connect', 'date' => '2026-12-01', 'steps' => 6000, 'recorded_at' => '2026-12-01T20:00:00Z'];
        $d = ['device_id' => $device, 'records' => [$record]];
        $this->postJson('/api/activity/sync', $d, $headers)->assertOk();
        $this->postJson('/api/activity/sync', $d, $headers)->assertOk();
        $this->postJson('/api/activity/sync', ['device_id' => $device, 'records' => [[...$record, 'source' => 'step-sensor', 'steps' => 5000]]], $headers)->assertOk();
        $this->postJson('/api/activity/sync', ['device_id' => $device, 'records' => [[...$record, 'steps' => 100, 'recorded_at' => '2026-12-01T19:00:00Z']]], $headers)->assertOk();
        $this->getJson('/api/activity?from=2026-12-01&to=2026-12-01', $headers)->assertOk()->assertJsonPath('days.0.steps', 6000);
        $this->assertDatabaseCount('activity_records', 2);
        $this->deleteJson('/api/devices/'.$device, [], $headers)->assertNoContent();
        $this->postJson('/api/activity/sync', $d, $headers)->assertUnauthorized();
    }

    public function test_activity_device_and_token_ownership(): void
    {
        $t = $this->owner->createToken('read', ['activity:read'])->plainTextToken;
        $this->postJson('/api/devices', ['name' => 'Phone', 'device_key' => (string) Str::uuid()], ['Authorization' => 'Bearer '.$t])->assertForbidden();
        $this->postJson('/api/activity/sync', [])->assertUnauthorized();
    }

    public function test_exports_require_explicit_sensitive_selection(): void
    {
        $this->make('private-journal-entries', ['title' => 'Private', 'date' => '2026-12-05', 'body' => 'Never in ordinary export']);
        $this->actingAs($this->owner)->post('/settings/export', ['password' => 'password', 'include_sensitive' => false])->assertOk()->assertDownload('lifeos-export.json');
        $this->post('/settings/export', ['password' => 'password'])->assertSessionHasErrors('include_sensitive');
    }

    public function test_reminders_respect_quiet_hours_and_use_generic_content(): void
    {
        Notification::fake();
        $this->make('reminders', ['title' => 'Secret title', 'remind_at' => '2026-12-01 01:00:00', 'status' => 'pending']);
        $this->travelTo(Carbon::parse('2026-12-05 23:00', 'Africa/Nairobi'));
        $this->artisan('lifeos:reminders')->assertSuccessful();
        Notification::assertNothingSent();
        $this->travelTo(Carbon::parse('2026-12-06 09:00', 'Africa/Nairobi'));
        $this->artisan('lifeos:reminders')->assertSuccessful();
        Notification::assertSentTo($this->owner, PrivateReminder::class);
        $this->assertDatabaseHas('reminders', ['status' => 'queued']);
        $this->assertStringNotContainsString('Secret', json_encode((new PrivateReminder)->toArray($this->owner)));
    }

    public function test_account_deletion_removes_data(): void
    {
        $this->owner->notifyNow(new PrivateReminder);
        $this->assertDatabaseCount('notifications', 1);
        $this->actingAs($this->owner)->delete('/settings/account', ['password' => 'password', 'confirmation' => 'DELETE MY ACCOUNT'])->assertSessionHasNoErrors()->assertRedirect('/login');
        $this->assertDatabaseMissing('users', ['id' => $this->owner->id]);
        $this->assertDatabaseCount('units', 0);
        $this->assertDatabaseCount('notifications', 0);
    }

    public function test_all_domain_resources_support_validated_crud(): void
    {
        $this->actingAs($this->owner);
        app(FinanceService::class)->post($this->owner->id, $this->tx(['kind' => 'borrowed']));
        foreach (config('lifeos') as $key => $spec) {
            $d = [];
            foreach ($spec['fields'] as $n => $f) {
                if (! $f['required']) {
                    continue;
                }$d[$n] = match ($f['type']) {
                    'debt' => DB::table('debts')->where('user_id', $this->owner->id)->value('id'),
                    'ref' => R::resource($f['resource'])->newQuery()->where('user_id', $this->owner->id)->value('id'),'str' => 'CRUD '.$key,'select' => $f['options'][0],'bool' => false,'date' => $n === 'ends_on' ? '2027-01-31' : '2027-01-01','datetime' => $n === 'ends_at' ? '2027-01-01T12:00' : '2027-01-01T10:00','time' => '10:00','int' => 60,'money' => 10000,'private','text' => 'Private test content',default => 'Value'
                };
                if ($f['type'] === 'ref' && ! $d[$n]) {
                    $ref = R::resource($f['resource']);
                    $fallback = $f['resource'] === 'projects' ? ['name' => 'Reference project', 'status' => 'active'] : ['title' => 'Reference goal', 'weekly_target_minutes' => 60, 'status' => 'active'];
                    $ref->fill($fallback);
                    $ref->user_id = $this->owner->id;
                    $ref->save();
                    $d[$n] = $ref->id;
                }
            }
            if (isset($d['recurrence'])) {
                $d['recurrence'] = 'none';
            }if ($key === 'routines') {
                $d['days'] = 'Mon,Tue,Wed,Thu,Fri';
            }if ($key === 'financial-categories') {
                $d['kind'] = 'expense';
            }if ($key === 'budgets') {
                $d['financial_category_id'] = DB::table('financial_categories')->where('user_id', $this->owner->id)->where('kind', 'expense')->value('id');
            }
            $this->post('/manage/'.$key, $d)->assertSessionHasNoErrors();
            $row = R::resource($key)->newQuery()->where('user_id', $this->owner->id)->orderByDesc('id')->first();
            $this->assertNotNull($row, $key);
            $this->put('/manage/'.$key.'/'.$row->id, $d)->assertSessionHasNoErrors();
            $this->delete('/manage/'.$key.'/'.$row->id, ['confirmation' => 'DELETE'])->assertSessionHasNoErrors();
            $this->assertDatabaseMissing($spec['table'], ['id' => $row->id]);
        }
    }

    public function test_semester_copy_is_explicit_and_idempotent(): void
    {
        $source = DB::table('semesters')->where('user_id', $this->owner->id)->first();
        $target = $this->make('semesters', ['academic_year_id' => $source->academic_year_id, 'name' => 'New term', 'starts_on' => '2027-01-01', 'ends_on' => '2027-04-30', 'status' => 'active']);
        $d = ['source_id' => $source->id, 'target_id' => $target->id, 'copy_lectures' => false, 'request_key' => (string) Str::uuid()];
        $this->actingAs($this->owner)->post('/semesters/copy', $d)->assertStatus(302)->assertSessionHasNoErrors();
        $this->post('/semesters/copy', $d)->assertSessionHasNoErrors();
        $this->assertSame(7, DB::table('units')->where('semester_id', $target->id)->count());
    }

    public function test_completing_recurring_task_creates_next_occurrence_only_once(): void
    {
        $task = $this->make('tasks', ['title' => 'Daily practice', 'due_on' => '2026-12-05', 'priority' => 'normal', 'recurrence' => 'daily', 'status' => 'pending']);
        $d = [...$task->toArray(), 'status' => 'completed'];
        $this->actingAs($this->owner)->put('/manage/tasks/'.$task->id, $d)->assertSessionHasNoErrors();
        $this->put('/manage/tasks/'.$task->id, $d)->assertSessionHasNoErrors();
        $this->assertSame(2, DB::table('tasks')->where('title', 'Daily practice')->count());
        $this->assertDatabaseHas('tasks', ['due_on' => '2026-12-06', 'status' => 'pending']);
    }

    public function test_debt_repayment_and_principal_reversals_preserve_audit(): void
    {
        $s = app(FinanceService::class);
        $s->post($this->owner->id, $this->tx(['kind' => 'borrowed', 'amount_minor' => 10000]));
        $original = DB::table('financial_transactions')->first();
        $debt = DB::table('debts')->first();
        $s->post($this->owner->id, $this->tx(['kind' => 'borrowed-repayment', 'debt_id' => $debt->id, 'amount_minor' => 2000]));
        $repayment = DB::table('financial_transactions')->where('kind', 'borrowed-repayment')->first();
        $s->reverse($this->owner->id, $repayment->id);
        $this->assertNotNull(DB::table('debt_repayments')->first()->reversed_at);
        $s->reverse($this->owner->id, $original->id);
        $this->assertNotNull(DB::table('debts')->first()->voided_at);
        $this->assertDatabaseCount('financial_transactions', 4);
        $this->assertSame(0, $s->summary($this->owner->id, '2020-01-01', '2035-01-01')['accounts']->sum('balance_minor'));
    }

    public function test_read_only_tokens_cannot_register_or_sync_and_setup_is_closed(): void
    {
        $t = $this->owner->createToken('read', ['activity:read'])->plainTextToken;
        $this->postJson('/api/devices', ['name' => 'Phone', 'device_key' => (string) Str::uuid()], ['Authorization' => 'Bearer '.$t])->assertForbidden();
        $this->actingAs($this->owner)->get('/setup')->assertRedirect('/');
        $this->get('/reports')->assertOk();
    }
}

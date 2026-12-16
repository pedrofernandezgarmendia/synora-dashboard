create table public.synora_reviewed_demo_decisions (
  id uuid primary key,
  record_key text not null check (record_key in ('with_invoice', 'without_invoice')),
  source_record_id text generated always as (record_key) stored,
  rule_id text not null check (rule_id = 'R2'),
  status text not null,
  record_kind text not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 300),
  follow_up_question text,
  supporting_field text not null check (supporting_field in ('invoiceTotalUsd', 'invoiceNumber')),
  supporting_value jsonb,
  approval_actor text not null check (char_length(btrim(approval_actor)) between 1 and 100),
  approval_reason text not null check (char_length(btrim(approval_reason)) between 1 and 500),
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default clock_timestamp(),
  check (
    (status='ready' and record_kind='final' and supporting_field='invoiceTotalUsd'
      and supporting_value is not null and jsonb_typeof(supporting_value)='number' and follow_up_question is null)
    or (status='needs_info' and record_kind='draft' and supporting_field='invoiceNumber'
      and (supporting_value is null or supporting_value='null'::jsonb) and follow_up_question is not null
      and char_length(btrim(follow_up_question)) between 2 and 220)
  )
);

alter table public.synora_reviewed_demo_decisions enable row level security;
revoke all on public.synora_reviewed_demo_decisions from public, anon, authenticated, service_role;
grant select, insert, update on public.synora_reviewed_demo_decisions to service_role;

create function synora_audit.capture_reviewed_demo_decision()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='UPDATE' and (new.id is distinct from old.id or new.record_key is distinct from old.record_key
      or new.revision is distinct from old.revision + 1) then
    raise exception 'Use the current decision identity and advance its revision by one.' using errcode='23514';
  end if;
  insert into synora_audit.decision_events (decision_id, revision, operation, actor, reason, old_value, new_value)
    values (new.id, new.revision, tg_op, new.approval_actor, new.approval_reason,
      case when tg_op='UPDATE' then to_jsonb(old) end, to_jsonb(new));
  return new;
end;
$$;

revoke all on function synora_audit.capture_reviewed_demo_decision() from public, anon, authenticated, service_role;
create trigger capture_synora_reviewed_demo_decision after insert or update on public.synora_reviewed_demo_decisions
for each row execute function synora_audit.capture_reviewed_demo_decision();

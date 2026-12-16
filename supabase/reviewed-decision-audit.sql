alter table public.synora_claim_demo_decisions
  add column if not exists approval_actor text,
  add column if not exists approval_reason text,
  add column if not exists revision integer not null default 1;

alter table public.synora_claim_demo_decisions
  add constraint synora_review_revision_positive check (revision > 0),
  add constraint synora_review_approval_complete check (
    (approval_actor is null and approval_reason is null)
    or (
      nullif(btrim(approval_actor), '') is not null
      and nullif(btrim(approval_reason), '') is not null
      and source_record_id is not null and source_record_id = record_key
      and record_kind is not null
      and ((record_kind = 'final' and status = 'ready') or (record_kind = 'draft' and status = 'needs_info'))
    )
  );

create schema if not exists synora_audit;
revoke all on schema synora_audit from public, anon, authenticated, service_role;

create table synora_audit.decision_events (
  id bigint generated always as identity primary key,
  decision_id uuid not null,
  revision integer not null,
  changed_at timestamptz not null default clock_timestamp(),
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  actor text not null,
  reason text not null,
  old_value jsonb,
  new_value jsonb
);

alter table synora_audit.decision_events enable row level security;
create index synora_decision_events_lookup on synora_audit.decision_events (decision_id, changed_at desc);

create function synora_audit.capture_demo_decision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_name text;
  change_reason text;
begin
  if tg_op = 'UPDATE' then
    if new.revision is distinct from old.revision + 1 then
      raise exception 'A correction must advance the current revision by one.' using errcode = '23514';
    end if;
    if nullif(btrim(new.approval_actor), '') is null or nullif(btrim(new.approval_reason), '') is null then
      raise exception 'A correction requires a reviewer and a reason.' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'DELETE' then
    actor_name := coalesce(auth.uid()::text, current_setting('request.jwt.claim.role', true), session_user::text);
    insert into synora_audit.decision_events (decision_id, revision, operation, actor, reason, old_value)
      values (old.id, old.revision, tg_op, actor_name, 'Decision deleted', to_jsonb(old));
    return old;
  end if;

  actor_name := coalesce(auth.uid()::text, new.approval_actor, 'workflow:' || new.n8n_execution_id, session_user::text);
  change_reason := coalesce(new.approval_reason, 'Decision created by the legacy workflow');
  insert into synora_audit.decision_events (decision_id, revision, operation, actor, reason, old_value, new_value)
    values (new.id, new.revision, tg_op, actor_name, change_reason,
      case when tg_op = 'UPDATE' then to_jsonb(old) end, to_jsonb(new));
  return new;
end;
$$;

revoke all on function synora_audit.capture_demo_decision() from public, anon, authenticated, service_role;

create trigger capture_synora_demo_decision
after insert or update or delete on public.synora_claim_demo_decisions
for each row execute function synora_audit.capture_demo_decision();

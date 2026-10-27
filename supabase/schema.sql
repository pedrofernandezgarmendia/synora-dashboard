-- Synora: AI Workforce for Insurance (sample data model)
-- Run this in the Supabase SQL Editor, then run seed.sql.
-- All data in this project is SYNTHETIC and for demonstration only.

drop view if exists monthly_kpis;
drop view if exists line_summary;
drop table if exists claims;
drop table if exists brokerages;

create table brokerages (
  id           integer primary key,
  name         text not null,
  country      text not null,
  size_tier    text not null check (size_tier in ('small', 'mid', 'large')),
  onboarded_at date not null
);

create table claims (
  id               integer primary key,
  brokerage_id     integer not null references brokerages(id),
  line             text not null check (line in ('health', 'auto', 'life', 'property')),
  submitted_at     date not null,
  amount_claimed   numeric(12, 2) not null,
  handled_by       text not null check (handled_by in ('human', 'ai_agent')),
  processing_hours numeric(8, 2) not null,
  status           text not null check (status in ('approved', 'denied', 'appealed_won', 'appealed_lost')),
  cost_to_process  numeric(10, 2) not null
);

create index claims_submitted_at_idx on claims (submitted_at);
create index claims_brokerage_idx on claims (brokerage_id);

-- Views used by Tableau (or any BI tool) so no aggregation logic lives in the dashboard.
create view monthly_kpis with (security_invoker = true) as
select
  date_trunc('month', submitted_at)::date                                  as month,
  count(*)                                                                  as claims,
  round(100.0 * avg((handled_by = 'ai_agent')::int), 1)                     as ai_share_pct,
  round(avg(processing_hours) filter (where handled_by = 'human'), 1)       as avg_hours_human,
  round(avg(processing_hours) filter (where handled_by = 'ai_agent'), 1)    as avg_hours_ai,
  round(sum(cost_to_process), 2)                                            as total_cost,
  round(100.0 * avg((status in ('approved', 'appealed_won'))::int), 1)      as approval_rate_pct
from claims
group by 1
order by 1;

create view line_summary with (security_invoker = true) as
select
  line,
  handled_by,
  count(*)                          as claims,
  round(avg(processing_hours), 1)   as avg_hours,
  round(avg(cost_to_process), 2)    as avg_cost
from claims
group by 1, 2
order by 1, 2;

-- Security: the public dashboard only needs read access. Keep writes closed.
alter table brokerages enable row level security;
alter table claims enable row level security;

create policy "public read brokerages" on brokerages for select using (true);
create policy "public read claims" on claims for select using (true);

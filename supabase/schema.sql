-- Synora: AI Workforce for Insurance (sample data model)
-- Run this in the Supabase SQL Editor, then run seed.sql.
-- All data in this project is SYNTHETIC and for demonstration only.

drop view if exists brokerage_scorecard;
drop view if exists outcome_summary;
drop view if exists size_band_summary;
drop view if exists turnaround_percentiles;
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

-- Additional analytics views (also usable from Tableau).
create view brokerage_scorecard with (security_invoker = true) as
select
  b.id as brokerage_id, b.name, b.country, b.size_tier,
  count(c.id) as claims,
  round(100.0 * avg((c.handled_by = 'ai_agent')::int), 1) as ai_share_pct,
  round(avg(c.processing_hours) filter (where c.handled_by = 'ai_agent'), 1) as avg_hours_ai,
  round(avg(c.processing_hours) filter (where c.handled_by = 'human'), 1) as avg_hours_human,
  round(100.0 * avg((c.status in ('approved','appealed_won'))::int), 1) as approval_rate_pct,
  round(100.0 * avg((c.processing_hours <= 48)::int), 1) as within_48h_pct,
  round(avg(c.cost_to_process), 2) as avg_cost,
  round(sum(c.cost_to_process), 2) as total_cost
from brokerages b left join claims c on c.brokerage_id = b.id
group by b.id, b.name, b.country, b.size_tier;

create view outcome_summary with (security_invoker = true) as
select handled_by, status, count(*) as claims,
  round(100.0 * count(*) / sum(count(*)) over (partition by handled_by), 1) as pct_of_handler
from claims group by 1, 2 order by 1, 2;

create view size_band_summary with (security_invoker = true) as
select
  case when amount_claimed < 1000 then '1. <$1k'
       when amount_claimed < 3000 then '2. $1-3k'
       when amount_claimed < 10000 then '3. $3-10k'
       when amount_claimed < 30000 then '4. $10-30k'
       else '5. $30k+' end as size_band,
  count(*) as claims,
  round(100.0 * avg((handled_by = 'ai_agent')::int), 1) as ai_share_pct,
  round(avg(processing_hours), 1) as avg_hours,
  round(100.0 * avg((status in ('approved','appealed_won'))::int), 1) as approval_rate_pct
from claims group by 1 order by 1;

create view turnaround_percentiles with (security_invoker = true) as
select handled_by,
  round(percentile_cont(0.5) within group (order by processing_hours)::numeric, 1) as p50_hours,
  round(percentile_cont(0.9) within group (order by processing_hours)::numeric, 1) as p90_hours,
  round(100.0 * avg((processing_hours <= 48)::int), 1) as within_48h_pct
from claims group by 1;

-- Security: the public dashboard only needs read access. Keep writes closed.
alter table brokerages enable row level security;
alter table claims enable row level security;

create policy "public read brokerages" on brokerages for select using (true);
create policy "public read claims" on claims for select using (true);

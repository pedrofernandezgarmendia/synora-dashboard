import postgres from 'postgres';
import supabaseCA from './supabase-ca.js';

let activePool;
let poolUrl;

function ledger(connection) {
  if (!activePool || poolUrl !== connection) {
    const url = new URL(connection);
    url.searchParams.delete('sslmode');
    const supabasePooler = /^aws-\d+-[a-z-]+-\d+\.pooler\.supabase\.com$/.test(url.hostname);
    poolUrl = connection;
    activePool = postgres(url.toString(), {
      ssl: { rejectUnauthorized: true, ...(supabasePooler ? { ca: supabaseCA } : {}) },
      prepare: false, max: 2, idle_timeout: 10, connect_timeout: 5,
    });
  }
  return activePool;
}

export async function readReviewedDecision(connection, id) {
  const sql = ledger(connection);
  const [row] = await sql`
    select id, source_record_id, rule_id, status, record_kind, reason,
      follow_up_question, supporting_field, supporting_value, created_at, revision
    from public.synora_reviewed_demo_decisions where id = ${id}
  `;
  return row ?? null;
}

export async function writeReviewedDecision(connection, review) {
  const sql = ledger(connection);
  const decision = review.decision;
  const value = sql.json(decision.supporting_value);
  const reviewer = 'synora-lab-reviewer';
  const correction = review.correction;
  if (correction) {
    const [row] = await sql`
      update public.synora_reviewed_demo_decisions
      set revision = revision + 1, status = ${decision.status}, record_kind = ${decision.record_kind},
          reason = ${decision.reason}, follow_up_question = ${decision.follow_up_question},
          supporting_field = ${decision.supporting_field}, supporting_value = ${value},
          approval_actor = ${reviewer}, approval_reason = ${correction.reason}
      where id = ${correction.id} and revision = ${correction.revision}
        and record_key = ${decision.source_record_id}
      returning id, revision
    `;
    return row ? { ...row, created: false } : null;
  }
  const rows = await sql`
    insert into public.synora_reviewed_demo_decisions
      (id, record_key, rule_id, status, record_kind, reason, follow_up_question, supporting_field,
       supporting_value, approval_actor, approval_reason)
    values (${review.id}, ${decision.source_record_id}, ${decision.rule_id}, ${decision.status},
      ${decision.record_kind}, ${decision.reason}, ${decision.follow_up_question},
      ${decision.supporting_field}, ${value}, ${reviewer}, 'Reviewer approved the displayed synthetic decision.')
    on conflict (id) do nothing returning id
  `;
  return { id: review.id, created: rows.length > 0 };
}

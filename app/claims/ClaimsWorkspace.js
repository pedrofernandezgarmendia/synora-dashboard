'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import fixtures from '../../public/claims/decision-fixtures.json';
import { claimFields, previewDemoDecision, readDemoDecision, recentDecision, rememberDecision, saveDemoDecision } from './demo';
import styles from './Claims.module.css';

const { records, ruleId, shared } = fixtures;
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function detail(field, value) {
  if (typeof value === 'number' && field === 'invoiceTotalUsd') return dollars.format(value);
  return value ?? 'Missing';
}

function resultHref(id) {
  return '/claims?result=' + encodeURIComponent(id);
}

async function decisionRequest(options, id) {
  const url = '/api/claim-decisions' + (id ? '?id=' + encodeURIComponent(id) : '');
  const response = await fetch(url, { cache: 'no-store', ...options });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'The decision service did not respond.');
  return data;
}

function SavedDecision({ id, connected }) {
  const [result, setResult] = useState(null);
  const [key, setKey] = useState('');
  const [lookupKey, setLookupKey] = useState('');

  useEffect(() => {
    if (!id.startsWith('local-') && !lookupKey) return;
    const abort = new AbortController();
    async function reopen() {
      try {
        const decision = id.startsWith('local-')
          ? readDemoDecision(id)
          : (await decisionRequest({ signal: abort.signal, headers: { Authorization: `Bearer ${lookupKey}` } }, id)).decision;
        if (!abort.signal.aborted) setResult({ decision });
      } catch (error) {
        if (!abort.signal.aborted) setResult({ error: error.message });
      }
    }
    void reopen();
    return () => abort.abort();
  }, [id, lookupKey]);

  const decision = result?.decision;
  const record = records.find(({ key }) => key === decision?.source_record_id);
  return (
    <section className={styles.panel} aria-labelledby="saved-heading">
      <Link href="/claims" className={styles.back}>← Back to demo claims</Link>
      <h2 id="saved-heading">Saved decision</h2>
      {!id.startsWith('local-') && !decision && connected && (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (key.trim() !== lookupKey) {
            setResult(null);
            setLookupKey(key.trim());
          }
        }}>
          <label>Lab access key <input type="password" autoComplete="off" maxLength={512} value={key} onChange={(event) => setKey(event.target.value)} /></label>
          <button className={styles.primary} type="submit" disabled={!key.trim()}>Open saved decision</button>
        </form>
      )}
      {!result && (id.startsWith('local-') || lookupKey) && <p role="status">Opening decision…</p>}
      {!id.startsWith('local-') && !connected && <p role="status">Connected decision storage is unavailable.</p>}
      {result?.error && <p className={styles.error} role="alert">{result.error}</p>}
      {decision && (
        <>
          <p className={decision.status === 'needs_info' ? styles.warning : styles.success} role="status">
            {decision.status === 'needs_info' ? 'Needs information' : 'Ready for broker review'}
          </p>
          <dl className={styles.details}>
            <div><dt>Demo claim</dt><dd>{record?.label ?? decision.source_record_id}</dd></div>
            <div><dt>Rule</dt><dd>{decision.rule_id} · First missing claim detail</dd></div>
            <div><dt>Evidence</dt><dd>{claimFields[decision.supporting_field] ?? decision.supporting_field} · {detail(decision.supporting_field, decision.supporting_value)}</dd></div>
            {decision.reason && <div><dt>Reason</dt><dd>{decision.reason}</dd></div>}
            {decision.follow_up_question && <div><dt>Follow-up</dt><dd>{decision.follow_up_question}</dd></div>}
            <div><dt>Decision ID</dt><dd className={styles.identifier}>{decision.id}</dd></div>
          </dl>
          <p className={styles.note}>{id.startsWith('local-') ? 'Saved in this browser.' : 'Saved by the connected decision workflow.'}</p>
        </>
      )}
    </section>
  );
}

function DemoClaims({ connected }) {
  const [openKey, setOpenKey] = useState(null);
  const [recent, setRecent] = useState({});
  const [save, setSave] = useState(null);
  const [key, setKey] = useState('');
  const [preview, setPreview] = useState(null);
  const selected = records.find(({ key }) => key === openKey);
  const pending = save?.pending;

  useEffect(() => {
    setRecent(Object.fromEntries(records.map(({ key }) => [key, recentDecision(key)])));
  }, []);

  function reviewRequest(input) {
    return decisionRequest({
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key.trim()}` },
      body: JSON.stringify(input),
    });
  }

  async function prepareDecision() {
    if (!selected || pending || preview) return;
    setSave({ pending: true });
    try {
      const reviewed = key.trim() ? await reviewRequest({ action: 'preview', recordKey: selected.key })
        : { decision: { ...previewDemoDecision(selected, ruleId, shared), id: 'local-' + crypto.randomUUID() },
          destination: 'this browser' };
      setPreview(reviewed);
      setSave(null);
    } catch (error) {
      setSave({ error: error.message });
    }
  }

  async function saveDecision() {
    if (!preview || pending || save?.id) return;
    setSave({ pending: true });
    try {
      const result = preview.token ? await reviewRequest({ action: 'approve', token: preview.token })
        : saveDemoDecision(preview.decision);
      rememberDecision(selected.key, result.id);
      setRecent((previous) => ({ ...previous, [selected.key]: result.id }));
      setSave({ id: result.id });
    } catch (error) {
      setSave({ error: error.message });
    }
  }

  return (
    <>
      <p className={styles.note}>Demo decisions stay in this browser unless you use connected storage.</p>
      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="demo-heading">
          <h2 id="demo-heading">Demo claims</h2>
          <ul className={styles.claims}>
            {records.map((record) => (
              <li key={record.key}>
                <button
                  type="button"
                  className={styles.claimButton}
                  aria-pressed={openKey === record.key}
                  disabled={pending}
                  onClick={() => {
                    if (openKey === record.key) return;
                    setOpenKey(record.key);
                    setSave(null);
                    setPreview(null);
                  }}
                >
                  <strong>Open demo claim {record.label.replace('Record ', '')}</strong>
                  <span>{record.invoiceNumber ? 'Invoice number provided' : 'Invoice number missing'}</span>
                </button>
                {recent[record.key] && (
                  <Link className={styles.reopen} href={resultHref(recent[record.key])}>
                    Reopen saved decision <span className={styles.visuallyHidden}>for {record.label}</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="review-heading">
          <h2 id="review-heading">{selected ? `Review ${selected.label.toLowerCase()}` : 'Claim review'}</h2>
          {selected ? (
            <>
              <dl className={styles.details}>
                {Object.entries({ ...shared, invoiceNumber: selected.invoiceNumber }).map(([field, value]) => (
                  <div key={field}><dt>{claimFields[field]}</dt><dd>{detail(field, value)}</dd></div>
                ))}
              </dl>
              <p className={styles.rule}><strong>{ruleId} · First missing claim detail</strong><br />Check the five fields above in order. Flag the first missing field or mark the file ready for broker review.</p>
              {connected && <label>Lab access key for connected storage <input type="password" autoComplete="off" maxLength={512}
                value={key} disabled={pending || Boolean(preview)} onChange={(event) => setKey(event.target.value)} /></label>}
              {!preview && <button type="button" className={styles.primary} onClick={prepareDecision} disabled={pending}>
                {pending ? 'Preparing review…' : 'Preview decision'}
              </button>}
              {preview && !save?.id && (
                <div>
                  <p><strong>{preview.decision.status === 'needs_info' ? 'Needs information' : 'Ready for broker review'}</strong></p>
                  <p>{preview.decision.reason} {preview.decision.follow_up_question}</p>
                  <p>{claimFields[preview.decision.supporting_field]} · {detail(preview.decision.supporting_field, preview.decision.supporting_value)}</p>
                  <p>Save to {preview.destination}</p>
                  <button type="button" className={styles.primary} onClick={saveDecision} disabled={pending}>
                    {pending ? 'Saving decision…' : 'Approve and save decision'}
                  </button>
                  <button type="button" className={styles.claimButton} disabled={pending}
                    onClick={() => { setPreview(null); setSave(null); }}>Cancel review</button>
                </div>
              )}
              {save?.error && <p className={styles.error} role="alert">{save.error}</p>}
              {save?.id && <p className={styles.success} role="status">Decision saved. Open it from the demo claim list.</p>}
            </>
          ) : <p>Select a demo claim to see its details before running the check.</p>}
        </section>
      </div>
    </>
  );
}

export default function ClaimsWorkspace({ connected, resultId }) {
  return resultId ? <SavedDecision id={resultId} connected={connected} /> : <DemoClaims connected={connected} />;
}

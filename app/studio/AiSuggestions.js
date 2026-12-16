'use client';

import { useEffect, useState } from 'react';
import styles from './AiSuggestions.module.css';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const dates = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const money = (amount) => usd.format(amount);
const month = (period) => dates.format(new Date(`${period}-01T00:00:00Z`));

function Outcome({ receipt }) {
  const { decision, action, outcome } = receipt;
  const status = decision === 'rejected' ? 'Rejected · no action ran'
    : outcome.status === 'completed' ? (action === 'task' ? 'Approved · task created' : 'Approved · action completed')
    : outcome.status === 'failed' ? 'Approved · provider declined the action'
    : outcome.status === 'accepted' ? 'Approved · provider accepted the action'
    : 'Approved · check the destination for the result';

  return <div className={styles.outcome}>
    <strong>{status}</strong>
    <span>{receipt.decidedBy} · <time dateTime={receipt.decidedAt}>{new Date(receipt.decidedAt).toLocaleString('en-US')}</time></span>
    {outcome.url && <a href={outcome.url} target="_blank" rel="noreferrer">Open action ↗</a>}
  </div>;
}

export default function AiSuggestions({ scenario, assumptions, onApplyFunding }) {
  const [state, setState] = useState({ status: 'loading' });
  const [version, setVersion] = useState(0);
  const [reviewer, setReviewer] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState([]);
  const [historyState, setHistoryState] = useState('idle');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const query = new URLSearchParams({ scenario, ...assumptions });
        const response = await fetch(`/api/suggestions?${query}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Could not load suggestion');
        const data = await response.json();
        if (!controller.signal.aborted) setState(data);
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' });
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [scenario, assumptions, version]);

  async function refreshHistory() {
    setHistoryState('loading');
    try {
      const response = await fetch('/api/suggestions?view=activity');
      if (!response.ok) throw new Error('Could not load history');
      const data = await response.json();
      setHistory(data.history);
      setHistoryState('ready');
    } catch { setHistoryState('error'); }
  }

  async function review(decision) {
    if (waiting || state.status !== 'pending') return;
    setWaiting(true);
    setMessage('');
    try {
      const response = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: state.token, decision, name: reviewer.trim(), accessKey }),
      });
      const data = await response.json();
      if (!response.ok) { setMessage(data.error || 'The decision could not be saved.'); return; }
      setAccessKey('');
      setState({ status: 'reviewed', receipt: data.receipt });
      if (expanded) refreshHistory();
      if (decision === 'approve' && data.receipt.decision === 'approved' && data.receipt.action === 'numeric') {
        onApplyFunding(data.receipt.signal);
      }
    } catch { setMessage('The decision could not be confirmed. Reload the suggestion before retrying.'); }
    finally { setWaiting(false); }
  }

  const proposal = state.proposal ?? state.receipt;
  const tasks = history.filter((item) => item.decision === 'approved' && item.action === 'task' && !item.external);

  return (
    <section id="ai-suggestions" className={styles.card} aria-labelledby="ai-suggestions-heading" lang="en">
      <header className={styles.header}>
        <div><h2 id="ai-suggestions-heading">AI Suggestions</h2><p>Cash watch · checks projected monthly closing cash against a $150,000 floor.</p></div>
        <span className={styles.tag}>{scenario}</span>
      </header>

      <div className={styles.body}>
        {state.status === 'loading' && <p role="status">Checking projected cash…</p>}
        {state.status === 'clear' && <p role="status" className={styles.clear}>Projected cash stays at or above the floor in this scenario.</p>}
        {state.status === 'error' && <p role="alert">The suggestion could not be loaded. <button type="button" className={styles.secondary} onClick={() => { setState({ status: 'loading' }); setVersion(version + 1); }}>Retry</button></p>}
        {proposal && <>
          <div className={styles.alert}>
            <strong>Projected cash falls below the floor in {month(proposal.signal.firstMonth)}.</strong>
            <p>Closing cash is {money(proposal.signal.firstCash)} that month. The projected low is {money(proposal.signal.lowestCash)} in {month(proposal.signal.lowestMonth)}.</p>
          </div>
          {proposal.draft && <div className={styles.draft}>
            <small>{proposal.actionLabel} · {proposal.destination}</small>
            <h3>{proposal.title}</h3><p>{proposal.draft}</p>
            {proposal.action === 'numeric' && <strong>{money(proposal.signal.assumptions.funding * 1000)} → {money(proposal.signal.targetFunding * 1000)} in simulated starting capital</strong>}
          </div>}
          {state.status === 'pending' && <div className={styles.review}>
            <label htmlFor="suggestion-reviewer">Reviewer name<input id="suggestion-reviewer" value={reviewer} onChange={(event) => setReviewer(event.target.value)} maxLength={64} autoComplete="name" /></label>
            {proposal.external && <label htmlFor="suggestion-access">Reviewer access key<input id="suggestion-access" type="password" value={accessKey} onChange={(event) => setAccessKey(event.target.value)} maxLength={256} autoComplete="off" /></label>}
            <div className={styles.buttons}>
              <button type="button" className={styles.approve} disabled={waiting || (proposal.external ? !accessKey : reviewer.trim().length < 2)} onClick={() => review('approve')}>Approve</button>
              <button type="button" className={styles.secondary} disabled={waiting || reviewer.trim().length < 2} onClick={() => review('reject')}>Reject</button>
            </div>
          </div>}
          {message && <p role="alert">{message}</p>}
          {state.status === 'reviewed' && <div role="status"><Outcome receipt={state.receipt} /></div>}
        </>}
      </div>

      <details className={styles.history} open={expanded} onToggle={(event) => {
        const open = event.currentTarget.open;
        setExpanded(open);
        if (open && historyState === 'idle') refreshHistory();
      }}>
        <summary>Task inbox &amp; decision history</summary>
        {historyState === 'loading' && <p role="status">Loading activity…</p>}
        {historyState === 'error' && <p role="alert">Activity is unavailable. <button type="button" className={styles.secondary} onClick={refreshHistory}>Retry</button></p>}
        {historyState === 'ready' && <>
          <h3>Synora task inbox <span>{tasks.length}</span></h3>
          {tasks.length === 0 ? <p>No tasks created in this browser session.</p> : <ul>{tasks.map((item) => <li key={item.id}>
            <strong>{item.title}</strong><p>{item.draft}</p><Outcome receipt={item} />
          </li>)}</ul>}
          <h3>Recent decisions</h3>
          {history.length === 0 ? <p>No decisions yet.</p> : <ul>{history.map((item) => <li key={item.id}>
            <strong>{item.actionLabel} · {item.signal.scenario}</strong><Outcome receipt={item} />
          </li>)}</ul>}
        </>}
      </details>
    </section>
  );
}

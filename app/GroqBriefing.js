'use client';

import { useState } from 'react';
import styles from './GroqBriefing.module.css';

export default function GroqBriefing() {
  const [state, setState] = useState({ status: 'idle', text: '' });

  async function loadBriefing() {
    setState({ status: 'loading', text: '' });

    try {
      const response = await fetch('/api/synora-briefing');
      const data = await response.json();
      if (!response.ok || typeof data.briefing !== 'string') {
        throw new Error('Briefing unavailable');
      }
      setState({ status: 'ready', text: data.briefing });
    } catch {
      setState({ status: 'error', text: 'The briefing is temporarily unavailable. Try again in a moment.' });
    }
  }

  return (
    <details className={styles.briefing}>
      <summary>AI briefing</summary>
      <div className={styles.panel}>
        <p>Get a quick guide to the investor dashboard and the pilot demo.</p>
        {state.status !== 'ready' && (
          <button type="button" onClick={loadBriefing} disabled={state.status === 'loading'}>
            {state.status === 'error' ? 'Try again' : 'Generate briefing'}
          </button>
        )}
        <div className={styles.result} role="status" aria-live="polite">
          {state.status === 'loading' ? 'Generating briefing…' : state.text}
        </div>
        {state.status === 'ready' && <small>AI-generated with Groq</small>}
      </div>
    </details>
  );
}

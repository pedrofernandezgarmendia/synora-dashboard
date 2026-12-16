'use client';

import { useRef, useState } from 'react';
import styles from './ExplainArr.module.css';

export default function ExplainArr({ scenario, assumptions, language = 'en' }) {
  const dialog = useRef(null);
  const [result, setResult] = useState({ status: 'idle' });
  const spanish = language === 'es';

  function open() {
    dialog.current.showModal();
    if (result.status === 'idle' || result.status === 'error') explain();
  }

  async function explain() {
    setResult({ status: 'loading' });

    try {
      const query = new URLSearchParams({ scenario });
      if (assumptions) {
        query.set('brokers', assumptions.brokers);
        query.set('insurers', assumptions.insurers);
      }
      if (spanish) query.set('language', 'es');
      const response = await fetch(`/api/explain-arr?${query}`);
      if (!response.ok) throw new Error('Explanation unavailable');
      setResult({ status: 'ready', explanation: await response.json() });
    } catch {
      setResult({ status: 'error' });
    }
  }

  return (
    <div className={styles.explain}>
      <button className={styles.trigger} type="button" onClick={open} aria-haspopup="dialog">
        {spanish ? 'Explicar con IA' : 'Explain with AI'}
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-label={spanish ? 'Explicación del ARR' : 'ARR explanation'} onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <div className={styles.content}>
          <div className={styles.heading}>
            <div>
              <p>{spanish ? 'Proyección financiera' : 'Financial projection'}</p>
              <h2>{spanish ? '¿Por qué cambió el ARR?' : 'Why did ARR change?'}</h2>
            </div>
            <button className={styles.close} type="button" autoFocus onClick={() => dialog.current.close()} aria-label={spanish ? 'Cerrar explicación' : 'Close explanation'}>×</button>
          </div>
          <div role="status" aria-live="polite">
            {result.status === 'loading' && <p className={styles.message}>{spanish ? 'Preparando la explicación…' : 'Generating explanation…'}</p>}
            {result.status === 'error' && <p className={styles.message}>{spanish ? 'No pudimos explicar el ARR en este momento.' : 'Couldn’t explain ARR right now.'}</p>}
            {result.status === 'ready' && (
              <div className={styles.answer}>
                <p>{result.explanation.change}</p>
                <p><strong>{spanish ? 'Hipótesis:' : 'Hypothesis:'}</strong> {result.explanation.hypothesis}</p>
                <p><strong>{spanish ? 'Qué revisar:' : 'Check:'}</strong> {result.explanation.check}</p>
              </div>
            )}
          </div>
          {result.status === 'error' && <button className={styles.trigger} type="button" onClick={explain}>{spanish ? 'Reintentar' : 'Try again'}</button>}
          {result.status === 'ready' && <p className={styles.attribution}>Groq · GPT-OSS 20B</p>}
        </div>
      </dialog>
    </div>
  );
}

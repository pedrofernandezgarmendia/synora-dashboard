'use client';

import { useState } from 'react';
import styles from './Studio.module.css';

export default function WorkflowConnection() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState(null);

  async function testConnection(event) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    const fallback = 'No se pudo comprobar la conexión.';

    try {
      const response = await fetch('/api/test-connection');
      const data = await response.json();
      if (!response.ok) {
        setResult({ error: data.error || fallback });
        return;
      }
      setResult({ message: data.message });
    } catch {
      setResult({ error: fallback });
    } finally {
      setPending(false);
    }
  }

  return (
    <section className={styles.workflowConnection} aria-labelledby="workflow-connection-title">
      <h2 id="workflow-connection-title">Conexión con n8n</h2>
      <form onSubmit={testConnection}>
        <button type="submit" disabled={pending}>
          {pending ? 'Comprobando…' : <span lang="en">Test connection</span>}
        </button>
      </form>
      <div role="status">
        {result?.message && <p lang="en">{result.message}</p>}
        {result?.error && <p className={styles.workflowError}>{result.error}</p>}
      </div>
    </section>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './AskData.module.css';

const examples = [
  { title: 'Presión sobre la caja', detail: '20 % menos corredores', question: '¿En qué mes nos quedamos sin caja si captamos un 20 % menos de corredores?' },
  { title: 'Primer mes rentable', detail: 'Escenario seleccionado', question: '¿Cuál sería el primer mes rentable con los supuestos actuales?' },
  { title: 'ARR al cierre de 2029', detail: 'Ingresos recurrentes', question: '¿Cuál es el ARR proyectado al cierre de 2029?' },
];

export default function AskData({ scenario, assumptions, month, monthLabel, scenarioLabel }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(null);
  const [failure, setFailure] = useState(null);
  const thread = useRef(null);
  const questionInput = useRef(null);
  const requestInProgress = useRef(false);
  const scope = `${scenarioLabel} · ${monthLabel}`;
  const hasConversation = messages.length > 0 || pending || failure;

  useEffect(() => {
    const log = thread.current;
    log.scrollTop = log.scrollHeight;
  }, [messages, pending, failure]);

  useEffect(() => {
    if (!failure?.retryAt) return;
    let timer;
    function allowRetryWhenReady() {
      const delay = failure.retryAt - Date.now();
      if (delay <= 0) setFailure((current) => current === failure ? { ...current, retryAt: 0 } : current);
      else timer = window.setTimeout(allowRetryWhenReady, Math.min(delay, 2_147_483_647));
    }
    allowRetryWhenReady();
    return () => window.clearTimeout(timer);
  }, [failure]);

  async function send(text) {
    const content = text.trim();
    if (!content || requestInProgress.current) return;

    requestInProgress.current = true;
    setQuestion('');
    setFailure(null);
    setPending({ role: 'user', content, scope });

    try {
      const response = await fetch('/api/ask-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario, assumptions, month, question: content,
          history: messages.slice(-3).map(({ role, content }) => ({ role, content })),
        }),
      });
      if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After')) || 60;
        setFailure({ content, scope, retryAt: Date.now() + seconds * 1000 });
        return;
      }
      if (!response.ok) throw new Error('Request failed');
      const { answer } = await response.json();
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('Empty answer');
      setMessages((previous) => [...previous, { role: 'user', content, scope }, { role: 'assistant', content: answer, scope }]);
    } catch {
      setFailure({ content, scope });
    } finally {
      setPending(null);
      requestInProgress.current = false;
    }
  }

  return (
    <section id="ask-data" className={styles.chat} aria-labelledby="ask-data-heading">
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.mark} aria-hidden="true">◇</span>
          <div>
            <h2 id="ask-data-heading" lang="en">Ask your data</h2>
            <p>Consulta las proyecciones de tu escenario.</p>
          </div>
        </div>
        <span className={styles.scope} title="Escenario y mes seleccionados">{scope}</span>
      </header>
      <div className={styles.workspace}>
        <aside className={styles.examples} aria-labelledby="ask-data-examples">
          <h3 id="ask-data-examples">Preguntas sugeridas</h3>
          {examples.map(({ title, detail, question: example }) => (
            <button type="button" key={title} title={example} disabled={Boolean(pending)} onClick={() => send(example)}>
              <span><strong>{title}</strong><small>{detail}</small></span>
              <span className={styles.arrow} aria-hidden="true">↗</span>
            </button>
          ))}
        </aside>
        <div className={styles.conversation}>
          {hasConversation && (
            <button className={styles.reset} type="button" disabled={Boolean(pending)} onClick={() => {
              setMessages([]);
              setFailure(null);
              setQuestion('');
              questionInput.current?.focus();
            }}>Nueva conversación</button>
          )}
          <div className={styles.thread} ref={thread} role="log" aria-label="Conversación sobre los datos">
            {!hasConversation && (
              <div className={styles.empty}>
                <strong>¿Qué quieres saber del escenario {scenarioLabel}?</strong>
                <p>Empieza con una sugerencia o escribe tu propia pregunta.</p>
              </div>
            )}
            {[...messages, ...(pending ? [pending] : [])].map((message, index) => (
              <div key={index} className={message.role === 'user' ? styles.user : styles.assistant}>
                <span>{message.role === 'user' ? 'Tú' : `Synora · ${message.scope}`}</span>
                <p>{message.content}</p>
              </div>
            ))}
            {pending && <p role="status" className={styles.status}>Buscando la respuesta…</p>}
            {failure && (
              <div className={styles.status} role="alert">
                <p>{failure.retryAt ? 'El proveedor está ocupado. Podrás reintentar cuando se habilite el botón.' : 'No pudimos obtener una respuesta.'}</p>
                <button type="button" disabled={Boolean(failure.retryAt)} onClick={() => send(failure.content)}>Reintentar</button>
              </div>
            )}
          </div>
          <form className={styles.form} onSubmit={(event) => { event.preventDefault(); send(question); }}>
            <label htmlFor="synora-question" className={styles.hiddenLabel}>Pregunta sobre el modelo</label>
            <input ref={questionInput} id="synora-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Pregunta sobre tus proyecciones…" maxLength={500} />
            <button type="submit" disabled={!question.trim() || Boolean(pending)}>Enviar <span aria-hidden="true">↑</span></button>
          </form>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ExplainArr from '../ExplainArr';
import AskData from './AskData';
import AiSuggestions from './AiSuggestions';
import WorkflowConnection from './WorkflowConnection';
import { readStudioInputs, simulateStudio, studioControls, studioDefaults } from '../model';
import ProjectionChart from './ProjectionChart';
import styles from './Studio.module.css';

const scenarios = { Conservative: 'Conservador', Base: 'Base', Upside: 'Expansión' };
const definitions = {
  brokers: { label: 'Captación de corredores', description: 'Ritmo del escenario', unit: '%' },
  insurers: { label: 'Captación de aseguradoras', description: 'Ritmo del escenario', unit: '%' },
  funding: { label: 'Capital inicial', description: 'Financiación al inicio del modelo', unit: 'k' },
};
const defaultProjection = simulateStudio('Base', studioDefaults);
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const months = Array.from({ length: 36 }, (_, index) => new Date(Date.UTC(2027, index, 1)));
const monthFormat = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortMonthFormat = new Intl.DateTimeFormat('es-EC', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function money(value) {
  const magnitude = Math.abs(value);
  const quantity = magnitude >= 1e6 ? `${+(magnitude / 1e6).toFixed(2)}M`
    : magnitude >= 1000 ? `${+(magnitude / 1000).toFixed(1)}k` : number.format(magnitude);
  return `${value < 0 ? '−' : ''}$${quantity}`;
}

function fullMoney(value) {
  return `${value < 0 ? '−' : ''}US$${number.format(Math.abs(value))}`;
}

const deltaMoney = (value) => `${value > 0 ? '+' : ''}${money(value)}`;
const labelMonth = (index) => monthFormat.format(months[index]);

function Assumption({ name, value, onChange }) {
  const { min, max, step } = studioControls[name];
  const { label, description, unit } = definitions[name];
  const displayed = unit === 'k' ? `$${value}k` : `${value}%`;
  return (
    <div className={styles.assumption}>
      <label htmlFor={`studio-${name}`}><span>{label}</span><output htmlFor={`studio-${name}`}>{displayed}</output></label>
      <input id={`studio-${name}`} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={unit === 'k' ? `${value} mil dólares` : `${value} por ciento`}
        style={{ '--range-progress': `${(value - min) * 100 / (max - min)}%` }}
        onChange={(event) => onChange(name, Number(event.target.value))} />
      <small>{description}</small>
    </div>
  );
}

export default function Studio() {
  const method = useRef(null);
  const activeScenario = useRef(null);
  const [scenario, setScenario] = useState('Base');
  const [assumptions, setAssumptions] = useState(studioDefaults);
  const [metric, setMetric] = useState('arr');
  const [month, setMonth] = useState(35);
  const [compare, setCompare] = useState(true);
  const [share, setShare] = useState('');
  const [shareLink, setShareLink] = useState('');

  useEffect(() => {
    activeScenario.current = { scenario, assumptions, metric, month, compare };
  }, [scenario, assumptions, metric, month, compare]);

  useEffect(() => {
    const query = new URL(window.location.href).searchParams;
    const state = readStudioInputs(query);
    setScenario(state.scenario);
    setAssumptions(state.assumptions);
    if (query.get('metric') === 'cash') setMetric('cash');
    const period = Number(query.get('month'));
    if (query.has('month') && Number.isInteger(period) && period >= 0 && period < 36) setMonth(period);
    if (query.get('compare') === '0') setCompare(false);
  }, []);

  const projection = useMemo(() => simulateStudio(scenario, assumptions), [scenario, assumptions]);
  const custom = Object.keys(studioDefaults).some((key) => assumptions[key] !== studioDefaults[key]);
  const lastYear = projection.years[2];
  const baseChange = lastYear.arr - defaultProjection.years[2].arr;
  const minimumCash = Math.min(...projection.cash);
  const lowMonth = projection.cash.indexOf(minimumCash);
  const firstShortfall = projection.cash.findIndex((value) => value < 0);
  const firstProfit = projection.first_profit_month ? shortMonthFormat.format(months[projection.first_profit_month - 1]) : 'Fuera del horizonte';
  const cash = metric === 'cash';
  const accent = cash ? '#f3ad90' : '#d3fa86';
  const monthChange = projection[metric][month] - defaultProjection[metric][month];
  const hasComparison = compare && (scenario !== 'Base' || custom);
  const scenarioKey = `${scenario}-${assumptions.brokers}-${assumptions.insurers}`;

  function applyScenario(next) {
    setScenario(next);
    setAssumptions(studioDefaults);
    setShare('');
    setShareLink('');
  }

  function setAssumption(key, value) {
    setAssumptions((current) => ({ ...current, [key]: value }));
    setShare('');
    setShareLink('');
  }

  function applyFunding(signal) {
    const active = activeScenario.current;
    if (active?.scenario !== signal.scenario || Object.keys(studioDefaults).some((key) => active.assumptions[key] !== signal.assumptions[key])) return;
    setAssumption('funding', signal.targetFunding);
    const url = new URL(window.location.href);
    url.search = new URLSearchParams({ scenario: active.scenario, ...active.assumptions, funding: signal.targetFunding, metric: active.metric, month: active.month, compare: active.compare ? 1 : 0 });
    window.history.replaceState(null, '', url);
  }

  async function copyLink() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = new URLSearchParams({ scenario, ...assumptions, metric, month, compare: compare ? 1 : 0 });
    setShareLink(url.href);
    try {
      await navigator.clipboard.writeText(url.href);
      setShare('Enlace copiado');
    } catch {
      setShare('Copia este enlace');
    }
  }

  function downloadCsv() {
    const lines = ['mes,escenario,arr_usd,caja_usd,arr_base_usd,caja_base_usd,ritmo_corredores_pct,ritmo_aseguradoras_pct,capital_inicial_usd'];
    months.forEach((time, index) => lines.push([
      time.toISOString().slice(0, 7), scenario, projection.arr[index], projection.cash[index],
      defaultProjection.arr[index], defaultProjection.cash[index], assumptions.brokers,
      assumptions.insurers, assumptions.funding * 1000,
    ].join(',')));
    const href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = `synora-${scenario.toLowerCase()}-2027-2029.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <div className={styles.studio} lang="es">
      <aside className={styles.sidebar}>
        <Link href="/studio" className={styles.brand} aria-label="Synora Studio, inicio"><span className={styles.brandMark} aria-hidden="true">◈</span><span>synora<span> studio</span></span></Link>
        <nav aria-label="Secciones del simulador">
          <a href="#simulador"><span aria-hidden="true">◫</span> Simulador</a>
          <a href="#ask-data"><span aria-hidden="true">◇</span> Ask your data</a>
          <a href="#ai-suggestions"><span aria-hidden="true">✦</span> AI Suggestions</a>
          <a href="#resultados"><span aria-hidden="true">▤</span> Resultados anuales</a>
          <Link href="/claims"><span aria-hidden="true">▧</span> Claims workspace</Link>
          <a href="#metodo" onClick={() => { method.current.open = true; }}><span aria-hidden="true">◎</span> Metodología</a>
        </nav>
        <Link href="/#financials" className={styles.back}>↗ Dashboard original</Link>
      </aside>

      <main className={styles.main} id="simulador">
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}><span>Synora</span><span aria-hidden="true">/</span><strong>Modelo financiero</strong></div>
          <div className={styles.actions}>
            <a href="#ask-data" className={styles.askLink}>Ask your data</a>
            <button type="button" onClick={copyLink}>↗ Compartir</button>
            <button type="button" onClick={downloadCsv}>↓ Descargar CSV</button>
          </div>
        </header>
        <div className={styles.shareNotice} hidden={!share}>
          <div><span role="status">{share}</span><button type="button" aria-label="Cerrar enlace" onClick={() => { setShare(''); setShareLink(''); }}>×</button></div>
          {shareLink && <input aria-label="Enlace al escenario" readOnly value={shareLink} onFocus={(event) => event.target.select()} />}
        </div>

        <section className={styles.hero} aria-labelledby="studio-title">
          <div>
            <p className={styles.eyebrow}><span /> SIMULADOR FINANCIERO</p>
            <h1 id="studio-title">Explora el futuro<br />de <em>Synora.</em></h1>
            <p className={styles.heroIntro}>Ajusta ventas y capital. Descubre cómo cambian los ingresos recurrentes y la caja mes a mes.</p>
          </div>
          <div className={styles.heroYear}>2027 <span>—</span> 2029<span className={styles.heroUnit}>Proyecciones · USD</span></div>
        </section>

        <WorkflowConnection />

        <div className={styles.scenarioBar}>
          <div className={styles.scenarioPicker} role="group" aria-label="Escenario de partida">
            {Object.entries(scenarios).map(([value, label]) => <button key={value} type="button" aria-pressed={scenario === value} onClick={() => applyScenario(value)}>{label}</button>)}
          </div>
          <p className={styles.scenarioNotice}><span />{custom ? 'Supuestos personalizados' : 'Supuestos del escenario'}</p>
        </div>

        <section className={styles.kpis} aria-label="Indicadores proyectados">
          <article className={`${styles.kpi} ${styles.primaryKpi}`}>
            <h2>ARR · cierre de 2029</h2>
            <strong>{money(lastYear.arr)}</strong>
            <p>{baseChange === 0 ? 'Igual al escenario base' : `${deltaMoney(baseChange)} frente a base`}</p>
            <ExplainArr key={scenarioKey} scenario={scenario} assumptions={assumptions} language="es" />
          </article>
          <article className={styles.kpi}>
            <h2>Ingresos · 2029</h2>
            <strong>{money(lastYear.rev)}</strong>
            <p>Incluye implementación</p>
          </article>
          <article className={styles.kpi}>
            <h2>Primer mes rentable</h2>
            <strong className={styles.dateKpi}>{firstProfit}</strong>
            <p>A partir de enero de 2028</p>
          </article>
          <article className={`${styles.kpi} ${minimumCash < 0 ? styles.riskKpi : ''}`}>
            <h2>Caja mínima</h2>
            <strong>{money(minimumCash)}</strong>
            <p>{labelMonth(lowMonth)}</p>
          </article>
        </section>

        <div className={styles.workspace}>
          <section className={styles.chartCard} aria-labelledby="chart-title">
            <div className={styles.cardHeader}>
              <div><h2 id="chart-title">Trayectoria mensual</h2><p>36 meses · dólares estadounidenses</p></div>
              <div className={styles.metricPicker} role="group" aria-label="Métrica del gráfico">
                <button type="button" aria-pressed={!cash} onClick={() => setMetric('arr')}>ARR</button>
                <button type="button" aria-pressed={cash} onClick={() => setMetric('cash')}>Caja</button>
              </div>
            </div>
            <div className={styles.chartFocus}>
              <div><span>{labelMonth(month)}</span><output style={{ color: accent }}>{fullMoney(projection[metric][month])}</output></div>
              {compare && <small>{monthChange ? `${deltaMoney(monthChange)} frente a base` : 'Igual a base'}</small>}
            </div>
            <ProjectionChart series={projection[metric]} comparison={hasComparison ? defaultProjection[metric] : null} selected={month} onSelect={setMonth} accent={accent}
              description={`${cash ? 'Caja mensual' : 'Ingreso recurrente anualizado'} para ${scenarios[scenario]}, de enero de 2027 a diciembre de 2029. Usa el control Mes del gráfico para explorar cada punto.`} />
            <div className={styles.timeline}>
              <label htmlFor="studio-month">Mes del gráfico</label>
              <input id="studio-month" type="range" min="0" max="35" value={month} aria-valuetext={labelMonth(month)} onChange={(event) => setMonth(Number(event.target.value))} />
            </div>
            <div className={styles.chartFooter}>
              <span><i style={{ background: accent }} />{scenarios[scenario]}{custom ? ' personalizado' : ''}</span>
              {hasComparison && <span><i className={styles.baseline} />Base original</span>}
              <label><input type="checkbox" checked={compare} onChange={(event) => setCompare(event.target.checked)} /> Comparar con base</label>
            </div>
          </section>

          <section className={styles.controlsCard} aria-labelledby="controls-title">
            <div className={styles.cardHeader}><div><h2 id="controls-title">Palancas del escenario</h2><p>Cambios al instante</p></div><button className={styles.reset} type="button" onClick={() => applyScenario(scenario)} disabled={!custom}>Restablecer</button></div>
            {Object.keys(definitions).map((key) => <Assumption key={key} name={key} value={assumptions[key]} onChange={setAssumption} />)}
            <div className={`${styles.signal} ${firstShortfall >= 0 ? styles.signalRisk : ''}`}><span aria-hidden="true" /><div><strong>{firstShortfall < 0 ? 'Caja positiva durante todo el periodo' : 'Déficit de caja proyectado'}</strong><p>{firstShortfall < 0 ? `El saldo mínimo es ${fullMoney(minimumCash)} en ${labelMonth(lowMonth)}.` : `El primer mes bajo cero es ${labelMonth(firstShortfall)}.`}</p></div></div>
          </section>
        </div>

        <AiSuggestions key={`${scenario}-${assumptions.brokers}-${assumptions.insurers}-${assumptions.funding}`} scenario={scenario} assumptions={assumptions} onApplyFunding={applyFunding} />

        <AskData scenario={scenario} assumptions={assumptions} month={month} monthLabel={labelMonth(month)} scenarioLabel={scenarios[scenario]} />

        <section className={styles.report} id="resultados" aria-labelledby="report-title">
          <div className={styles.cardHeader}><div><h2 id="report-title">Resultados anuales</h2><p>{scenarios[scenario]}{custom ? ' personalizado' : ''} · USD</p></div></div>
          <div className={styles.tableScroll}>
            <table>
              <thead><tr><th scope="col">Indicador</th>{projection.years.map(({ year }) => <th key={year} scope="col">{year}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">ARR a cierre</th>{projection.years.map((year) => <td key={year.year}>{fullMoney(year.arr)}</td>)}</tr>
                <tr><th scope="row">Ingresos totales</th>{projection.years.map((year) => <td key={year.year}>{fullMoney(year.rev)}</td>)}</tr>
                <tr><th scope="row">Resultado operativo</th>{projection.years.map((year) => <td key={year.year}>{fullMoney(year.ebitda)}</td>)}</tr>
                <tr><th scope="row">Caja a cierre</th>{projection.years.map((year, index) => <td key={year.year}>{fullMoney(projection.cash[index * 12 + 11])}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </section>

        <details ref={method} className={styles.method} id="metodo">
          <summary>Cómo se calcula</summary>
          <p>El simulador usa el modelo de Synora. El ARR anualiza el ingreso recurrente de cada mes. La caja parte del capital inicial y acumula el resultado mensual. Las palancas de captación modifican el número esperado de nuevos clientes respecto al escenario elegido.</p>
          <p>Son proyecciones con supuestos comerciales y de costos. El primer mes rentable corresponde al primer resultado mensual positivo desde enero de 2028, siguiendo la convención del dashboard original.</p>
        </details>
      </main>
    </div>
  );
}

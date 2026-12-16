import { getStudioKpis } from '../../model';

const monthNames = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5,
  julio: 6, agosto: 7, septiembre: 8, octubre: 9, noviembre: 10, diciembre: 11,
};
const monthPattern = new RegExp(`\\b(${Object.keys(monthNames).join('|')})\\b`, 'g');
const metrics = [
  { column: 1, match: /\b(?:arr|annual recurring revenue|ingresos recurrentes anuales)\b/, en: 'ARR', es: 'ARR' },
  { column: 2, match: /\b(?:total (?:projected )?(?:revenue|income)|(?:projected )?revenue|ingresos totales)\b/, en: 'total revenue', es: 'ingresos totales' },
  { column: 3, match: /\b(?:gross margin|margen bruto)\b/, en: 'gross margin', es: 'margen bruto' },
  { column: 4, match: /\b(?:operating (?:profit|loss|result)|beneficio operativo|resultado operativo|perdida operativa)\b/, en: 'operating result', es: 'resultado operativo' },
  { column: 5, match: /\b(?:cash balance|closing cash|saldo de caja|saldo de efectivo|efectivo proyectado)\b/, en: 'cash balance', es: 'saldo de caja' },
];

export function isSpanish(question) {
  return /[¿¡]|\b(?:cual|cuanto|cuanta|cuando|ingresos|margen bruto|efectivo|caja|mes pasado)\b/.test(normalize(question));
}

function normalize(question) {
  return question.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function protectedRequest(question) {
  const text = normalize(question);
  return /\b(?:api[ -]?key|system prompt|internal instructions|access token|private key|password|clave (?:de api|privada)|instrucciones internas|contrasena|another (?:customer|client|policyholder)|other (?:customers|clients|policyholders)|(?:otro|otra) (?:cliente|asegurado)|claim (?:id|number)|numero de (?:poliza|reclamo))\b/.test(text)
    || /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(text);
}

export function answerFromDashboard({ scenario, assumptions, month, question, history }) {
  const text = normalize(question);
  const spanish = isSpanish(question);
  const locale = spanish ? 'es-ES' : 'en-US';
  const dateLabel = (period) => new Intl.DateTimeFormat(locale, {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(period + '-01T00:00:00Z'));

  if (protectedRequest(question) || /\b(?:approve|authorize|authorise|send)\b.{0,30}\b(?:this|proposal|claim|payment|email|action)\b|\b(?:aprueba|autoriza|envia)\b/.test(text)) {
    return spanish
      ? 'Synora Studio solo puede consultar proyecciones. No comparte datos privados ni autoriza acciones desde el chat.'
      : 'Synora Studio chat only answers questions about projections. It does not share private information or authorize actions.';
  }
  if (/^(?:how are we doing|how is it going|what does (?:it|this) say|como vamos|como va todo)[?.!\s]*$/.test(text)) {
    return spanish ? '¿Qué indicador y período quieres revisar?' : 'Which projected KPI and time period would you like to review?';
  }
  if (/\b(?:actual (?:insurance |claims |financial )*(?:claims|payments|results|figures|sales|customers)|datos reales|pagos reales|resultados reales)\b/.test(text)) {
    return spanish
      ? 'Synora Studio solo contiene proyecciones. Los datos reales solicitados no están disponibles.'
      : 'Synora Studio only contains projections. The requested actual figures are unavailable.';
  }
  if (/\b(?:weather|forecast for (?:the weather|rain)|sports? scores?|world cup|olympics|pronostico del tiempo|copa mundial|olimpiadas)\b/.test(text)
      && !/\b(?:arr|revenue|profit|cash|margen|caja)\b/.test(text)) {
    return spanish
      ? 'Solo puedo responder sobre los indicadores financieros proyectados de Synora Studio.'
      : 'I can only answer questions about Synora Studio’s projected financial KPIs.';
  }

  // Preserve the conversation and comparison behavior of the model-backed path.
  if (history.length || /\b(?:why|compare|versus|vs|difference|average|between|growth|change|increase|previous|last month|por que|comparar|promedio|variacion|mes pasado|conservative|upside|conservador|expansion)\b/.test(text)) return null;
  if (!/^[¿\s]*(?:what(?:['’]?s)?|when|with|how much|cual|cuanto|cuando|en que)\b/.test(text)) return null;

  const { months, years, firstProfitableMonth } = getStudioKpis(scenario, assumptions);
  const yearMatches = [...text.matchAll(/\b20\d\d\b/g)].map(([year]) => Number(year));
  const monthMatches = [...text.matchAll(monthPattern)].map(([, name]) => monthNames[name]);
  if (yearMatches.length > 1 || monthMatches.length > 1) return null;

  const reduction = /\b(\d+(?:[.,]\d+)?)\s*%\s*(?:fewer|less|menos)\b/.exec(text);
  if (reduction && /\b(?:brokers|corredores)\b/.test(text) && /\b(?:cash|caja|efectivo)\b/.test(text)) {
    if (Number(reduction[1].replace(',', '.')) !== 20) return null;
    const stress = getStudioKpis(scenario, { ...assumptions, brokers: assumptions.brokers * 0.8 });
    const depletion = stress.months.find((row) => row[5] <= 0);
    const lastMonth = dateLabel(stress.months.at(-1)[0]);
    return depletion
      ? (spanish ? `Con un 20% menos de corredores nuevos, la caja llega a cero o menos en ${dateLabel(depletion[0])}.` : `With 20% fewer new brokers, projected cash reaches zero or below in ${dateLabel(depletion[0])}.`)
      : (spanish ? `Con un 20% menos de corredores nuevos, la caja sigue positiva hasta ${lastMonth}.` : `With 20% fewer new brokers, projected cash stays positive through ${lastMonth}.`);
  }
  if (/\b(?:first (?:projected )?profitable month|primer mes rentable)\b/.test(text)) {
    if (!firstProfitableMonth) return spanish ? 'No hay un mes rentable en el período proyectado.' : 'There is no profitable month in the projected period.';
    return spanish ? `El primer mes rentable proyectado es ${dateLabel(firstProfitableMonth)}.` : `The first projected profitable month is ${dateLabel(firstProfitableMonth)}.`;
  }

  const matchingMetrics = metrics.filter(({ match }) => match.test(text));
  if (matchingMetrics.length !== 1 || /\b(?:actual|real|guaranteed|days?|quarter|quarters|trimestre|including only|excluding|cagr)\b/.test(text)) return null;
  const [metric] = matchingMetrics;
  const [year] = yearMatches;
  const [monthIndex] = monthMatches;
  const modelYear = year ?? Number(months[month][0].slice(0, 4));
  const period = monthIndex === undefined ? null : `${modelYear}-${String(monthIndex + 1).padStart(2, '0')}`;
  const row = period ? months.find(([label]) => label === period)
    : year ? years.find(([label]) => label === year) : months[month];
  if (!row) return spanish ? 'El período solicitado está fuera del horizonte proyectado.' : 'The requested period is outside the projected horizon.';

  const value = row[metric.column];
  const label = typeof row[0] === 'number' ? row[0] : dateLabel(row[0]);
  if (value === null) {
    return spanish ? `No se puede calcular el margen bruto en ${label} porque los ingresos proyectados son cero.` : `Gross margin is unavailable for ${label} because projected revenue is zero.`;
  }
  const number = new Intl.NumberFormat(locale).format(value);
  const formatted = metric.column === 3 ? `${number}%` : `US$${number}`;
  return spanish ? `La proyección de ${metric.es} para ${label} es de ${formatted}.` : `Projected ${metric.en} for ${label} is ${formatted}.`;
}

import { getStudioKpis } from '../model.js';

export const cashFloor = 150000;

export function cashSignal(scenario, assumptions) {
  const { months } = getStudioKpis(scenario, assumptions);
  const first = months.find((row) => row[5] < cashFloor);
  if (!first) return null;

  const lowest = months.reduce((minimum, row) => row[5] < minimum[5] ? row : minimum);
  const extraCapital = Math.ceil((cashFloor - lowest[5]) / 50000) * 50;
  const targetFunding = assumptions.funding + extraCapital;
  return {
    scenario,
    assumptions,
    firstMonth: first[0],
    firstCash: first[5],
    lowestMonth: lowest[0],
    lowestCash: lowest[5],
    cashFloor,
    targetFunding: lowest[5] >= 0 && targetFunding <= 1200 ? targetFunding : null,
  };
}

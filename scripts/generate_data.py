"""Generate synthetic Synora data: CSVs for Tableau, seed.sql for Supabase, JSON fallback for the app.

All numbers are invented for demonstration. Replace with real pilot data when available.
Run:  python3 scripts/generate_data.py
"""
import csv
import json
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(2026)
ROOT = Path(__file__).resolve().parent.parent

BROKERAGES = [
    (1, "Andes Seguros (pilot)", "Ecuador", "mid", date(2026, 1, 15)),
    (2, "Pacifico Corretaje", "Ecuador", "small", date(2026, 3, 2)),
    (3, "Sul Corretora", "Brazil", "large", date(2026, 4, 20)),
    (4, "Mata Atlantica Seguros", "Brazil", "mid", date(2026, 5, 11)),
    (5, "Altiplano Brokers", "Peru", "small", date(2026, 6, 8)),
    (6, "Caribe Protege", "Colombia", "mid", date(2026, 7, 1)),
]

LINES = {  # line: (weight, mean claim USD, human hours, ai hours)
    "health": (0.40, 1800, 72, 9),
    "auto": (0.30, 3200, 96, 14),
    "property": (0.18, 7500, 140, 30),
    "life": (0.12, 25000, 200, 60),
}
# Handling cost is labor effort, not elapsed turnaround time (USD per claim, human baseline)
HUMAN_COST = {"health": 28, "auto": 42, "property": 85, "life": 140}
AI_COST_RATIO = 0.15  # assumption: AI agent handling costs ~15% of human handling

start, end = date(2025, 11, 1), date(2026, 10, 25)
span = (end - start).days


def ai_share(d):
    """AI handles more claims as the pilot matures (5% -> ~70%)."""
    progress = (d - start).days / span
    return min(0.75, 0.05 + 0.70 * progress ** 1.2)


claims = []
for cid in range(1, 2401):
    d = start + timedelta(days=random.randint(0, span))
    eligible = [b for b in BROKERAGES if b[4] <= d]
    if not eligible:
        continue
    b = random.choice(eligible)
    line = random.choices(list(LINES), weights=[v[0] for v in LINES.values()])[0]
    _, mean_amt, h_hours, a_hours = LINES[line]
    handled = "ai_agent" if random.random() < ai_share(d) else "human"
    base = a_hours if handled == "ai_agent" else h_hours
    hours = max(0.5, random.lognormvariate(0, 0.35) * base)
    cost = random.lognormvariate(0, 0.25) * HUMAN_COST[line] * (AI_COST_RATIO if handled == "ai_agent" else 1)
    amount = max(50, random.lognormvariate(0, 0.6) * mean_amt)
    # AI is assumed to catch more valid appeals; human denial rate slightly higher
    p_deny = 0.20 if handled == "human" else 0.15
    r = random.random()
    if r < p_deny:
        status = "appealed_won" if random.random() < (0.30 if handled == "ai_agent" else 0.18) else (
            "appealed_lost" if random.random() < 0.5 else "denied")
    else:
        status = "approved"
    claims.append((cid, b[0], line, d, round(amount, 2), handled, round(hours, 2), status, round(cost, 2)))

claims.sort(key=lambda c: c[3])
claims = [(i + 1,) + c[1:] for i, c in enumerate(claims)]

# CSVs (Tableau: Connect > Text file)
(ROOT / "data").mkdir(exist_ok=True)
with open(ROOT / "data" / "brokerages.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "name", "country", "size_tier", "onboarded_at"])
    w.writerows(BROKERAGES)
with open(ROOT / "data" / "claims.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["id", "brokerage_id", "line", "submitted_at", "amount_claimed", "handled_by",
                "processing_hours", "status", "cost_to_process"])
    w.writerows(claims)

# seed.sql for Supabase
q = lambda s: "'" + str(s).replace("'", "''") + "'"
lines = ["-- Synthetic seed data for Synora. Run after schema.sql.", "begin;"]
for b in BROKERAGES:
    lines.append(f"insert into brokerages values ({b[0]}, {q(b[1])}, {q(b[2])}, {q(b[3])}, {q(b[4])});")
for i in range(0, len(claims), 200):
    chunk = claims[i:i + 200]
    vals = ",\n".join(
        f"({c[0]}, {c[1]}, {q(c[2])}, {q(c[3])}, {c[4]}, {q(c[5])}, {c[6]}, {q(c[7])}, {c[8]})" for c in chunk)
    lines.append("insert into claims values\n" + vals + ";")
lines.append("commit;")
(ROOT / "supabase" / "seed.sql").write_text("\n".join(lines) + "\n")

# Fallback JSON so the dashboard works before Supabase is connected
fallback = {
    "brokerages": [dict(zip(["id", "name", "country", "size_tier", "onboarded_at"],
                            [b[0], b[1], b[2], b[3], b[4].isoformat()])) for b in BROKERAGES],
    "claims": [dict(zip(["id", "brokerage_id", "line", "submitted_at", "amount_claimed", "handled_by",
                         "processing_hours", "status", "cost_to_process"],
                        [c[0], c[1], c[2], c[3].isoformat(), c[4], c[5], c[6], c[7], c[8]])) for c in claims],
}
(ROOT / "lib").mkdir(exist_ok=True)
(ROOT / "lib" / "fallback.json").write_text(json.dumps(fallback, separators=(",", ":")))

print(f"{len(claims)} claims, {len(BROKERAGES)} brokerages written")

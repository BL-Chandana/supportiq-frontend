import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import './AIquality.css';

/* =====================================================================
   Types & Reference Data
   ===================================================================== */
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Channel = 'Email' | 'Portal' | 'Widget' | 'API';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type DraftOutcome = 'accepted' | 'edited' | 'rejected' | 'nogrounded';
type OverrideSortKey = 'num' | 'ai' | 'fin' | 'by' | 'at';

interface Agent {
  id: number;
  name: string;
  team: string;
  lead?: boolean;
}

interface Category {
  k: string;
  n: string;
  team: string;
  subj: string[];
}

interface AiTicketRecord {
  id: number;
  num: string;
  subject: string;
  aiCat: Category;
  cat: Category;
  override: boolean;
  age: number;
}

interface AiLogEntry {
  day: number;
  agent: number;
  outcome: DraftOutcome;
  tokens: number;
  ms: number;
  pii: boolean;
  inj: boolean;
  fail: boolean;
}

interface TriageOverrideRow {
  id: number;
  num: string;
  subject: string;
  ai: string;
  fin: string;
  by: string;
  at: number;
}

const DEFAULT_TOKEN_BUDGET = 2_000_000;
const DAYS: number[] = Array.from({ length: 14 }, (_, i) => 13 - i);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CHANNELS: Channel[] = ['Email', 'Portal', 'Widget', 'API'];
const PRIORITIES: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const POL: Record<Priority, { frt: number; res: number }> = {
  P1: { frt: 60, res: 480 },
  P2: { frt: 240, res: 1440 },
  P3: { frt: 480, res: 4320 },
  P4: { frt: 1440, res: 7200 },
};

const AGENTS: Agent[] = [
  { id: 1, name: 'Priya Nair', team: 'Customer care', lead: true },
  { id: 2, name: 'Arjun Das', team: 'Customer care' },
  { id: 3, name: 'Ananya Iyer', team: 'Billing', lead: true },
  { id: 4, name: 'Vikram Shetty', team: 'Billing' },
  { id: 5, name: 'Karthik Rao', team: 'Logistics', lead: true },
  { id: 6, name: 'Meera Joshi', team: 'Logistics' },
  { id: 7, name: 'Rahul Menon', team: 'Tech support', lead: true },
  { id: 8, name: 'Sneha Kulkarni', team: 'Tech support' },
];
const ME = AGENTS[0];

const leadOf = (team: string): Agent =>
  AGENTS.find((a) => a.team === team && a.lead) ?? AGENTS[0];

const CATS: Category[] = [
  {
    k: 'billing',
    n: 'Billing & payments',
    team: 'Billing',
    subj: [
      'Charged twice for order #{o}',
      'Refund not received after 7 days',
      'GST number wrong on invoice for #{o}',
      'UPI payment failed but money deducted',
    ],
  },
  {
    k: 'orders',
    n: 'Orders & delivery',
    team: 'Logistics',
    subj: [
      'Order #{o} stuck in transit',
      'Package marked delivered but not received',
      'Change delivery address for #{o}',
      'Delivery delayed again for #{o}',
    ],
  },
  {
    k: 'returns',
    n: 'Returns & refunds',
    team: 'Customer care',
    subj: [
      'Return pickup not scheduled for #{o}',
      'Item arrived damaged',
      'Exchange for a different size',
      'Is order #{o} still within the return window?',
    ],
  },
  {
    k: 'account',
    n: 'Account & login',
    team: 'Tech support',
    subj: [
      'Cannot log in after password reset',
      'OTP not arriving on my phone',
      'Please delete my account',
      'Two accounts with the same email',
    ],
  },
  {
    k: 'technical',
    n: 'Website & app issues',
    team: 'Tech support',
    subj: [
      'App crashes on the payment page',
      'Coupon code not applying at checkout',
      'Checkout very slow this week',
      'Error 502 on order history page',
    ],
  },
  {
    k: 'product',
    n: 'Product questions',
    team: 'Customer care',
    subj: [
      'Is this charger compatible with my laptop?',
      'Warranty terms for wireless earbuds',
      'When will size M be back in stock?',
      'Difference between Pro and Lite plans',
    ],
  },
];

/* =====================================================================
   Utilities & Deterministic Sample Data (matches prototype seed)
   ===================================================================== */
const round2 = (v: number | null): number | null =>
  v == null ? null : Math.round(v * 100) / 100;

const validNums = (arr: (number | null | undefined)[]): number[] =>
  arr.filter((x): x is number => x != null && !Number.isNaN(x));

const calcMedian = (arr: (number | null | undefined)[]): number | null => {
  const sorted = validNums(arr).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const calcPctile = (arr: (number | null | undefined)[], p: number): number | null => {
  const sorted = validNums(arr).sort((a, b) => a - b);
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
};

const fmtNum = (v: number | null, decimals = 2): string =>
  v == null || Number.isNaN(v) ? '—' : Number(v).toFixed(decimals);

const pctTxt = (n: number, d: number): string =>
  d ? `${Math.round((n / d) * 100)}%` : '—';

const ago = (minutes: number): string => {
  const m = Math.round(minutes);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

function generateAiSampleData(): { tickets: AiTicketRecord[]; aiLog: AiLogEntry[] } {
  let seed = 20261117;
  const rnd = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
  const wpick = <T,>(arr: T[], w: number[]): T => {
    const sum = w.reduce((x, y) => x + y, 0);
    let x = rnd() * sum;
    for (let i = 0; i < arr.length; i++) {
      x -= w[i];
      if (x <= 0) return arr[i];
    }
    return arr[arr.length - 1];
  };
  const r2 = (v: number) => Math.round(v * 100) / 100;

  // Preserve PRNG stream parity for fictional customers
  for (let i = 1; i < 70; i++) {
    rnd();
    rnd();
    wpick(['Free', 'Plus', 'Business'], [0.5, 0.35, 0.15]);
    rnd();
  }

  const rawTickets: AiTicketRecord[] = [];
  for (let i = 0; i < 150; i++) {
    const c = wpick(CATS, [0.22, 0.24, 0.16, 0.14, 0.14, 0.1]);
    const j = Math.floor(rnd() * 4);
    const orderNum = String(4100000 + Math.floor(rnd() * 899999));
    if (i >= 4) rnd();
    const r = rnd();
    const status: TicketStatus =
      i === 0
        ? 'Resolved'
        : i === 1
        ? 'Pending'
        : r < 0.11
        ? 'New'
        : r < 0.4
        ? 'Open'
        : r < 0.52
        ? 'Pending'
        : r < 0.85
        ? 'Resolved'
        : 'Closed';
    const pri = wpick(PRIORITIES, [0.08, 0.24, 0.48, 0.2]);
    const pol = POL[pri];
    const age =
      status === 'New'
        ? Math.round(4 + rnd() ** 2 * pol.frt * 1.25)
        : status === 'Open'
        ? Math.round(40 + rnd() ** 1.5 * pol.res * 1.15)
        : status === 'Pending'
        ? Math.round(90 + rnd() * pol.res)
        : Math.round(500 + rnd() * 19400);

    if (pri === 'P1') wpick(['Positive', 'Neutral', 'Negative', 'Angry'], [0.02, 0.18, 0.4, 0.4]);
    else wpick(['Positive', 'Neutral', 'Negative', 'Angry'], [0.12, 0.5, 0.28, 0.1]);

    const conf = r2(0.52 + rnd() * 0.46);
    const aiCat = rnd() < 0.88 ? c : pick(CATS);
    const auto = conf >= 0.75;
    wpick(CHANNELS, [0.45, 0.3, 0.15, 0.1]);
    const finalCat = status === 'New' ? aiCat : c;
    const override = status !== 'New' && aiCat !== c;
    const team = status === 'New' ? (auto ? aiCat.team : null) : c.team;

    if (team && status !== 'New' && !(status === 'Open' && rnd() < 0.12)) {
      const members = AGENTS.filter((a) => a.team === team);
      if (!(team === 'Customer care' && rnd() < 0.55)) {
        pick(members);
      } else {
        void ME;
      }
    }
    if (status !== 'New') {
      rnd(); // frMin
    }
    if (status === 'Open') {
      rnd(); // internal note probability
    }
    if (status === 'Resolved' || status === 'Closed') {
      if (rnd() < 0.07) {
        /* missed */
      }
      if (rnd() < 0.55) {
        wpick([1, 2, 3, 4, 5], [0.04, 0.06, 0.12, 0.33, 0.45]);
      }
    }

    rawTickets.push({
      id: i,
      num: '',
      subject: c.subj[j].replace('{o}', orderNum),
      aiCat,
      cat: finalCat,
      override,
      age,
    });
  }

  rawTickets.sort((a, b) => b.age - a.age);
  rawTickets.forEach((t, i) => {
    t.id = i;
    t.num = `SIQ-${10300 + i}`;
  });

  const aiLog: AiLogEntry[] = [];
  for (let d = 13; d >= 0; d--) {
    const n = 11 + Math.floor(rnd() * 8) + Math.floor((13 - d) / 2);
    for (let k = 0; k < n; k++) {
      const agent = pick(AGENTS).id;
      const outcome = wpick<DraftOutcome>(
        ['accepted', 'edited', 'rejected', 'nogrounded'],
        [0.4 + (13 - d) * 0.01, 0.26, 0.22 - (13 - d) * 0.008, 0.07]
      );
      const tokens = 900 + Math.floor(rnd() * 1700);
      const ms = 1100 + Math.floor(rnd() ** 1.6 * 5200);
      const pii = rnd() < 0.38;
      const inj = rnd() < 0.015;
      const fail = rnd() < 0.02;
      aiLog.push({ day: d, agent, outcome, tokens, ms, pii, inj, fail });
    }
  }

  return { tickets: rawTickets, aiLog };
}

/* =====================================================================
   Charts (Pure React + SVG)
   ===================================================================== */
interface StackedSeries {
  label: string;
  color: string;
  data: number[];
}

const StackedOutcomesChart: React.FC<{ labels: string[]; series: StackedSeries[] }> = ({
  labels,
  series,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 215;
  const pad = { top: 12, right: 12, bottom: 26, left: 32 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const totals = labels.map((_, i) => series.reduce((s, sr) => s + (sr.data[i] || 0), 0));
  const rawMax = Math.max(5, ...totals);
  const maxVal = Math.ceil(rawMax / 5) * 5;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));
  const slotW = plotW / Math.max(1, labels.length);
  const barW = Math.min(26, slotW * 0.68);

  return (
    <div className="siq-aq-chart-box">
      <div className="siq-aq-svg-wrap" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          role="img"
          aria-label="Draft outcomes by day stacked bar chart"
        >
          {ticks.map((t) => {
            const y = pad.top + plotH - (t / maxVal) * plotH;
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  x2={w - pad.right}
                  y1={y}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth="1"
                />
                <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-2)">
                  {t}
                </text>
              </g>
            );
          })}

          {labels.map((lbl, i) => {
            const x = pad.left + i * slotW + (slotW - barW) / 2;
            let acc = 0;
            const showLabel = labels.length <= 7 || i % 2 === 0;
            return (
              <g key={lbl} onMouseEnter={() => setHoverIdx(i)}>
                <rect
                  x={pad.left + i * slotW}
                  y={pad.top}
                  width={slotW}
                  height={plotH}
                  fill={hoverIdx === i ? 'var(--primary-soft)' : 'transparent'}
                  opacity={hoverIdx === i ? 0.35 : 0}
                />
                {series.map((s) => {
                  const v = s.data[i] || 0;
                  const segH = (v / maxVal) * plotH;
                  const y = pad.top + plotH - ((acc + v) / maxVal) * plotH;
                  acc += v;
                  return segH > 0 ? (
                    <rect key={s.label} x={x} y={y} width={barW} height={segH} fill={s.color} rx={1} />
                  ) : null;
                })}
                {showLabel && (
                  <text
                    x={pad.left + i * slotW + slotW / 2}
                    y={h - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--ink-2)"
                  >
                    {lbl}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoverIdx != null && (
          <div
            className="siq-aq-chart-tooltip"
            style={{
              left: `${Math.min(64, Math.max(8, ((hoverIdx + 0.5) / labels.length) * 100))}%`,
              top: 6,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 3 }}>{labels[hoverIdx]}</div>
            {series.map((s) => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="siq-aq-legend-swatch" style={{ background: s.color }} />
                <span>{s.label}:</span>
                <b style={{ marginLeft: 'auto', paddingLeft: 8 }}>{s.data[hoverIdx]}</b>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="siq-aq-legend">
        {series.map((s) => (
          <span key={s.label} className="siq-aq-legend-item">
            <span className="siq-aq-legend-swatch" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
};

interface LatencySeries {
  label: string;
  color: string;
  data: (number | null)[];
}

const LatencyLineChart: React.FC<{ labels: string[]; series: LatencySeries[] }> = ({
  labels,
  series,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 215;
  const pad = { top: 12, right: 14, bottom: 26, left: 38 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const allVals = series.flatMap((s) => validNums(s.data));
  const rawMax = Math.max(1, ...allVals);
  const maxVal = Math.ceil(rawMax);
  const tickCount = 4;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) =>
    Math.round((maxVal * (i / tickCount)) * 10) / 10
  );

  const getX = (i: number) => pad.left + (i / Math.max(1, labels.length - 1)) * plotW;
  const getY = (v: number) => pad.top + plotH - (v / maxVal) * plotH;

  return (
    <div className="siq-aq-chart-box">
      <div className="siq-aq-svg-wrap" onMouseLeave={() => setHoverIdx(null)}>
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          role="img"
          aria-label="Draft latency by day line chart"
        >
          {ticks.map((t) => {
            const y = getY(t);
            return (
              <g key={t}>
                <line
                  x1={pad.left}
                  x2={w - pad.right}
                  y1={y}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth="1"
                />
                <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-2)">
                  {t}s
                </text>
              </g>
            );
          })}

          {hoverIdx != null && (
            <line
              x1={getX(hoverIdx)}
              x2={getX(hoverIdx)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="var(--line-2)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          )}

          {series.map((s) => {
            const pts = s.data
              .map((v, i) => (v == null ? null : { i, v, x: getX(i), y: getY(v) }))
              .filter((p): p is { i: number; v: number; x: number; y: number } => p != null);
            const pointsAttr = pts.map((p) => `${p.x},${p.y}`).join(' ');
            return (
              <g key={s.label}>
                {pointsAttr && (
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={pointsAttr}
                  />
                )}
                {pts.map((p) => (
                  <circle
                    key={`${s.label}-${p.i}`}
                    cx={p.x}
                    cy={p.y}
                    r={hoverIdx === p.i ? 4.8 : 3}
                    fill={s.color}
                    stroke="var(--surface)"
                    strokeWidth="1.5"
                  />
                ))}
              </g>
            );
          })}

          {labels.map((lbl, idx) => (
            <g key={lbl} onMouseEnter={() => setHoverIdx(idx)}>
              <rect
                x={getX(idx) - plotW / Math.max(1, labels.length) / 2}
                y={pad.top}
                width={plotW / Math.max(1, labels.length)}
                height={plotH}
                fill="transparent"
              />
              {idx % 2 === 0 && (
                <text x={getX(idx)} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
                  {lbl}
                </text>
              )}
            </g>
          ))}
        </svg>

        {hoverIdx != null && (
          <div
            className="siq-aq-chart-tooltip"
            style={{
              left: `${Math.min(64, Math.max(8, (hoverIdx / Math.max(1, labels.length - 1)) * 100))}%`,
              top: 6,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 3 }}>{labels[hoverIdx]}</div>
            {series.map((s) => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="siq-aq-legend-dot" style={{ background: s.color }} />
                <span>{s.label}:</span>
                <b style={{ marginLeft: 'auto', paddingLeft: 8 }}>
                  {s.data[hoverIdx] == null ? '—' : `${s.data[hoverIdx]}s`}
                </b>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="siq-aq-legend">
        {series.map((s) => (
          <span key={s.label} className="siq-aq-legend-item">
            <span className="siq-aq-legend-dot" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
};

/* =====================================================================
   AI Quality Page Component
   ===================================================================== */
const AIquality: React.FC = () => {
  const navigate = useNavigate();
  const [{ tickets, aiLog }] = useState(() => generateAiSampleData());

  const [sortKey, setSortKey] = useState<OverrideSortKey>('at');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);

  const dayLabels = useMemo(() => {
    const nowMs = Date.now();
    return DAYS.map((d) => {
      const dt = new Date(nowMs - d * 86_400_000);
      return `${dt.getDate()} ${MON[dt.getMonth()]}`;
    });
  }, []);

  const metrics = useMemo(() => {
    const n = aiLog.length;
    const countOutcome = (o: DraftOutcome) => aiLog.filter((x) => x.outcome === o).length;
    const accepted = countOutcome('accepted');
    const edited = countOutcome('edited');
    const rejected = countOutcome('rejected');
    const nogrounded = countOutcome('nogrounded');

    const accurateCount = tickets.filter((t) => t.aiCat.k === t.cat.k).length;
    const overridesCount = tickets.length - accurateCount;
    const p95LatencySec = fmtNum(
      calcPctile(
        aiLog.map((x) => x.ms),
        0.95
      ) != null
        ? (calcPctile(
            aiLog.map((x) => x.ms),
            0.95
          ) as number) / 1000
        : null,
      1
    );

    const totalTokens =
      aiLog.reduce((s, x) => s + x.tokens, 0) +
      tickets.filter((t) => t.age < 20160).length * 420;
    const budgetPct = Math.min(100, Math.max(0, (totalTokens / DEFAULT_TOKEN_BUDGET) * 100));

    const piiMasked = aiLog.filter((x) => x.pii).length;
    const injectionsBlocked = aiLog.filter((x) => x.inj).length;
    const providerFailures = aiLog.filter((x) => x.fail).length;

    const outcomesSeries: StackedSeries[] = [
      {
        label: 'Used as-is',
        color: 'var(--ok)',
        data: DAYS.map((d) => aiLog.filter((x) => x.day === d && x.outcome === 'accepted').length),
      },
      {
        label: 'Used after edits',
        color: 'var(--primary)',
        data: DAYS.map((d) => aiLog.filter((x) => x.day === d && x.outcome === 'edited').length),
      },
      {
        label: 'Rejected',
        color: 'var(--bad)',
        data: DAYS.map((d) => aiLog.filter((x) => x.day === d && x.outcome === 'rejected').length),
      },
      {
        label: 'No grounded answer',
        color: 'var(--nm)',
        data: DAYS.map((d) => aiLog.filter((x) => x.day === d && x.outcome === 'nogrounded').length),
      },
    ];

    const latencySeries: LatencySeries[] = [
      {
        label: 'Median',
        color: 'var(--primary)',
        data: DAYS.map((d) => {
          const m = calcMedian(aiLog.filter((x) => x.day === d).map((x) => x.ms));
          return round2(m != null ? m / 1000 : null);
        }),
      },
      {
        label: '95th percentile',
        color: 'var(--c2)',
        data: DAYS.map((d) => {
          const p = calcPctile(
            aiLog.filter((x) => x.day === d).map((x) => x.ms),
            0.95
          );
          return round2(p != null ? p / 1000 : null);
        }),
      },
    ];

    const overrides: TriageOverrideRow[] = tickets
      .filter((t) => t.override)
      .map((t) => ({
        id: t.id,
        num: t.num,
        subject: t.subject,
        ai: t.aiCat.n,
        fin: t.cat.n,
        by: leadOf(t.cat.team).name,
        at: t.age - 2,
      }));

    return {
      n,
      accepted,
      edited,
      rejected,
      nogrounded,
      accurateCount,
      overridesCount,
      p95LatencySec,
      totalTokens,
      budgetPct,
      piiMasked,
      injectionsBlocked,
      providerFailures,
      outcomesSeries,
      latencySeries,
      overrides,
    };
  }, [tickets, aiLog]);

  const sortedOverrides = useMemo(() => {
    const dir = sortAsc ? 1 : -1;
    return [...metrics.overrides].sort((a, b) => {
      if (sortKey === 'at') {
        return (a.at - b.at) * dir;
      }
      return a[sortKey].localeCompare(b[sortKey]) * dir;
    });
  }, [metrics.overrides, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedOverrides.length / rowsPerPage));
  const safePage = Math.min(page, totalPages - 1);
  const pagedOverrides = useMemo(() => {
    const start = safePage * rowsPerPage;
    return sortedOverrides.slice(start, start + rowsPerPage);
  }, [sortedOverrides, safePage, rowsPerPage]);

  const handleSort = (key: OverrideSortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'at');
    }
    setPage(0);
  };

  const openOverrideTicket = (ticketId: number) => {
    navigate('/inbox', { state: { ticketId, ts: Date.now() } });
  };

  const budgetUsageHigh = metrics.totalTokens / DEFAULT_TOKEN_BUDGET > 0.8;
  const startEntry = sortedOverrides.length ? safePage * rowsPerPage + 1 : 0;
  const endEntry = Math.min(sortedOverrides.length, (safePage + 1) * rowsPerPage);

  return (
    <section aria-label="AI quality">
      {/* Page Header */}
      <div className="siq-ph">
        <div>
          <h2>AI quality</h2>
          <p className="siq-sub">
            Triage accuracy, draft usefulness, guardrails and cost · last 14 days
          </p>
        </div>
      </div>

      {/* 5 KPI Summary Cards */}
      <div className="siq-aq-kpis">
        <div className="siq-aq-kpi">
          <div className="siq-aq-kpi-label">Triage accuracy</div>
          <div className="siq-aq-kpi-val is-ok">
            {pctTxt(metrics.accurateCount, tickets.length)}
          </div>
          <div className="siq-aq-kpi-sub">{metrics.overridesCount} category overrides</div>
        </div>

        <div className="siq-aq-kpi">
          <div className="siq-aq-kpi-label">Drafts used</div>
          <div className="siq-aq-kpi-val">
            {pctTxt(metrics.accepted + metrics.edited, metrics.n)}
          </div>
          <div className="siq-aq-kpi-sub">
            {metrics.accepted} as-is, {metrics.edited} edited
          </div>
        </div>

        <div className="siq-aq-kpi">
          <div className="siq-aq-kpi-label">Rejected</div>
          <div className="siq-aq-kpi-val">{pctTxt(metrics.rejected, metrics.n)}</div>
          <div className="siq-aq-kpi-sub">{metrics.rejected} drafts</div>
        </div>

        <div className="siq-aq-kpi">
          <div className="siq-aq-kpi-label">No grounded answer</div>
          <div className="siq-aq-kpi-val is-wn">
            {pctTxt(metrics.nogrounded, metrics.n)}
          </div>
          <div className="siq-aq-kpi-sub">AI declined to write</div>
        </div>

        <div className="siq-aq-kpi">
          <div className="siq-aq-kpi-label">p95 draft latency</div>
          <div className="siq-aq-kpi-val">{metrics.p95LatencySec}s</div>
          <div className="siq-aq-kpi-sub">target under 20s</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="siq-aq-grid">
        <div className="siq-card">
          <div className="siq-card-h">
            <h3>Draft outcomes by day</h3>
          </div>
          <StackedOutcomesChart labels={dayLabels} series={metrics.outcomesSeries} />
        </div>

        <div className="siq-card">
          <div className="siq-card-h">
            <h3>Draft latency by day</h3>
          </div>
          <LatencyLineChart labels={dayLabels} series={metrics.latencySeries} />
          <p className="siq-card-f">Median and 95th percentile, seconds.</p>
        </div>
      </div>

      {/* Token Budget & Guardrails Grid */}
      <div className="siq-aq-grid">
        <div className="siq-card">
          <div className="siq-card-h">
            <h3>Token budget · this month</h3>
          </div>
          <div className="siq-aq-body">
            <div className="siq-aq-big-row">
              <span className="siq-aq-big">{(metrics.totalTokens / 1e6).toFixed(2)}M</span>
              <span className="siq-aq-big-sub">
                of {(DEFAULT_TOKEN_BUDGET / 1e6).toFixed(1)}M tokens
              </span>
            </div>
            <div
              className="siq-aq-meter"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(metrics.budgetPct)}
              aria-label="Monthly token budget usage"
            >
              <span
                style={{
                  width: `${metrics.budgetPct.toFixed(1)}%`,
                  background: budgetUsageHigh ? 'var(--warn)' : 'var(--primary)',
                }}
              />
            </div>
            <p className="siq-aq-meter-caption">
              Est. cost about ${((metrics.totalTokens / 1e6) * 0.6).toFixed(2)} at a sample rate of
              $0.60 per million tokens. AI pauses for this tenant at 100%.
            </p>
          </div>
        </div>

        <div className="siq-card">
          <div className="siq-card-h">
            <h3>Guardrails</h3>
          </div>
          <dl className="siq-aq-kv">
            <div className="siq-aq-kv-row">
              <dt>Requests with personal data masked</dt>
              <dd>{metrics.piiMasked}</dd>
            </div>
            <div className="siq-aq-kv-row">
              <dt>Prompt-injection attempts blocked</dt>
              <dd>{metrics.injectionsBlocked}</dd>
            </div>
            <div className="siq-aq-kv-row">
              <dt>Provider failures, fell back safely</dt>
              <dd>{metrics.providerFailures}</dd>
            </div>
            <div className="siq-aq-kv-row">
              <dt>Drafts sent without agent approval</dt>
              <dd>0</dd>
            </div>
          </dl>
          <p className="siq-card-f">
            Customer text is masked before it leaves SupportIQ and restored only in the agent view.
          </p>
        </div>
      </div>

      {/* Recent Triage Overrides Table */}
      <div className="siq-card">
        <div className="siq-card-h">
          <h3>Recent triage overrides</h3>
        </div>
        <TableContainer className="siq-table-wrap">
          <Table size="small" aria-label="Recent triage overrides">
            <TableHead className="siq-table-head">
              <TableRow>
                <TableCell>
                  <TableSortLabel
                    active={sortKey === 'num'}
                    direction={sortKey === 'num' && !sortAsc ? 'desc' : 'asc'}
                    onClick={() => handleSort('num')}
                  >
                    Ticket
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortKey === 'ai'}
                    direction={sortKey === 'ai' && !sortAsc ? 'desc' : 'asc'}
                    onClick={() => handleSort('ai')}
                  >
                    AI said
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortKey === 'fin'}
                    direction={sortKey === 'fin' && !sortAsc ? 'desc' : 'asc'}
                    onClick={() => handleSort('fin')}
                  >
                    Agent set
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortKey === 'by'}
                    direction={sortKey === 'by' && !sortAsc ? 'desc' : 'asc'}
                    onClick={() => handleSort('by')}
                  >
                    By
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right">
                  <TableSortLabel
                    active={sortKey === 'at'}
                    direction={sortKey === 'at' && !sortAsc ? 'desc' : 'asc'}
                    onClick={() => handleSort('at')}
                  >
                    When
                  </TableSortLabel>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody className="siq-table-body">
              {pagedOverrides.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="siq-aq-empty">No triage overrides recorded in this period.</div>
                  </TableCell>
                </TableRow>
              ) : (
                pagedOverrides.map((row) => (
                  <TableRow
                    key={row.id}
                    className="siq-aq-row"
                    hover
                    tabIndex={0}
                    onClick={() => openOverrideTicket(row.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openOverrideTicket(row.id);
                      }
                    }}
                  >
                    <TableCell>
                      <div className="siq-aq-ticket-cell">
                        <span className="siq-mono" style={{ color: 'var(--ink-3)' }}>
                          {row.num}
                        </span>
                        <span className="siq-aq-subject">{row.subject}</span>
                      </div>
                    </TableCell>
                    <TableCell>{row.ai}</TableCell>
                    <TableCell>{row.fin}</TableCell>
                    <TableCell>{row.by}</TableCell>
                    <TableCell align="right" className="siq-num">
                      {ago(row.at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="siq-aq-pg">
            <span>
              {startEntry}–{endEntry} of {sortedOverrides.length}
            </span>
            <div className="siq-aq-pg-controls">
              <span>Rows</span>
              <Select
                size="small"
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(0);
                }}
                slotProps={{
                  input: { 'aria-label': 'Rows per page' },
                }}
                MenuProps={{
                  slotProps: {
                    paper: {
                      sx: {
                        bgcolor: 'var(--surface)',
                        color: 'var(--ink)',
                        border: '1px solid var(--line)',
                      },
                    },
                  },
                }}
                sx={{
                  fontSize: '12.5px',
                  height: 28,
                  color: 'var(--ink)',
                  bgcolor: 'var(--surface)',
                  '.MuiOutlinedInput-notchedOutline': { borderColor: 'var(--line)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--line-2)' },
                  '.MuiSelect-icon': { color: 'var(--ink-2)' },
                }}
              >
                <MenuItem value={10}>10</MenuItem>
                <MenuItem value={25}>25</MenuItem>
                <MenuItem value={50}>50</MenuItem>
              </Select>
              <Button
                size="small"
                variant="outlined"
                disabled={safePage <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                sx={{
                  minWidth: 0,
                  px: 1.25,
                  py: 0.25,
                  fontSize: '12px',
                  textTransform: 'none',
                  color: 'var(--ink)',
                  borderColor: 'var(--line)',
                }}
              >
                Prev
              </Button>
              <span>
                Page {safePage + 1} / {totalPages}
              </span>
              <Button
                size="small"
                variant="outlined"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                sx={{
                  minWidth: 0,
                  px: 1.25,
                  py: 0.25,
                  fontSize: '12px',
                  textTransform: 'none',
                  color: 'var(--ink)',
                  borderColor: 'var(--line)',
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </TableContainer>
        <p className="siq-card-f">Each override is added to the evaluation set that runs in CI.</p>
      </div>
    </section>
  );
};

export default AIquality;

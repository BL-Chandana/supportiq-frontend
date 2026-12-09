import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  ClickAwayListener,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  Drawer,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import './Dashboard.css';
import { useAuth } from '../../auth/AuthProvider';

/* =====================================================================
   Types & Reference Data
   ===================================================================== */
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Channel = 'Email' | 'Portal' | 'Widget' | 'API';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type SlaState = 'On track' | 'At risk' | 'Breached' | 'Paused' | 'Met' | 'Missed';
type NavId = 'dashboard' | 'inbox' | 'kb' | 'sla' | 'ai-quality' | 'admin';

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
  body: string[];
}

interface Customer {
  id: number;
  name: string;
  first: string;
  email: string;
  plan: string;
  since: number;
}

interface Ticket {
  id: number;
  num: string;
  subject: string;
  cust: Customer;
  ch: Channel;
  status: TicketStatus;
  pri: Priority;
  conf: number;
  aiCat: Category;
  cat: Category;
  team: string | null;
  assignee: number | null;
  frMin: number | null;
  age: number;
  upd: number;
  missed: boolean;
  csat: number | null;
}

interface AiLogEntry {
  day: number;
  agent: number;
  outcome: 'accepted' | 'edited' | 'rejected' | 'nogrounded';
}

interface PortalDay {
  day: number;
  asked: number;
  deflected: number;
}

interface NotificationItem {
  tid: number;
  txt: string;
  at: number;
  read: boolean;
}

interface LeaderboardRow {
  id: number;
  name: string;
  team: string;
  open: number;
  solved: number;
  fr: number | null;
  csat: number | null;
  ai: number | null;
}

type SortKey = 'name' | 'open' | 'solved' | 'fr' | 'csat' | 'ai';

const TENANT = 'ABC Retail';
const CHANNELS: Channel[] = ['Email', 'Portal', 'Widget', 'API'];
const PRIORITIES: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const PRI_NAME: Record<Priority, string> = {
  P1: 'Urgent',
  P2: 'High',
  P3: 'Normal',
  P4: 'Low',
};
const POL: Record<Priority, { frt: number; res: number }> = {
  P1: { frt: 60, res: 480 },
  P2: { frt: 240, res: 1440 },
  P3: { frt: 480, res: 4320 },
  P4: { frt: 1440, res: 7200 },
};
const OPEN_STATUSES: TicketStatus[] = ['New', 'Open', 'Pending'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
const ME = AGENTS[0]; // Priya Nair, Team lead

const CATS: Category[] = [
  {
    k: 'billing',
    n: 'Billing & payments',
    team: 'Billing',
    subj: ['Charged twice for order #{o}', 'Refund not received after 7 days', 'GST number wrong on invoice for #{o}', 'UPI payment failed but money deducted'],
    body: [
      'Hi, I was charged twice for order #{o}. Both debits show on my bank statement.',
      'I returned my order two weeks ago and the refund still has not reached my account.',
      'The invoice for order #{o} shows the wrong GST number.',
      'My UPI payment for order #{o} failed on your site but the money was deducted.',
    ],
  },
  {
    k: 'orders',
    n: 'Orders & delivery',
    team: 'Logistics',
    subj: ['Order #{o} stuck in transit', 'Package marked delivered but not received', 'Change delivery address for #{o}', 'Delivery delayed again for #{o}'],
    body: [
      'Tracking for order #{o} has shown "in transit" for four days without any update.',
      'The app says my package was delivered yesterday but I never received it.',
      'I need to change the delivery address for order #{o} to my office.',
      'Order #{o} was supposed to arrive on Monday and the date has moved twice now.',
    ],
  },
  {
    k: 'returns',
    n: 'Returns & refunds',
    team: 'Customer care',
    subj: ['Return pickup not scheduled for #{o}', 'Item arrived damaged', 'Exchange for a different size', 'Is order #{o} still within the return window?'],
    body: [
      'I requested a return for order #{o} three days ago but no pickup has been scheduled.',
      'The mixer grinder I received has a cracked jar.',
      'The shoes from order #{o} are too small. Can I exchange them for one size bigger?',
      'I received order #{o} eight days ago. Can I still return it?',
    ],
  },
  {
    k: 'account',
    n: 'Account & login',
    team: 'Tech support',
    subj: ['Cannot log in after password reset', 'OTP not arriving on my phone', 'Please delete my account', 'Two accounts with the same email'],
    body: [
      'I reset my password but the login still says incorrect password.',
      'I am not receiving the login OTP on my phone.',
      'Please delete my account and all my personal data.',
      'I seem to have two accounts with the same email.',
    ],
  },
  {
    k: 'technical',
    n: 'Website & app issues',
    team: 'Tech support',
    subj: ['App crashes on the payment page', 'Coupon code not applying at checkout', 'Checkout very slow this week', 'Error 502 on order history page'],
    body: [
      'The app closes every time I reach the payment page.',
      'The coupon code from your email does not apply at checkout.',
      'Checkout takes almost a minute to load this week.',
      'I get an error 502 whenever I open my order history page.',
    ],
  },
  {
    k: 'product',
    n: 'Product questions',
    team: 'Customer care',
    subj: ['Is this charger compatible with my laptop?', 'Warranty terms for wireless earbuds', 'When will size M be back in stock?', 'Difference between Pro and Lite plans'],
    body: [
      'Will the 65W USB-C charger work with my 2021 laptop?',
      'What does the warranty on the wireless earbuds cover?',
      'The linen shirt in size M has been out of stock for weeks.',
      'What exactly is the difference between the Pro and Lite membership plans?',
    ],
  },
];

/* =====================================================================
   Deterministic Sample Data Generator (matches prototype)
   ===================================================================== */
function formatDur(minutes: number): string {
  const m = Math.round(Math.abs(minutes));
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
}

function formatAgo(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

function getSla(t: Ticket): { state: SlaState; txt: string; rem: number | null } {
  if (t.status === 'Resolved' || t.status === 'Closed') {
    return { state: t.missed ? 'Missed' : 'Met', txt: t.missed ? 'Target missed' : 'Target met', rem: null };
  }
  if (t.status === 'Pending') {
    return { state: 'Paused', txt: 'Paused, waiting on customer', rem: null };
  }
  const p = POL[t.pri];
  const target = t.frMin == null ? p.frt : p.res;
  const rem = target - t.age;
  return {
    state: rem < 0 ? 'Breached' : rem < target * 0.25 ? 'At risk' : 'On track',
    txt: rem < 0 ? `${formatDur(rem)} overdue` : `${formatDur(rem)} left`,
    rem,
  };
}

function generateSampleData() {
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
  const round2 = (v: number) => Math.round(v * 100) / 100;

  const firstNames = [
    'Aditi', 'Karan', 'Neha', 'Vivek', 'Pooja', 'Imran', 'Sana', 'Rajesh', 'Lakshmi', 'Farhan',
    'Divya', 'Suresh', 'Anjali', 'Deepak', 'Kavya', 'Manish', 'Ritu', 'Abhishek', 'Nandini', 'Gaurav',
    'Shalini', 'Varun', 'Ishita', 'Tarun', 'Swati', 'Nikhil', 'Bhavna', 'Sameer', 'Prerna', 'Joseph',
  ];
  const lastNames = [
    'Kapoor', 'Reddy', 'Banerjee', 'Kulkarni', 'Fernandes', 'Khan', 'Chatterjee', 'Pillai',
    'Malhotra', 'Desai', 'Bhatt', 'Gill', 'Saxena', 'Thomas', 'Hegde', 'Mukherjee', 'Ahuja', 'Sharma',
  ];
  const customers: Customer[] = [
    { id: 0, name: 'Rohan Sharma', first: 'Rohan', email: 'rohan.sharma@mail.example', plan: 'Plus', since: 2022 },
  ];
  for (let i = 1; i < 70; i++) {
    const f = pick(firstNames);
    const l = pick(lastNames);
    customers.push({
      id: i,
      name: `${f} ${l}`,
      first: f,
      email: `${f}.${l}${i % 5 ? '' : i}`.toLowerCase() + '@mail.example',
      plan: wpick(['Free', 'Plus', 'Business'], [0.5, 0.35, 0.15]),
      since: 2018 + Math.floor(rnd() * 8),
    });
  }

  const tickets: Ticket[] = [];
  for (let i = 0; i < 150; i++) {
    const c = wpick(CATS, [0.22, 0.24, 0.16, 0.14, 0.14, 0.1]);
    const j = Math.floor(rnd() * 4);
    const orderNum = String(4100000 + Math.floor(rnd() * 899999));
    const cu = i < 4 ? customers[0] : customers[1 + Math.floor(rnd() * 69)];
    const r = rnd();
    const status: TicketStatus =
      i === 0 ? 'Resolved' : i === 1 ? 'Pending' : r < 0.11 ? 'New' : r < 0.4 ? 'Open' : r < 0.52 ? 'Pending' : r < 0.85 ? 'Resolved' : 'Closed';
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
    // Advance PRNG same as prototype for consistent distributions
    if (pri === 'P1') wpick(['Positive', 'Neutral', 'Negative', 'Angry'], [0.02, 0.18, 0.4, 0.4]);
    else wpick(['Positive', 'Neutral', 'Negative', 'Angry'], [0.12, 0.5, 0.28, 0.1]);

    const conf = round2(0.52 + rnd() * 0.46);
    const aiCat = rnd() < 0.88 ? c : pick(CATS);
    const auto = conf >= 0.75;
    const ch = wpick(CHANNELS, [0.45, 0.3, 0.15, 0.1]);
    const finalCat = status === 'New' ? aiCat : c;
    const team = status === 'New' ? (auto ? aiCat.team : null) : c.team;
    let assignee: number | null = null;
    if (team && status !== 'New' && !(status === 'Open' && rnd() < 0.12)) {
      const members = AGENTS.filter((a) => a.team === team);
      assignee = team === 'Customer care' && rnd() < 0.55 ? ME.id : pick(members).id;
    }
    const frMin = status === 'New' ? null : Math.max(3, Math.round(Math.min(age * 0.7, pol.frt * (0.12 + rnd() * 1.0))));
    const msgTimes: number[] = [age];
    if (frMin != null) msgTimes.push(age - frMin);
    if (status === 'Pending' && frMin != null) msgTimes.push(Math.round((age - frMin) / 2));
    if (status === 'Open' && frMin != null && rnd() < 0.5) msgTimes.push(Math.round((age - frMin) * 0.6));
    if ((status === 'Resolved' || status === 'Closed') && frMin != null) msgTimes.push(Math.max(1, Math.round((age - frMin) * 0.3)));

    tickets.push({
      id: i,
      num: '',
      subject: c.subj[j].replace('{o}', orderNum),
      cust: cu,
      ch,
      status,
      pri,
      conf,
      aiCat,
      cat: finalCat,
      team,
      assignee,
      frMin,
      age,
      upd: Math.min(...msgTimes),
      missed: (status === 'Resolved' || status === 'Closed') && rnd() < 0.07,
      csat: (status === 'Resolved' || status === 'Closed') && rnd() < 0.55 ? wpick([1, 2, 3, 4, 5], [0.04, 0.06, 0.12, 0.33, 0.45]) : null,
    });
  }

  tickets.sort((a, b) => b.age - a.age);
  tickets.forEach((t, i) => {
    t.id = i;
    t.num = `SIQ-${10300 + i}`;
  });

  const aiLog: AiLogEntry[] = [];
  for (let d = 13; d >= 0; d--) {
    const n = 11 + Math.floor(rnd() * 8) + Math.floor((13 - d) / 2);
    for (let k = 0; k < n; k++) {
      const outcome = wpick<'accepted' | 'edited' | 'rejected' | 'nogrounded'>(
        ['accepted', 'edited', 'rejected', 'nogrounded'],
        [0.4 + (13 - d) * 0.01, 0.26, 0.22 - (13 - d) * 0.008, 0.07]
      );
      // Advance PRNG for tokens, ms, pii, inj, fail
      rnd(); rnd(); rnd(); rnd(); rnd();
      aiLog.push({ day: d, agent: pick(AGENTS).id, outcome });
    }
  }

  const portal: PortalDay[] = [];
  for (let d = 13; d >= 0; d--) {
    const asked = 26 + Math.floor(rnd() * 18);
    portal.push({ day: d, asked, deflected: Math.round(asked * (0.18 + rnd() * 0.12)) });
  }

  const notifs: NotificationItem[] = tickets
    .filter((t) => OPEN_STATUSES.includes(t.status) && (t.pri === 'P1' || getSla(t).state === 'Breached'))
    .slice(-5)
    .reverse()
    .map((t) => ({
      tid: t.id,
      txt: `${t.num} ${getSla(t).state === 'Breached' ? 'breached its SLA' : 'is urgent'}: ${t.subject}`,
      at: t.upd,
      read: false,
    }));

  return { tickets, aiLog, portal, notifs };
}

/* =====================================================================
   Chart Helpers (Pure React + SVG, zero external chart libraries)
   ===================================================================== */
const calcMean = (arr: (number | null)[]): number | null => {
  const valid = arr.filter((x): x is number => x != null && !Number.isNaN(x));
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
};

const calcMedian = (arr: (number | null)[]): number | null => {
  const valid = arr.filter((x): x is number => x != null && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!valid.length) return null;
  const mid = valid.length >> 1;
  return valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
};

const pctOf = (n: number, d: number): number => (d ? Math.round((n / d) * 100) : 0);
const pctTxt = (n: number, d: number): string => (d ? `${pctOf(n, d)}%` : '—');
const fmtNum = (v: number | null, d = 2): string => (v == null || Number.isNaN(v) ? '—' : v.toFixed(d));

function dayLabel(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 864e5);
  return `${d.getDate()} ${MON[d.getMonth()]}`;
}

interface StackedChartSeries {
  label: string;
  color: string;
  data: number[];
}

const StackedBarChart: React.FC<{
  labels: string[];
  series: StackedChartSeries[];
  short?: boolean;
  onBarClick?: (label: string) => void;
}> = ({ labels, series, short, onBarClick }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = short ? 150 : 190;
  const pad = { top: 10, right: 12, bottom: 26, left: 32 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + (s.data[i] || 0), 0));
  const rawMax = Math.max(1, ...totals);
  const maxVal = Math.ceil(rawMax / 4) * 4 || 4;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));
  const slotW = plotW / labels.length;
  const barW = Math.min(34, Math.max(10, slotW * 0.62));

  return (
    <div className={`siq-chart-box ${short ? 'is-short' : ''}`}>
      <div className="siq-svg-wrap" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="none" role="img" aria-label="Stacked bar chart">
          {ticks.map((t) => {
            const y = pad.top + plotH - (t / maxVal) * plotH;
            return (
              <g key={t}>
                <line x1={pad.left} x2={w - pad.right} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
                <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-2)">
                  {t}
                </text>
              </g>
            );
          })}
          {labels.map((lbl, i) => {
            const x = pad.left + i * slotW + (slotW - barW) / 2;
            let acc = 0;
            const showLabel = labels.length <= 6 || i % 2 === 0;
            return (
              <g
                key={lbl}
                style={{ cursor: onBarClick ? 'pointer' : 'default' }}
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => onBarClick?.(lbl)}
              >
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
                  return segH > 0 ? <rect key={s.label} x={x} y={y} width={barW} height={segH} fill={s.color} rx={1} /> : null;
                })}
                {showLabel && (
                  <text x={pad.left + i * slotW + slotW / 2} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
                    {lbl}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {hoverIdx != null && (
          <div
            className="siq-chart-tooltip"
            style={{
              left: `${Math.min(72, Math.max(8, ((hoverIdx + 0.5) / labels.length) * 100))}%`,
              top: 6,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 2 }}>{labels[hoverIdx]}</div>
            {series.map((s) => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="siq-legend-dot" style={{ background: s.color }} />
                <span>{s.label}:</span>
                <b style={{ marginLeft: 'auto' }}>{s.data[hoverIdx]}</b>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="siq-legend">
        {series.map((s) => (
          <span key={s.label} className="siq-legend-item">
            <span className="siq-legend-dot" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
};

const SlaLineChart: React.FC<{ labels: string[]; values: (number | null)[] }> = ({ labels, values }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 215;
  const pad = { top: 12, right: 14, bottom: 26, left: 38 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const pts = values
    .map((v, i) => ({
      i,
      v,
      x: pad.left + (i / Math.max(1, labels.length - 1)) * plotW,
      y: v == null ? null : pad.top + plotH - (v / 100) * plotH,
    }));

  const polylinePts = pts.filter((p): p is { i: number; v: number; x: number; y: number } => p.y != null).map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="siq-chart-box">
      <div className="siq-svg-wrap" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="none" role="img" aria-label="SLA compliance line chart">
          {[0, 25, 50, 75, 100].map((t) => {
            const y = pad.top + plotH - (t / 100) * plotH;
            return (
              <g key={t}>
                <line x1={pad.left} x2={w - pad.right} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
                <text x={pad.left - 6} y={y + 4} textAnchor="end" fontSize="10" fill="var(--ink-2)">
                  {t}%
                </text>
              </g>
            );
          })}
          {polylinePts && (
            <polyline fill="none" stroke="var(--ok)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={polylinePts} />
          )}
          {pts.map((p, idx) => (
            <g key={labels[idx]} onMouseEnter={() => setHoverIdx(idx)}>
              <rect
                x={p.x - plotW / labels.length / 2}
                y={pad.top}
                width={plotW / labels.length}
                height={plotH}
                fill="transparent"
              />
              {p.y != null && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoverIdx === idx ? 5 : 3.2}
                  fill="var(--ok)"
                  stroke="var(--surface)"
                  strokeWidth="1.5"
                />
              )}
              {idx % 2 === 0 && (
                <text x={p.x} y={h - 8} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
                  {labels[idx]}
                </text>
              )}
            </g>
          ))}
        </svg>
        {hoverIdx != null && (
          <div
            className="siq-chart-tooltip"
            style={{
              left: `${Math.min(72, Math.max(8, (hoverIdx / Math.max(1, labels.length - 1)) * 100))}%`,
              top: 6,
            }}
          >
            <div style={{ fontWeight: 700 }}>{labels[hoverIdx]}</div>
            <div>SLA met: <b>{values[hoverIdx] == null ? 'No closed tickets' : `${values[hoverIdx]}%`}</b></div>
          </div>
        )}
      </div>
    </div>
  );
};

const HorizontalBarChart: React.FC<{ items: { label: string; value: number }[] }> = ({ items }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 195;
  const pad = { top: 6, right: 20, bottom: 22, left: 138 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const maxVal = Math.max(1, ...items.map((x) => x.value));
  const niceMax = Math.ceil(maxVal / 5) * 5 || 5;
  const rowH = plotH / items.length;
  const barH = Math.min(18, rowH * 0.65);

  return (
    <div className="siq-chart-box is-short">
      <div className="siq-svg-wrap" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="none" role="img" aria-label="Top categories bar chart">
          {[0, 0.25, 0.5, 0.75, 1].map((r) => {
            const v = Math.round(niceMax * r);
            const x = pad.left + r * plotW;
            return (
              <g key={r}>
                <line x1={x} x2={x} y1={pad.top} y2={pad.top + plotH} stroke="var(--line)" strokeWidth="1" />
                <text x={x} y={h - 6} textAnchor="middle" fontSize="10" fill="var(--ink-2)">
                  {v}
                </text>
              </g>
            );
          })}
          {items.map((item, idx) => {
            const y = pad.top + idx * rowH + (rowH - barH) / 2;
            const bw = (item.value / niceMax) * plotW;
            return (
              <g key={item.label} onMouseEnter={() => setHoverIdx(idx)}>
                <text x={pad.left - 8} y={y + barH / 2 + 3.5} textAnchor="end" fontSize="11" fill="var(--ink-2)">
                  {item.label}
                </text>
                <rect
                  x={pad.left}
                  y={y}
                  width={bw}
                  height={barH}
                  rx={3}
                  fill={hoverIdx === idx ? 'var(--primary-strong)' : 'var(--primary)'}
                />
              </g>
            );
          })}
        </svg>
        {hoverIdx != null && (
          <div className="siq-chart-tooltip" style={{ right: 12, top: 8 }}>
            <b>{items[hoverIdx].label}</b>: {items[hoverIdx].value} tickets
          </div>
        )}
      </div>
    </div>
  );
};

/* =====================================================================
   Dashboard Page Component
   ===================================================================== */
const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { tickets, aiLog, portal, notifs: initialNotifs } = useMemo(() => generateSampleData(), []);
  const [notifs, setNotifs] = useState<NotificationItem[]>(initialNotifs);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavId>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [riskModalOpen, setRiskModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('solved');
  const [sortAsc, setSortAsc] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => 13 - i), []);
  const dayLabels = useMemo(() => days.map((d) => dayLabel(d)), [days]);

  const metrics = useMemo(() => {
    const open = tickets.filter((t) => OPEN_STATUSES.includes(t.status));
    const today = tickets.filter((t) => t.age < 1440);
    const done = tickets.filter((t) => !OPEN_STATUSES.includes(t.status));
    const met = done.filter((t) => !t.missed).length;
    const atRiskTickets = open.filter((t) => ['At risk', 'Breached'].includes(getSla(t).state));
    const csat = calcMean(tickets.map((t) => t.csat));
    const draftsUsed = aiLog.filter((x) => x.outcome === 'accepted' || x.outcome === 'edited').length;
    const asked = portal.reduce((s, x) => s + x.asked, 0);
    const deflected = portal.reduce((s, x) => s + x.deflected, 0);
    const myOpenCount = open.filter((t) => t.assignee === ME.id).length;
    const breachedCount = open.filter((t) => getSla(t).state === 'Breached').length;

    return {
      open,
      todayCount: today.length,
      doneCount: done.length,
      metCount: met,
      atRiskTickets,
      medianFr: calcMedian(tickets.map((t) => t.frMin)),
      csat,
      draftsTotal: aiLog.length,
      draftsUsed,
      asked,
      deflected,
      myOpenCount,
      breachedCount,
    };
  }, [tickets, aiLog, portal]);

  const channelChartSeries = useMemo<StackedChartSeries[]>(() => {
    const colors = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
    return CHANNELS.map((ch, idx) => ({
      label: ch,
      color: colors[idx],
      data: days.map((d) => tickets.filter((t) => Math.floor(t.age / 1440) === d && t.ch === ch).length),
    }));
  }, [days, tickets]);

  const slaDailyValues = useMemo<(number | null)[]>(() => {
    return days.map((d) => {
      const list = tickets.filter((t) => Math.floor(t.age / 1440) === d && !OPEN_STATUSES.includes(t.status));
      return list.length ? pctOf(list.filter((t) => !t.missed).length, list.length) : null;
    });
  }, [days, tickets]);

  const backlogSeries = useMemo<StackedChartSeries[]>(() => {
    const states: { state: SlaState; color: string }[] = [
      { state: 'On track', color: 'var(--ok)' },
      { state: 'At risk', color: 'var(--warn)' },
      { state: 'Breached', color: 'var(--bad)' },
      { state: 'Paused', color: 'var(--nm)' },
    ];
    return states.map(({ state, color }) => ({
      label: state,
      color,
      data: PRIORITIES.map((p) => metrics.open.filter((t) => t.pri === p && getSla(t).state === state).length),
    }));
  }, [metrics.open]);

  const categoryItems = useMemo(() => {
    return CATS.map((c) => ({
      label: c.n,
      value: tickets.filter((t) => t.cat.k === c.k).length,
    })).sort((a, b) => b.value - a.value);
  }, [tickets]);

  const leaderboard = useMemo<LeaderboardRow[]>(() => {
    const rows = AGENTS.map((a) => {
      const mine = tickets.filter((t) => t.assignee === a.id);
      const lg = aiLog.filter((x) => x.agent === a.id);
      const rawCsat = calcMean(mine.map((t) => t.csat));
      return {
        id: a.id,
        name: a.name,
        team: a.team,
        open: mine.filter((t) => OPEN_STATUSES.includes(t.status)).length,
        solved: mine.filter((t) => !OPEN_STATUSES.includes(t.status)).length,
        fr: calcMedian(mine.map((t) => t.frMin)),
        csat: rawCsat == null ? null : Math.round(rawCsat * 100) / 100,
        ai: lg.length ? pctOf(lg.filter((x) => x.outcome === 'accepted' || x.outcome === 'edited').length, lg.length) : null,
      };
    });

    const dir = sortAsc ? 1 : -1;
    return rows.sort((a, b) => {
      const x = a[sortBy];
      const y = b[sortBy];
      if (x === y) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (x < y ? -1 : 1) * dir;
    });
  }, [tickets, aiLog, sortBy, sortAsc]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return tickets
      .filter((t) => `${t.num} ${t.subject} ${t.cust.name}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [searchQuery, tickets]);

  const unreadNotifs = notifs.filter((n) => !n.read).length;

  const navItems: { id: NavId; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" /> },
    { id: 'inbox', label: 'Inbox', icon: <InboxOutlinedIcon fontSize="small" />, count: metrics.myOpenCount },
    { id: 'kb', label: 'Knowledge base', icon: <MenuBookOutlinedIcon fontSize="small" /> },
    { id: 'sla', label: 'SLA monitor', icon: <AccessTimeOutlinedIcon fontSize="small" />, count: metrics.breachedCount },
    { id: 'ai-quality', label: 'AI quality', icon: <AutoAwesomeOutlinedIcon fontSize="small" /> },
    { id: 'admin', label: 'Settings', icon: <SettingsOutlinedIcon fontSize="small" /> },
  ];

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(key === 'name');
    }
  };

  const handleNavClick = (id: NavId, label: string) => {
    setActiveNav(id);
    setMobileNavOpen(false);
    if (id === 'inbox') {
      navigate('/inbox');
      return;
    }
    if (id === 'kb') {
      navigate('/kb');
      return;
    }
    if (id !== 'dashboard') {
      setToastMsg(`${label} view is separate — showing Dashboard overview.`);
    }
  };

  const handleNotifClick = (index: number) => {
    const item = notifs[index];
    setNotifs((prev) => prev.map((n, i) => (i === index ? { ...n, read: true } : n)));
    setNotifAnchor(null);
    const found = tickets.find((t) => t.id === item.tid);
    if (found) setSelectedTicket(found);
  };

  const renderRail = () => (
    <>
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`siq-rail-item ${activeNav === item.id ? 'is-active' : ''}`}
          aria-current={activeNav === item.id ? 'page' : undefined}
          onClick={() => handleNavClick(item.id, item.label)}
        >
          <span className="siq-rail-icon">{item.icon}</span>
          <span>{item.label}</span>
          {item.count ? <span className="siq-rail-cnt">{item.count}</span> : null}
        </button>
      ))}
      <p className="siq-rail-foot">
        SupportIQ Team Lead Workspace · Sample data connected for dashboard preview.
      </p>
    </>
  );

    const {logout} = useAuth();


  return (
    <Box className="siq-app">
      {/* Sticky Header (No View-as dropdown — Team lead only) */}
      <header className="siq-top">
        <IconButton
          className="siq-icon-btn siq-menu-btn"
          aria-label="Open navigation"
          onClick={() => setMobileNavOpen(true)}
        >
          <MenuIcon fontSize="small" />
        </IconButton>

        <div className="siq-brand">
          <div className="siq-logo" aria-hidden="true">
            <ForumOutlinedIcon sx={{ fontSize: 18 }} />
          </div>
          <div>
            <h1 className="siq-brand-title">SupportIQ</h1>
            <small className="siq-brand-sub">{TENANT} · support workspace</small>
          </div>
        </div>

        <div className="siq-top-right">
          <ClickAwayListener onClickAway={() => setSearchOpen(false)}>
            <div className="siq-search-wrap">
              <TextField
                size="small"
                fullWidth
                type="search"
                value={searchQuery}
                placeholder="Find a ticket or customer"
                aria-label="Find a ticket by number, subject or customer"
                onFocus={() => searchQuery.trim().length >= 2 && setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(e.target.value.trim().length >= 2);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchOpen(false);
                  if (e.key === 'Enter' && searchResults.length > 0) {
                    setSelectedTicket(searchResults[0]);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ fontSize: 18, color: 'var(--ink-3)' }} />
                      </InputAdornment>
                    ),
                    sx: {
                      height: 36,
                      fontSize: 14,
                      borderRadius: '6px',
                      backgroundColor: 'var(--surface)',
                      color: 'var(--ink)',
                    },
                  },
                }}
              />
              {searchOpen && (
                <div className="siq-search-dropdown">
                  {searchResults.length ? (
                    searchResults.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="siq-search-item"
                        onClick={() => {
                          setSelectedTicket(t);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                      >
                        <span>
                          {t.subject}
                          <br />
                          <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>{t.cust.name}</span>
                        </span>
                        <span className="siq-mono" style={{ color: 'var(--ink-2)' }}>{t.num}</span>
                      </button>
                    ))
                  ) : (
                    <Typography sx={{ m: '8px 10px', fontSize: 13, color: 'var(--ink-2)' }}>
                      No tickets match.
                    </Typography>
                  )}
                </div>
              )}
            </div>
          </ClickAwayListener>

          <Badge
            badgeContent={unreadNotifs || null}
            color="error"
            overlap="rectangular"
            sx={{ '& .MuiBadge-badge': { fontSize: 10.5, fontWeight: 700, minWidth: 16, height: 16 } }}
          >
            <IconButton
              className="siq-icon-btn"
              aria-label="Notifications"
              onClick={(e) => setNotifAnchor(e.currentTarget)}
            >
              <NotificationsNoneIcon fontSize="small" />
            </IconButton>
          </Badge>

          <Menu
            anchorEl={notifAnchor}
            open={Boolean(notifAnchor)}
            onClose={() => setNotifAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{ paper: { sx: { width: 330, maxHeight: 340, mt: 0.5 } } }}
          >
            {notifs.length ? (
              notifs.map((n, idx) => (
                <MenuItem
                  key={n.tid}
                  onClick={() => handleNotifClick(idx)}
                  sx={{ whiteSpace: 'normal', alignItems: 'flex-start', flexDirection: 'column', py: 1 }}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: n.read ? 500 : 700 }}>
                    {n.txt}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                    {formatAgo(n.at)}
                  </Typography>
                </MenuItem>
              ))
            ) : (
              <MenuItem disabled>No notifications.</MenuItem>
            )}
          </Menu>

          <div className="siq-role-badge" aria-label="Signed in role">
            <span className="siq-role-dot" aria-hidden="true" />
            <span>Team lead ({ME.name})</span>
          </div>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <Drawer
        anchor="left"
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        slotProps={{ paper: { sx: { width: 248, p: 1.5, background: 'var(--surface)', color: 'var(--ink)' } } }}
      >
        <nav aria-label="Main mobile navigation">{renderRail()}</nav>
      </Drawer>

      {/* App Shell */}
      <div className="siq-shell">
        <nav className="siq-rail siq-rail-desktop" aria-label="Main">
          {renderRail()}
        </nav>

        <main className="siq-main">
          <div className="siq-ph">
            <div>
              <h2>Support overview</h2>
              <p className="siq-sub">{TENANT} · last 14 days · all teams</p>
            </div>
          </div>

          {/* 7 KPI Cards */}
          <div className="siq-kpis">
            <div
              className={`siq-kpi is-click ${metrics.atRiskTickets.length ? 'is-wn' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => setRiskModalOpen(true)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setRiskModalOpen(true)}
            >
              <span className="siq-kpi-label">Open tickets</span>
              <b className="siq-kpi-value">{metrics.open.length}</b>
              <span className="siq-kpi-sub">{metrics.atRiskTickets.length} at risk or breached</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">New today</span>
              <b className="siq-kpi-value">{metrics.todayCount}</b>
              <span className="siq-kpi-sub">across all channels</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">Median first response</span>
              <b className="siq-kpi-value">{metrics.medianFr != null ? formatDur(metrics.medianFr) : '—'}</b>
              <span className="siq-kpi-sub">calendar time in this prototype</span>
            </div>

            <div className="siq-kpi is-ok">
              <span className="siq-kpi-label">SLA compliance</span>
              <b className="siq-kpi-value">{pctTxt(metrics.metCount, metrics.doneCount)}</b>
              <span className="siq-kpi-sub">
                {metrics.metCount} of {metrics.doneCount} closed tickets
              </span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">CSAT</span>
              <b className="siq-kpi-value">{fmtNum(metrics.csat, 2)}</b>
              <span className="siq-kpi-sub">out of 5</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">AI drafts used</span>
              <b className="siq-kpi-value">{pctTxt(metrics.draftsUsed, metrics.draftsTotal)}</b>
              <span className="siq-kpi-sub">{metrics.draftsTotal} drafts generated</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">Portal deflection</span>
              <b className="siq-kpi-value">{pctTxt(metrics.deflected, metrics.asked)}</b>
              <span className="siq-kpi-sub">
                {metrics.deflected} of {metrics.asked} questions
              </span>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="siq-grid">
            <section className="siq-card">
              <div className="siq-card-h">
                <h3>New tickets by day and channel</h3>
              </div>
              <StackedBarChart labels={dayLabels} series={channelChartSeries} />
            </section>

            <section className="siq-card">
              <div className="siq-card-h">
                <h3>SLA compliance by day</h3>
              </div>
              <SlaLineChart labels={dayLabels} values={slaDailyValues} />
              <p className="siq-card-f">Share of closed tickets that met their SLA, by the day they were created.</p>
            </section>
          </div>

          {/* Charts Row 2 */}
          <div className="siq-grid">
            <section className="siq-card">
              <div className="siq-card-h">
                <h3>Open backlog by priority</h3>
              </div>
              <StackedBarChart
                short
                labels={PRIORITIES.map((p) => `${p} ${PRI_NAME[p]}`)}
                series={backlogSeries}
                onBarClick={() => setRiskModalOpen(true)}
              />
              <p className="siq-card-f">Click a bar to open the at-risk queue.</p>
            </section>

            <section className="siq-card">
              <div className="siq-card-h">
                <h3>Top categories</h3>
              </div>
              <HorizontalBarChart items={categoryItems} />
              <p className="siq-card-f">Final category after any agent override.</p>
            </section>
          </div>

          {/* Agent Leaderboard Table */}
          <section className="siq-card">
            <div className="siq-card-h">
              <h3>Agent leaderboard</h3>
            </div>
            <TableContainer className="siq-table-wrap">
              <Table size="small" aria-label="Agent leaderboard">
                <TableHead className="siq-table-head">
                  <TableRow>
                    <TableCell>
                      <TableSortLabel active={sortBy === 'name'} direction={sortBy === 'name' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('name')}>
                        Agent
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'open'} direction={sortBy === 'open' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('open')}>
                        Open
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'solved'} direction={sortBy === 'solved' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('solved')}>
                        Solved (14d)
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'fr'} direction={sortBy === 'fr' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('fr')}>
                        Median first response
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'csat'} direction={sortBy === 'csat' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('csat')}>
                        CSAT
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'ai'} direction={sortBy === 'ai' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('ai')}>
                        AI drafts used
                      </TableSortLabel>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody className="siq-table-body">
                  {leaderboard.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell>
                        <strong>{row.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{row.team}</div>
                      </TableCell>
                      <TableCell className="siq-num">{row.open}</TableCell>
                      <TableCell className="siq-num">{row.solved}</TableCell>
                      <TableCell className="siq-num">{row.fr == null ? '—' : formatDur(row.fr)}</TableCell>
                      <TableCell className="siq-num">{fmtNum(row.csat, 1)}</TableCell>
                      <TableCell className="siq-num">{row.ai == null ? '—' : `${row.ai}%`}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </section>
        </main>
      </div>

      {/* Ticket Quick Preview Dialog (from Search or Notifications) */}
      <Dialog open={Boolean(selectedTicket)} onClose={() => setSelectedTicket(null)} maxWidth="sm" fullWidth>
        {selectedTicket && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <span className="siq-mono" style={{ color: 'var(--ink-2)', fontSize: 13, marginRight: 8 }}>
                {selectedTicket.num}
              </span>
              {selectedTicket.subject}
            </DialogTitle>
            <DialogContent dividers>
              <Box sx={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 1, fontSize: 13.5 }}>
                <span style={{ color: 'var(--ink-2)' }}>Customer</span>
                <b>{selectedTicket.cust.name} ({selectedTicket.cust.plan})</b>
                <span style={{ color: 'var(--ink-2)' }}>Channel</span>
                <span>{selectedTicket.ch}</span>
                <span style={{ color: 'var(--ink-2)' }}>Priority</span>
                <span>{selectedTicket.pri} {PRI_NAME[selectedTicket.pri]}</span>
                <span style={{ color: 'var(--ink-2)' }}>Status</span>
                <span>{selectedTicket.status}</span>
                <span style={{ color: 'var(--ink-2)' }}>Team</span>
                <span>{selectedTicket.team ?? 'Needs triage'}</span>
                <span style={{ color: 'var(--ink-2)' }}>SLA</span>
                <span>{getSla(selectedTicket).state} — {getSla(selectedTicket).txt}</span>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedTicket(null)} variant="contained" size="small">
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* At-Risk / Breached Tickets Dialog */}
      <Dialog open={riskModalOpen} onClose={() => setRiskModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>At-risk & breached tickets ({metrics.atRiskTickets.length})</DialogTitle>
        <DialogContent dividers>
          {metrics.atRiskTickets.length === 0 ? (
            <Typography color="text.secondary">No tickets currently at risk.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Ticket</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Team</TableCell>
                  <TableCell>SLA</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {metrics.atRiskTickets.slice(0, 12).map((t) => {
                  const slaInfo = getSla(t);
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <span className="siq-mono" style={{ marginRight: 6, color: 'var(--ink-2)' }}>{t.num}</span>
                        <strong>{t.subject}</strong>
                      </TableCell>
                      <TableCell>{t.pri} {PRI_NAME[t.pri]}</TableCell>
                      <TableCell>{t.team ?? 'Needs triage'}</TableCell>
                      <TableCell>
                        <span
                          className="siq-pill"
                          style={{
                            color: slaInfo.state === 'Breached' ? 'var(--bad)' : 'var(--warn)',
                            backgroundColor: slaInfo.state === 'Breached' ? 'rgba(198,40,40,0.12)' : 'rgba(196,106,6,0.12)',
                          }}
                        >
                          {slaInfo.state} · {slaInfo.txt}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRiskModalOpen(false)} variant="contained" size="small">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toastMsg)} autoHideDuration={3000} onClose={() => setToastMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setToastMsg(null)} variant="filled">
          {toastMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DashboardPage;
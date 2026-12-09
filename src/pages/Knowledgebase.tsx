import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  Button,
  ClickAwayListener,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Select,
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
import { useAuth } from '../auth/AuthProvider';
import './Knowledgebase.css';

/* =====================================================================
   Types & Reference Data
   ===================================================================== */
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Channel = 'Email' | 'Portal' | 'Widget' | 'API';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type SlaState = 'On track' | 'At risk' | 'Breached' | 'Paused' | 'Met' | 'Missed';
type NavId = 'dashboard' | 'inbox' | 'kb' | 'sla' | 'ai-quality' | 'admin';
type ArticleVisibility = 'Public' | 'Internal';
type ArticleStatus = 'Published' | 'Draft';
type KbSortKey = 'title' | 'vis' | 'status' | 'views' | 'cited' | 'helpful';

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
  cat: Category;
  team: string | null;
  assignee: number | null;
  frMin: number | null;
  age: number;
  upd: number;
  missed: boolean;
}

interface KbArticle {
  id: number;
  cat: string;
  title: string;
  vis: ArticleVisibility;
  status: ArticleStatus;
  views: number;
  cited: number;
  helpful: number | null;
  upd: number;
  kw: string;
  answer: string;
  body: string;
}

interface NotificationItem {
  tid: number;
  txt: string;
  at: number;
  read: boolean;
}

const TENANT = 'ABC Retail';
const CHANNELS: Channel[] = ['Email', 'Portal', 'Widget', 'API'];
const PRIORITIES: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const OPEN_STATUSES: TicketStatus[] = ['New', 'Open', 'Pending'];
const PRI_NAME: Record<Priority, string> = { P1: 'Urgent', P2: 'High', P3: 'Normal', P4: 'Low' };
const POL: Record<Priority, { frt: number; res: number }> = {
  P1: { frt: 60, res: 480 },
  P2: { frt: 240, res: 1440 },
  P3: { frt: 480, res: 4320 },
  P4: { frt: 1440, res: 7200 },
};
const AI_REL_THRESHOLD = 0.5;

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
const getCat = (k: string) => CATS.find((c) => c.k === k) ?? CATS[0];

const INITIAL_KB: KbArticle[] = [
  {
    id: 1,
    cat: 'billing',
    title: 'How refunds work and how long they take',
    vis: 'Public',
    status: 'Published',
    views: 2140,
    cited: 64,
    helpful: 88,
    upd: 9,
    kw: 'refund returned money account received credit reached',
    answer:
      'Refunds go back to the original payment method as soon as the returned item passes quality check. UPI and card refunds usually reach your account within 5–7 working days; bank transfers can take up to 10.',
    body:
      'Refunds are started automatically once the returned item reaches our warehouse and passes a quality check, usually within 2 days of pickup.\n\nUPI and card refunds usually reach your account within 5–7 working days. Net banking and bank-transfer refunds can take up to 10 working days. You can see the refund reference number under My Orders.\n\nIf the refund has not arrived after 10 working days, contact us with the refund reference and we will trace it with the bank.',
  },
  {
    id: 2,
    cat: 'billing',
    title: 'Duplicate or double charges',
    vis: 'Public',
    status: 'Published',
    views: 1320,
    cited: 51,
    helpful: 84,
    upd: 21,
    kw: 'charged twice double debit deducted duplicate payment upi failed money bank statement',
    answer:
      'If you see two debits for one order, the second is usually a payment authorisation that your bank reverses automatically within 3–5 working days. If it is still there after that, we raise a refund for the duplicate amount the same day.',
    body:
      'When a payment is retried or a UPI request times out, your bank may show two debits for one order. In most cases the second debit is only an authorisation and is reversed automatically within 3–5 working days.\n\nIf a payment failed on our site but money left your account, the same rule applies: the bank returns it automatically.\n\nIf the extra debit is still there after 5 working days, share the transaction reference and we will refund the duplicate amount the same day.',
  },
  {
    id: 3,
    cat: 'billing',
    title: 'Correcting GST details on an invoice',
    vis: 'Public',
    status: 'Published',
    views: 610,
    cited: 18,
    helpful: 91,
    upd: 40,
    kw: 'gst invoice gstin company tax claim corrected',
    answer:
      'You can request a corrected GST invoice within 30 days of delivery. Reply with your company name and GSTIN and we will reissue the invoice within 2 working days.',
    body:
      'GST invoices are generated from the details entered at checkout. If the GSTIN or company name is wrong, we can reissue the invoice within 30 days of delivery.\n\nSend the correct company name and GSTIN. The corrected invoice is emailed within 2 working days and also appears under My Orders.',
  },
  {
    id: 4,
    cat: 'orders',
    title: 'Tracking your order and delivery timelines',
    vis: 'Public',
    status: 'Published',
    views: 3890,
    cited: 77,
    helpful: 79,
    upd: 5,
    kw: 'stuck transit tracking delayed delay late courier shipped arrive update moved',
    answer:
      'Every shipped order has a tracking link in the confirmation email and under My Orders. Standard delivery takes 3–5 days in metro cities and 5–8 days elsewhere; if tracking has not moved for 48 hours, we open an investigation with the courier.',
    body:
      'Each shipped order has a tracking link in the shipping email and under My Orders.\n\nStandard delivery takes 3–5 days in metro cities and 5–8 days elsewhere. Festive periods can add 1–2 days.\n\nIf tracking has not moved for 48 hours, we open an investigation with the courier and update you within 24 hours.',
  },
  {
    id: 5,
    cat: 'orders',
    title: 'Package shows delivered but is missing',
    vis: 'Public',
    status: 'Published',
    views: 1450,
    cited: 39,
    helpful: 72,
    upd: 12,
    kw: 'delivered received missing lost never package nobody',
    answer:
      "First check with neighbours, building security and any safe-drop spot shown in the courier's delivery photo. If you still cannot find it within 24 hours, tell us and we will start a courier investigation (up to 5 working days) and then reship or refund.",
    body:
      'Sometimes a package is marked delivered a little before it actually arrives, or is left with a neighbour or security desk.\n\nCheck the delivery photo under My Orders and ask your building security. If you still cannot find it within 24 hours, contact us. We start a courier investigation that takes up to 5 working days, and then reship or refund the order.',
  },
  {
    id: 6,
    cat: 'orders',
    title: 'Changing the delivery address or slot',
    vis: 'Public',
    status: 'Published',
    views: 980,
    cited: 22,
    helpful: 86,
    upd: 30,
    kw: 'address change slot reschedule office redirect',
    answer:
      'You can change the address or delivery slot from My Orders until the order ships. After shipping, we can ask the courier to redirect within the same city, which may add a day.',
    body:
      'Before an order ships, open My Orders and choose Change address or Change slot.\n\nAfter it ships, we can ask the courier to redirect it within the same city. This may add one day to delivery. Redirects to a different city are not possible; you can refuse delivery and reorder instead.',
  },
  {
    id: 7,
    cat: 'returns',
    title: 'Returns and exchanges: eligibility and pickup',
    vis: 'Public',
    status: 'Published',
    views: 2760,
    cited: 58,
    helpful: 81,
    upd: 7,
    kw: 'return pickup exchange size window scheduled tag days',
    answer:
      'Most items can be returned or exchanged within 10 days of delivery if they are unused and in their original packaging. Pickup is scheduled within 2 working days of the request; if no slot appears, we book it manually.',
    body:
      'Most items can be returned or exchanged within 10 days of delivery, as long as they are unused, with tags and original packaging.\n\nRequest a return or exchange from My Orders. Pickup is scheduled within 2 working days. If no pickup slot appears, contact us and we will book it manually.\n\nExchanges for a different size are shipped once the pickup is done.',
  },
  {
    id: 8,
    cat: 'returns',
    title: 'Reporting a damaged or wrong item',
    vis: 'Public',
    status: 'Published',
    views: 1190,
    cited: 33,
    helpful: 87,
    upd: 15,
    kw: 'damaged broken cracked wrong item arrived defective dented replacement',
    answer:
      'Please share photos of the item and the outer box within 48 hours of delivery. Once we review them, we arrange a free replacement or a full refund, whichever you prefer.',
    body:
      'If an item arrives damaged or is not what you ordered, report it within 48 hours of delivery with photos of the item and the outer box.\n\nWe review photos within one working day and then arrange a free replacement or a full refund, whichever you prefer. You do not need to pay for the return pickup.',
  },
  {
    id: 9,
    cat: 'account',
    title: 'Login and OTP troubleshooting',
    vis: 'Public',
    status: 'Published',
    views: 2310,
    cited: 47,
    helpful: 76,
    upd: 3,
    kw: 'login log password reset otp sms locked sign incorrect phone receiving',
    answer:
      'If OTPs are not arriving, check that DND settings are not blocking the SMS, wait 60 seconds before requesting again, and try the email OTP option. After 5 failed attempts the account locks for 30 minutes for safety.',
    body:
      'If you cannot log in after a password reset, clear saved passwords in your browser and try again; the old password may be autofilled.\n\nIf OTPs are not arriving, check DND settings, wait 60 seconds before requesting a new code, and try the email OTP option.\n\nAfter 5 failed attempts the account locks for 30 minutes to protect it.',
  },
  {
    id: 10,
    cat: 'account',
    title: 'Deleting your account and merging accounts',
    vis: 'Public',
    status: 'Published',
    views: 540,
    cited: 12,
    helpful: 82,
    upd: 44,
    kw: 'delete account remove data privacy personal merge two accounts same email split',
    answer:
      'You can request account deletion from Settings, then Privacy. We confirm by email, close the account within 7 days and delete personal data, except records we must keep for tax and legal reasons. To merge two accounts, contact us from the email you want to keep.',
    body:
      'To delete your account, go to Settings, then Privacy, and choose Delete account. We confirm by email and close the account within 7 days. Personal data is deleted, except invoices and records we must keep for tax and legal reasons.\n\nIf you have two accounts with the same email, contact us from the address you want to keep and we will merge order history into it.',
  },
  {
    id: 11,
    cat: 'technical',
    title: 'Why a coupon code may not apply',
    vis: 'Public',
    status: 'Published',
    views: 1870,
    cited: 41,
    helpful: 69,
    upd: 11,
    kw: 'coupon code discount promo apply invalid offer',
    answer:
      'Coupons fail most often because the cart is below the minimum value, an item is excluded from the offer, or the code has expired or was already used. The checkout page shows the exact reason under the coupon field.',
    body:
      'A coupon may not apply because the cart is below the minimum order value, an item is excluded from the offer, the code has expired, or it was already used on this account.\n\nThe exact reason is shown under the coupon field at checkout. Codes from emails are case-sensitive.',
  },
  {
    id: 12,
    cat: 'technical',
    title: 'App crashes or slow checkout: quick fixes',
    vis: 'Public',
    status: 'Published',
    views: 1260,
    cited: 29,
    helpful: 64,
    upd: 2,
    kw: 'crash crashes closes slow error 502 app website page payment checkout load timed history',
    answer:
      'Update the app to the latest version, clear its cache and retry on a stable connection. If the payment page still crashes or a page shows an error, note your phone model, app version and the time so our tech team can reproduce it.',
    body:
      'Most crashes and slow pages are fixed by updating the app, clearing its cache, and retrying on a stable connection.\n\nIf the problem continues, tell us your phone model, app version and the time it happened. Our tech team uses this to reproduce and fix the issue.',
  },
  {
    id: 13,
    cat: 'billing',
    title: 'Escalating payment gateway incidents (internal)',
    vis: 'Internal',
    status: 'Draft',
    views: 0,
    cited: 0,
    helpful: null,
    upd: 1,
    kw: 'gateway incident outage payment failures escalate',
    answer: 'If more than 10 payment-failure tickets arrive within an hour, open a P1 incident and notify the payments on-call engineer.',
    body:
      'If more than 10 payment-failure tickets arrive within an hour, open a P1 incident in the incident channel and notify the payments on-call engineer. Pin a status note on the help centre.',
  },
];

/* =====================================================================
   Helpers: Formatting, SLA, Retrieval & Sample Data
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

const STOP = new Set(
  'a an the is are was were be to of for on in at my me i it this that and or but with from your you we our can do does did not no have has how what when why will would should please hi hello order still just also any its they them there yesterday today'.split(
    ' '
  )
);
const extractWords = (s: string) =>
  s
    .toLowerCase()
    .replace(/#?\d+/g, ' ')
    .split(/[^a-z]+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
const stemWord = (w: string) => w.replace(/(ing|ed|es|s)$/, '');

function retrieveKb(query: string, articles: KbArticle[]) {
  const qs = [...new Set(extractWords(query).map(stemWord))];
  if (!qs.length) return [];
  return articles
    .map((a) => {
      const tw = new Set(extractWords(a.title).map(stemWord));
      const bw = new Set(extractWords(`${a.body} ${a.answer} ${a.kw}`).map(stemWord));
      let m = 0;
      qs.forEach((w) => {
        if (tw.has(w)) m += 2;
        else if (bw.has(w)) m += 1;
      });
      const score = m ? Math.round((0.3 + 0.66 * (1 - Math.exp(-m / 3))) * 100) / 100 : 0;
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score);
}

function generateSampleTickets(): { tickets: Ticket[]; notifs: NotificationItem[] } {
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
      cat: finalCat,
      team,
      assignee,
      frMin,
      age,
      upd: Math.min(...msgTimes),
      missed: (status === 'Resolved' || status === 'Closed') && rnd() < 0.07,
    });
  }

  tickets.sort((a, b) => b.age - a.age);
  tickets.forEach((t, i) => {
    t.id = i;
    t.num = `SIQ-${10300 + i}`;
  });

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

  return { tickets, notifs };
}

/* =====================================================================
   Pill Helper
   ===================================================================== */
const Pill: React.FC<{ label: string; color: string; bg: string }> = ({ label, color, bg }) => (
  <span className="siq-pill" style={{ color, backgroundColor: bg }}>
    {label}
  </span>
);

/* =====================================================================
   Knowledgebase Page Component
   ===================================================================== */
const KnowledgebasePage: React.FC = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const { tickets, notifs: initialNotifs } = useMemo(() => generateSampleTickets(), []);
  const [notifs, setNotifs] = useState<NotificationItem[]>(initialNotifs);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Knowledge base state
  const [articles, setArticles] = useState<KbArticle[]>(INITIAL_KB);
  const [selectedArticleId, setSelectedArticleId] = useState<number | 'new' | null>(null);
  const [edTitle, setEdTitle] = useState('');
  const [edCat, setEdCat] = useState('product');
  const [edVis, setEdVis] = useState<ArticleVisibility>('Public');
  const [edBody, setEdBody] = useState('');
  const [testQuery, setTestQuery] = useState('refund has not reached my account');
  const [previewArticle, setPreviewArticle] = useState<KbArticle | null>(null);
  const [sortBy, setSortBy] = useState<KbSortKey>('cited');
  const [sortAsc, setSortAsc] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const sidebarCounts = useMemo(() => {
    const open = tickets.filter((t) => OPEN_STATUSES.includes(t.status));
    return {
      myOpenCount: open.filter((t) => t.assignee === ME.id).length,
      breachedCount: open.filter((t) => getSla(t).state === 'Breached').length,
    };
  }, [tickets]);

  const publishedArticles = useMemo(() => articles.filter((a) => a.status === 'Published'), [articles]);

  const kbMetrics = useMemo(() => {
    const chunks = publishedArticles.reduce((sum, a) => sum + Math.max(1, Math.ceil(a.body.length / 380)), 0);
    const totalCitations = articles.reduce((sum, a) => sum + a.cited, 0);
    return {
      publishedCount: publishedArticles.length,
      draftCount: articles.length - publishedArticles.length,
      chunks,
      totalCitations,
    };
  }, [articles, publishedArticles]);

  const gaps = useMemo(
    () => [
      {
        topic: 'Product compatibility, stock and warranty',
        n: tickets.filter((t) => t.cat.k === 'product').length,
        title: 'Product compatibility and warranty: what we can confirm',
      },
      {
        topic: 'Membership plans (Pro vs Lite)',
        n: tickets.filter((t) => /Pro and Lite/.test(t.subject)).length,
        title: 'Pro and Lite membership plans compared',
      },
    ],
    [tickets]
  );

  const sortedArticles = useMemo(() => {
    const dir = sortAsc ? 1 : -1;
    return [...articles].sort((a, b) => {
      const x = a[sortBy];
      const y = b[sortBy];
      if (x === y) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (x < y ? -1 : 1) * dir;
    });
  }, [articles, sortBy, sortAsc]);

  const retrievalResults = useMemo(() => retrieveKb(testQuery, publishedArticles), [testQuery, publishedArticles]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return tickets.filter((t) => `${t.num} ${t.subject} ${t.cust.name}`.toLowerCase().includes(q)).slice(0, 8);
  }, [searchQuery, tickets]);

  const unreadNotifs = notifs.filter((n) => !n.read).length;

  const navItems: { id: NavId; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardOutlinedIcon fontSize="small" /> },
    { id: 'inbox', label: 'Inbox', icon: <InboxOutlinedIcon fontSize="small" />, count: sidebarCounts.myOpenCount },
    { id: 'kb', label: 'Knowledge base', icon: <MenuBookOutlinedIcon fontSize="small" /> },
    { id: 'sla', label: 'SLA monitor', icon: <AccessTimeOutlinedIcon fontSize="small" />, count: sidebarCounts.breachedCount },
    { id: 'ai-quality', label: 'AI quality', icon: <AutoAwesomeOutlinedIcon fontSize="small" /> },
    { id: 'admin', label: 'Settings', icon: <SettingsOutlinedIcon fontSize="small" /> },
  ];

  const handleNavClick = (id: NavId, label: string) => {
    setMobileNavOpen(false);
    if (id === 'dashboard') {
      navigate('/dashboard');
    } else if (id === 'inbox') {
      navigate('/inbox');
    } else if (id !== 'kb') {
      setToastMsg(`${label} page is coming soon.`);
    }
  };

  const handleNotifClick = (index: number) => {
    const item = notifs[index];
    setNotifs((prev) => prev.map((n, i) => (i === index ? { ...n, read: true } : n)));
    setNotifAnchor(null);
    const found = tickets.find((t) => t.id === item.tid);
    if (found) setSelectedTicket(found);
  };

  const handleSort = (key: KbSortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(key === 'title');
    }
  };

  const openEditorForArticle = (article: KbArticle) => {
    setSelectedArticleId(article.id);
    setEdTitle(article.title);
    setEdCat(article.cat);
    setEdVis(article.vis);
    setEdBody(article.body);
  };

  const openNewArticleEditor = (presetTitle = '') => {
    setSelectedArticleId('new');
    setEdTitle(presetTitle);
    setEdCat('product');
    setEdVis('Public');
    setEdBody('');
    window.setTimeout(() => titleInputRef.current?.focus(), 0);
  };

  const handleStoreArticle = (status: ArticleStatus) => {
    const title = edTitle.trim();
    const body = edBody.trim();
    if (!title || !body) {
      setToastMsg('Add a title and body first.');
      return;
    }

    const answer = body.split('\n')[0].slice(0, 280);
    if (selectedArticleId === 'new') {
      const nextId = articles.reduce((max, a) => Math.max(max, a.id), 0) + 1;
      const created: KbArticle = {
        id: nextId,
        title,
        body,
        cat: edCat,
        vis: edVis,
        status,
        upd: 0,
        views: 0,
        cited: 0,
        helpful: null,
        kw: '',
        answer,
      };
      setArticles((prev) => [...prev, created]);
      setSelectedArticleId(nextId);
    } else if (typeof selectedArticleId === 'number') {
      setArticles((prev) =>
        prev.map((a) =>
          a.id === selectedArticleId
            ? { ...a, title, body, cat: edCat, vis: edVis, status, upd: 0, answer }
            : a
        )
      );
    }

    if (status === 'Published') {
      const chunks = Math.max(1, Math.ceil(body.length / 380));
      setToastMsg(`Published and re-indexed into ${chunks} chunk${chunks > 1 ? 's' : ''}.`);
    } else {
      setToastMsg('Draft saved.');
    }
  };

  const renderRail = () => (
    <>
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`siq-rail-item ${item.id === 'kb' ? 'is-active' : ''}`}
          aria-current={item.id === 'kb' ? 'page' : undefined}
          onClick={() => handleNavClick(item.id, item.label)}
        >
          <span className="siq-rail-icon">{item.icon}</span>
          <span>{item.label}</span>
          {item.count ? <span className="siq-rail-cnt">{item.count}</span> : null}
        </button>
      ))}
      <p className="siq-rail-foot">
        SupportIQ Team Lead Workspace · Sample data connected for knowledge base preview.
      </p>
    </>
  );

  return (
    <Box className="siq-app">
      {/* Sticky Header (Team lead only, no View-as dropdown) */}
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
          <Button variant="outlined" size="small" onClick={() => logout()} sx={{ textTransform: 'none', height: 36 }}>
            Logout
          </Button>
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
          {/* Page Header */}
          <div className="siq-ph">
            <div>
              <h2>Knowledge base</h2>
              <p className="siq-sub">Articles that ground AI drafts and portal answers</p>
            </div>
            <Button variant="contained" size="small" onClick={() => openNewArticleEditor()} sx={{ textTransform: 'none', fontWeight: 600 }}>
              New article
            </Button>
          </div>

          {/* 4 KPI Cards */}
          <div className="siq-kpis">
            <div className="siq-kpi">
              <span className="siq-kpi-label">Published</span>
              <b className="siq-kpi-value">{kbMetrics.publishedCount}</b>
              <span className="siq-kpi-sub">{kbMetrics.draftCount} draft</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">Chunks indexed</span>
              <b className="siq-kpi-value">{kbMetrics.chunks}</b>
              <span className="siq-kpi-sub">pgvector, 1536 dimensions</span>
            </div>

            <div className="siq-kpi">
              <span className="siq-kpi-label">Citations (14d)</span>
              <b className="siq-kpi-value">{kbMetrics.totalCitations}</b>
              <span className="siq-kpi-sub">in accepted or edited drafts</span>
            </div>

            <div className="siq-kpi is-wn">
              <span className="siq-kpi-label">Knowledge gaps</span>
              <b className="siq-kpi-value">{gaps.length}</b>
              <span className="siq-kpi-sub">topics with no article</span>
            </div>
          </div>

          {/* 2-Column Articles Table + Editor / Retrieval Tester */}
          <div className="siq-kb-grid">
            <TableContainer className="siq-table-wrap">
              <Table size="small" aria-label="Knowledge base articles">
                <TableHead className="siq-table-head">
                  <TableRow>
                    <TableCell>
                      <TableSortLabel active={sortBy === 'title'} direction={sortBy === 'title' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('title')}>
                        Article
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel active={sortBy === 'vis'} direction={sortBy === 'vis' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('vis')}>
                        Visibility
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel active={sortBy === 'status'} direction={sortBy === 'status' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('status')}>
                        Status
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'views'} direction={sortBy === 'views' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('views')}>
                        Views
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'cited'} direction={sortBy === 'cited' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('cited')}>
                        Cited in drafts
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right">
                      <TableSortLabel active={sortBy === 'helpful'} direction={sortBy === 'helpful' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('helpful')}>
                        Helpful
                      </TableSortLabel>
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody className="siq-table-body">
                  {sortedArticles.map((art) => (
                    <TableRow
                      key={art.id}
                      className={`is-click ${selectedArticleId === art.id ? 'is-selected' : ''}`}
                      tabIndex={0}
                      onClick={() => openEditorForArticle(art)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEditorForArticle(art);
                        }
                      }}
                    >
                      <TableCell>
                        <b>{art.title}</b>
                        <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                          {getCat(art.cat).n} · updated {art.upd}d ago
                        </div>
                      </TableCell>
                      <TableCell>
                        <Pill
                          label={art.vis}
                          color={art.vis === 'Public' ? 'var(--ok)' : 'var(--nm)'}
                          bg={art.vis === 'Public' ? 'rgba(14, 143, 99, 0.14)' : 'rgba(105, 113, 127, 0.14)'}
                        />
                      </TableCell>
                      <TableCell>
                        <Pill
                          label={art.status}
                          color={art.status === 'Published' ? 'var(--primary)' : 'var(--warn)'}
                          bg={art.status === 'Published' ? 'rgba(21, 101, 192, 0.14)' : 'rgba(196, 106, 6, 0.14)'}
                        />
                      </TableCell>
                      <TableCell className="siq-num">{art.views}</TableCell>
                      <TableCell className="siq-num">{art.cited}</TableCell>
                      <TableCell className="siq-num">{art.helpful == null ? '—' : `${art.helpful}%`}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <div className="siq-side">
              {selectedArticleId !== null && (
                <section className="siq-card">
                  <h3>{selectedArticleId === 'new' ? 'New article' : 'Edit article'}</h3>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <label className="siq-fld">
                      <span>Title</span>
                      <TextField
                        size="small"
                        fullWidth
                        inputRef={titleInputRef}
                        value={edTitle}
                        onChange={(e) => setEdTitle(e.target.value)}
                      />
                    </label>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
                      <label className="siq-fld" style={{ flex: 1, minWidth: 140 }}>
                        <span>Category</span>
                        <Select size="small" value={edCat} onChange={(e) => setEdCat(e.target.value)}>
                          {CATS.map((c) => (
                            <MenuItem key={c.k} value={c.k}>
                              {c.n}
                            </MenuItem>
                          ))}
                        </Select>
                      </label>

                      <label className="siq-fld" style={{ flex: 1, minWidth: 120 }}>
                        <span>Visibility</span>
                        <Select
                          size="small"
                          value={edVis}
                          onChange={(e) => setEdVis(e.target.value as ArticleVisibility)}
                        >
                          <MenuItem value="Public">Public</MenuItem>
                          <MenuItem value="Internal">Internal</MenuItem>
                        </Select>
                      </label>
                    </Box>

                    <label className="siq-fld">
                      <span>Body (Markdown)</span>
                      <TextField
                        multiline
                        minRows={8}
                        fullWidth
                        value={edBody}
                        onChange={(e) => setEdBody(e.target.value)}
                      />
                    </label>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => handleStoreArticle('Published')}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        Publish
                      </Button>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleStoreArticle('Draft')}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        Save draft
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        onClick={() => setSelectedArticleId(null)}
                        sx={{ textTransform: 'none', color: 'var(--ink-2)' }}
                      >
                        Close
                      </Button>
                    </Box>
                  </Box>
                  <p className="siq-card-f">
                    Publishing chunks the article and re-embeds it, so drafts can cite it straight away.
                  </p>
                </section>
              )}

              <section className="siq-card">
                <h3>Test retrieval</h3>
                <label className="siq-fld">
                  <span>Ask the way a customer would</span>
                  <TextField
                    size="small"
                    type="search"
                    fullWidth
                    value={testQuery}
                    onChange={(e) => setTestQuery(e.target.value)}
                  />
                </label>

                <div className="siq-ret-list">
                  {retrievalResults.length > 0 ? (
                    retrievalResults.slice(0, 4).map((x) => {
                      const above = x.score >= AI_REL_THRESHOLD;
                      return (
                        <div key={x.a.id}>
                          <div className="siq-ret-row">
                            <button type="button" className="siq-link-btn" onClick={() => setPreviewArticle(x.a)}>
                              {x.a.title}
                            </button>
                            <Box sx={{ flex: 1 }} />
                            <span
                              className="siq-mono"
                              style={{
                                fontSize: 12,
                                fontWeight: above ? 600 : 400,
                                color: above ? 'var(--ok)' : 'var(--ink-2)',
                              }}
                            >
                              {x.score.toFixed(2)}
                            </span>
                          </div>
                          <div className="siq-meter">
                            <i
                              style={{
                                width: `${Math.max(0, Math.min(100, x.score * 100))}%`,
                                backgroundColor: above ? 'var(--ok)' : 'var(--nm)',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <Typography sx={{ fontSize: 13.5, color: 'var(--ink-2)' }}>
                      No article matches. This would be a no-grounded-answer case.
                    </Typography>
                  )}
                </div>

                <p className="siq-card-f">
                  Articles at or above {AI_REL_THRESHOLD.toFixed(2)} relevance can be used in drafts. Change the threshold in Settings.
                </p>
              </section>
            </div>
          </div>

          {/* Knowledge Gaps Card */}
          <section className="siq-card">
            <h3>Knowledge gaps</h3>
            <TableContainer className="siq-table-wrap">
              <Table size="small" aria-label="Knowledge gaps">
                <TableHead className="siq-table-head">
                  <TableRow>
                    <TableCell>Topic customers ask about</TableCell>
                    <TableCell align="right">Tickets (14d)</TableCell>
                    <TableCell align="right" />
                  </TableRow>
                </TableHead>
                <TableBody className="siq-table-body">
                  {gaps.map((gap) => (
                    <TableRow key={gap.topic}>
                      <TableCell>
                        <b>{gap.topic}</b>
                      </TableCell>
                      <TableCell className="siq-num">{gap.n}</TableCell>
                      <TableCell align="right">
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={() => openNewArticleEditor(gap.title)}
                          sx={{ textTransform: 'none', fontSize: 12, py: 0.25 }}
                        >
                          Write article
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <p className="siq-card-f">From tickets where the AI found no grounded answer.</p>
          </section>
        </main>
      </div>

      {/* Article Preview Dialog */}
      <Dialog open={Boolean(previewArticle)} onClose={() => setPreviewArticle(null)} maxWidth="sm" fullWidth>
        {previewArticle && (
          <>
            <DialogTitle>{previewArticle.title}</DialogTitle>
            <DialogContent dividers>
              <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                <Pill label={getCat(previewArticle.cat).n} color="#1565C0" bg="rgba(21, 101, 192, 0.14)" />
                <Pill
                  label={previewArticle.vis}
                  color={previewArticle.vis === 'Public' ? '#0E8F63' : '#69717F'}
                  bg={previewArticle.vis === 'Public' ? 'rgba(14, 143, 99, 0.14)' : 'rgba(105, 113, 127, 0.14)'}
                />
              </Box>
              {previewArticle.body.split('\n\n').map((para, idx) => (
                <Typography key={idx} sx={{ mb: 1.25, fontSize: 14.5, lineHeight: 1.6 }}>
                  {para}
                </Typography>
              ))}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setPreviewArticle(null)} variant="contained" size="small">
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Ticket Quick Preview Dialog (from Header Search or Notifications) */}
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
                <b>
                  {selectedTicket.cust.name} ({selectedTicket.cust.plan})
                </b>
                <span style={{ color: 'var(--ink-2)' }}>Channel</span>
                <span>{selectedTicket.ch}</span>
                <span style={{ color: 'var(--ink-2)' }}>Priority</span>
                <span>
                  {selectedTicket.pri} {PRI_NAME[selectedTicket.pri]}
                </span>
                <span style={{ color: 'var(--ink-2)' }}>Status</span>
                <span>{selectedTicket.status}</span>
                <span style={{ color: 'var(--ink-2)' }}>Team</span>
                <span>{selectedTicket.team ?? 'Needs triage'}</span>
                <span style={{ color: 'var(--ink-2)' }}>SLA</span>
                <span>
                  {getSla(selectedTicket).state} — {getSla(selectedTicket).txt}
                </span>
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

      <Snackbar open={Boolean(toastMsg)} autoHideDuration={3200} onClose={() => setToastMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setToastMsg(null)} variant="filled">
          {toastMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default KnowledgebasePage;

import React, { useEffect, useMemo, useState } from 'react';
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
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useAuth } from '../auth/AuthProvider';
import './Inbox.css';

/* =====================================================================
   Types & Reference Data
   ===================================================================== */
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Channel = 'Email' | 'Portal' | 'Widget' | 'API';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type Sentiment = 'Positive' | 'Neutral' | 'Negative' | 'Angry';
type SlaState = 'On track' | 'At risk' | 'Breached' | 'Paused' | 'Met' | 'Missed';
type QueueKey = 'mine' | 'unassigned' | 'triage' | 'risk' | 'all' | 'done';
type NavId = 'dashboard' | 'inbox' | 'kb' | 'sla' | 'ai-quality' | 'admin';
type DraftTone = 'Friendly' | 'Formal' | 'Shorter';
type SortKey = 'num' | 'priN' | 'stN' | 'cat' | 'team' | 'assignee' | 'slaRem' | 'upd';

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

interface TicketMessage {
  who: 'customer' | 'agent' | 'note';
  name: string;
  body: string;
  at: number;
}

interface TicketEvent {
  at: number;
  txt: string;
}

interface Ticket {
  id: number;
  num: string;
  subject: string;
  cust: Customer;
  ch: Channel;
  status: TicketStatus;
  pri: Priority;
  sent: Sentiment;
  conf: number;
  aiCat: Category;
  cat: Category;
  override: boolean;
  team: string | null;
  assignee: number | null;
  frMin: number | null;
  age: number;
  msgs: TicketMessage[];
  events: TicketEvent[];
  missed: boolean;
  csat: number | null;
}

interface KbArticle {
  id: number;
  cat: string;
  title: string;
  vis: 'Public' | 'Internal';
  status: 'Published' | 'Draft';
  kw: string;
  answer: string;
  body: string;
}

interface DraftState {
  state: 'loading' | 'ready' | 'none' | 'used';
  srcs?: { a: KbArticle; score: number }[];
  tone?: DraftTone;
  text?: string;
  ms?: number;
  tokens?: number;
  used?: boolean;
}

interface ComposerState {
  mode: 'reply' | 'note';
  text: string;
  next: 'Pending' | 'Open' | 'Resolved';
}

interface NotificationItem {
  tid: number;
  txt: string;
  at: number;
  read: boolean;
}

const TENANT = 'ABC Retail';
const TEAMS = ['Customer care', 'Billing', 'Logistics', 'Tech support'];
const CHANNELS: Channel[] = ['Email', 'Portal', 'Widget', 'API'];
const PRIORITIES: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const STATUSES: TicketStatus[] = ['New', 'Open', 'Pending', 'Resolved', 'Closed'];
const OPEN_STATUSES: TicketStatus[] = ['New', 'Open', 'Pending'];
const PRI_NAME: Record<Priority, string> = { P1: 'Urgent', P2: 'High', P3: 'Normal', P4: 'Low' };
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
const getAgent = (id: number | null) => AGENTS.find((a) => a.id === id);
const leadOf = (team: string) => AGENTS.find((a) => a.team === team && a.lead) ?? ME;

const CATS: Category[] = [
  {
    k: 'billing',
    n: 'Billing & payments',
    team: 'Billing',
    subj: ['Charged twice for order #{o}', 'Refund not received after 7 days', 'GST number wrong on invoice for #{o}', 'UPI payment failed but money deducted'],
    body: [
      'Hi, I was charged twice for order #{o}. Both debits show on my bank statement. Please refund the extra amount.',
      'I returned my order two weeks ago and the refund still has not reached my account. Can you check what is happening?',
      'The invoice for order #{o} shows the wrong GST number. I need a corrected invoice for my company claim.',
      'My UPI payment for order #{o} failed on your site but the money was deducted from my bank account.',
    ],
  },
  {
    k: 'orders',
    n: 'Orders & delivery',
    team: 'Logistics',
    subj: ['Order #{o} stuck in transit', 'Package marked delivered but not received', 'Change delivery address for #{o}', 'Delivery delayed again for #{o}'],
    body: [
      'Tracking for order #{o} has shown "in transit" for four days without any update. When will it arrive?',
      'The app says my package was delivered yesterday but I never received it. Nobody at home got it either.',
      'I need to change the delivery address for order #{o} to my office. It has not shipped yet.',
      'Order #{o} was supposed to arrive on Monday and the date has moved twice now. This is getting frustrating.',
    ],
  },
  {
    k: 'returns',
    n: 'Returns & refunds',
    team: 'Customer care',
    subj: ['Return pickup not scheduled for #{o}', 'Item arrived damaged', 'Exchange for a different size', 'Is order #{o} still within the return window?'],
    body: [
      'I requested a return for order #{o} three days ago but no pickup has been scheduled.',
      'The mixer grinder I received has a cracked jar. The outer box was also dented. I want a replacement.',
      'The shoes from order #{o} are too small. Can I exchange them for one size bigger?',
      'I received order #{o} eight days ago. Can I still return it? The tag is still on.',
    ],
  },
  {
    k: 'account',
    n: 'Account & login',
    team: 'Tech support',
    subj: ['Cannot log in after password reset', 'OTP not arriving on my phone', 'Please delete my account', 'Two accounts with the same email'],
    body: [
      'I reset my password but the login still says incorrect password. I have tried three times.',
      'I am not receiving the login OTP on my phone. I tried several times over the last hour.',
      'Please delete my account and all my personal data. I no longer use the service.',
      'I seem to have two accounts with the same email and my orders are split between them.',
    ],
  },
  {
    k: 'technical',
    n: 'Website & app issues',
    team: 'Tech support',
    subj: ['App crashes on the payment page', 'Coupon code not applying at checkout', 'Checkout very slow this week', 'Error 502 on order history page'],
    body: [
      'The app closes every time I reach the payment page. I am on Android and updated yesterday.',
      'The coupon code from your email does not apply at checkout. It just says invalid code.',
      'Checkout takes almost a minute to load this week, and twice it timed out.',
      'I get an error 502 whenever I open my order history page on the website.',
    ],
  },
  {
    k: 'product',
    n: 'Product questions',
    team: 'Customer care',
    subj: ['Is this charger compatible with my laptop?', 'Warranty terms for wireless earbuds', 'When will size M be back in stock?', 'Difference between Pro and Lite plans'],
    body: [
      'Will the 65W USB-C charger work with my 2021 laptop? The listing does not say.',
      'What does the warranty on the wireless earbuds cover, and for how long?',
      'The linen shirt in size M has been out of stock for weeks. Will it come back?',
      'What exactly is the difference between the Pro and Lite membership plans?',
    ],
  },
];
const getCat = (k: string) => CATS.find((c) => c.k === k) ?? CATS[0];

const NEXT_STEPS: Record<string, string> = {
  billing: 'I have checked the payment records for your order and will confirm here as soon as the finance team processes it.',
  orders: 'I have raised this with our courier partner and will share an update within 24 hours.',
  returns: 'I have flagged your request to the returns team so this moves quickly.',
  account: 'For your security, please never share your password or OTP with anyone, including our team.',
  technical: 'I have passed the details to our tech team and will keep this ticket open until it is fixed.',
  product: '',
};

const KB: KbArticle[] = [
  {
    id: 1,
    cat: 'billing',
    title: 'How refunds work and how long they take',
    vis: 'Public',
    status: 'Published',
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
    kw: 'crash crashes closes slow error 502 app website page payment checkout load timed history',
    answer:
      'Update the app to the latest version, clear its cache and retry on a stable connection. If the payment page still crashes or a page shows an error, note your phone model, app version and the time so our tech team can reproduce it.',
    body:
      'Most crashes and slow pages are fixed by updating the app, clearing its cache, and retrying on a stable connection.\n\nIf the problem continues, tell us your phone model, app version and the time it happened. Our tech team uses this to reproduce and fix the issue.',
  },
];

/* =====================================================================
   Helpers: Formatting, SLA, Retrieval & Sample Data
   ===================================================================== */
const AI_CONF_THRESHOLD = 0.75;
const AI_REL_THRESHOLD = 0.5;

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

function ticketUpdated(t: Ticket): number {
  return Math.min(...t.msgs.map((m) => m.at));
}

function getSla(t: Ticket): { state: SlaState; txt: string; rem: number | null; kind?: string; target?: number } {
  if (t.status === 'Resolved' || t.status === 'Closed') {
    return { state: t.missed ? 'Missed' : 'Met', txt: t.missed ? 'Target missed' : 'Target met', rem: null };
  }
  if (t.status === 'Pending') {
    return { state: 'Paused', txt: 'Paused, waiting on customer', rem: null };
  }
  const p = POL[t.pri];
  const first = t.frMin == null;
  const target = first ? p.frt : p.res;
  const rem = target - t.age;
  return {
    kind: first ? 'First response' : 'Resolution',
    target,
    rem,
    state: rem < 0 ? 'Breached' : rem < target * 0.25 ? 'At risk' : 'On track',
    txt: rem < 0 ? `${formatDur(rem)} overdue` : `${formatDur(rem)} left`,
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

function buildDraftText(t: Ticket, srcs: { a: KbArticle; score: number }[], tone: DraftTone): string {
  const f = t.cust.first;
  const a = srcs[0].a;
  const b = srcs[1]?.a;
  const nm = ME.name.split(' ')[0];
  const open = tone === 'Formal' ? `Dear ${f},` : `Hi ${f},`;
  const close = `${tone === 'Formal' ? 'Kind regards,' : 'Best,'}\n${nm}\n${TENANT} Support`;
  if (tone === 'Shorter') {
    return `${open}\n\n${a.answer}\n\n${close}`;
  }
  const thanks = tone === 'Formal' ? `Thank you for contacting us about "${t.subject}".` : `Thanks for getting in touch about "${t.subject}".`;
  const extra = b ? ` ${b.answer.split('. ')[0].replace(/\.?$/, '.')}` : '';
  const next = NEXT_STEPS[t.cat.k];
  return `${open}\n\n${thanks} ${a.answer}${extra}${next ? `\n\n${next}` : ''}\n\nIf anything is still unclear, just reply here and I will help.\n\n${close}`;
}

function generateInitialTickets(): { tickets: Ticket[]; notifs: NotificationItem[] } {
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

  const REPLY = 'Hi {f}, thanks for reaching out. I am looking into this now and will update you shortly.';
  const ASK = 'Could you share a screenshot or the exact message you see? That will help us resolve this faster.';

  const tickets: Ticket[] = [];
  for (let i = 0; i < 150; i++) {
    const c = wpick(CATS, [0.22, 0.24, 0.16, 0.14, 0.14, 0.1]);
    const j = Math.floor(rnd() * 4);
    const o = String(4100000 + Math.floor(rnd() * 899999));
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
    const sent =
      pri === 'P1'
        ? wpick<Sentiment>(['Positive', 'Neutral', 'Negative', 'Angry'], [0.02, 0.18, 0.4, 0.4])
        : wpick<Sentiment>(['Positive', 'Neutral', 'Negative', 'Angry'], [0.12, 0.5, 0.28, 0.1]);
    const conf = round2(0.52 + rnd() * 0.46);
    const aiCat = rnd() < 0.88 ? c : pick(CATS);
    const auto = conf >= AI_CONF_THRESHOLD;
    const ch = wpick(CHANNELS, [0.45, 0.3, 0.15, 0.1]);
    const finalCat = status === 'New' ? aiCat : c;
    const override = status !== 'New' && aiCat !== c;
    const team = status === 'New' ? (auto ? aiCat.team : null) : c.team;
    let assignee: number | null = null;
    if (team && status !== 'New' && !(status === 'Open' && rnd() < 0.12)) {
      const members = AGENTS.filter((a) => a.team === team);
      assignee = team === 'Customer care' && rnd() < 0.55 ? ME.id : pick(members).id;
    }
    const frMin = status === 'New' ? null : Math.max(3, Math.round(Math.min(age * 0.7, pol.frt * (0.12 + rnd() * 1.0))));
    const subject = c.subj[j].replace('{o}', o);
    const msgs: TicketMessage[] = [{ who: 'customer', name: cu.name, body: c.body[j].replace('{o}', o), at: age }];
    const an = assignee ? getAgent(assignee)?.name ?? 'Support team' : 'Support team';
    if (frMin != null) msgs.push({ who: 'agent', name: an, body: REPLY.replace('{f}', cu.first), at: age - frMin });
    if (status === 'Pending' && frMin != null) msgs.push({ who: 'agent', name: an, body: ASK, at: Math.round((age - frMin) / 2) });
    if (status === 'Open' && frMin != null && rnd() < 0.5) {
      msgs.push({
        who: 'note',
        name: an,
        body: `Checked the order record. Waiting on confirmation from the ${c.team === 'Logistics' ? 'courier.' : 'internal team.'}`,
        at: Math.round((age - frMin) * 0.6),
      });
    }
    if ((status === 'Resolved' || status === 'Closed') && frMin != null) {
      msgs.push({ who: 'customer', name: cu.name, body: 'Thanks, that is sorted now.', at: Math.max(1, Math.round((age - frMin) * 0.3)) });
    }
    const events: TicketEvent[] = [
      { at: age, txt: `Created via ${ch}` },
      { at: age, txt: `AI triage: ${aiCat.n}, ${pri}, ${sent} · confidence ${conf.toFixed(2)}` },
      { at: age, txt: auto ? `Auto-routed to ${aiCat.team}` : 'Sent to Needs triage (confidence below threshold)' },
    ];
    if (override) events.push({ at: age - 2, txt: `Category changed from ${aiCat.n} to ${c.n} by ${leadOf(c.team).name}` });
    if (assignee) events.push({ at: age - 3, txt: `Assigned to ${getAgent(assignee)?.name}` });
    if (frMin != null) events.push({ at: age - frMin, txt: 'First response sent' });
    if (status !== 'New' && status !== 'Open') events.push({ at: Math.max(1, Math.round((age - (frMin || 0)) * 0.3)), txt: `Status set to ${status}` });

    tickets.push({
      id: i,
      num: '',
      subject,
      cust: cu,
      ch,
      status,
      pri,
      sent,
      conf,
      aiCat,
      cat: finalCat,
      override,
      team,
      assignee,
      frMin,
      age,
      msgs,
      events,
      missed: (status === 'Resolved' || status === 'Closed') && rnd() < 0.07,
      csat: (status === 'Resolved' || status === 'Closed') && rnd() < 0.55 ? wpick([1, 2, 3, 4, 5], [0.04, 0.06, 0.12, 0.33, 0.45]) : null,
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
      at: ticketUpdated(t),
      read: false,
    }));

  return { tickets, notifs };
}

/* =====================================================================
   Pill Style Helpers
   ===================================================================== */
const PRI_STYLE: Record<Priority, { color: string; bg: string }> = {
  P1: { color: '#C62828', bg: 'rgba(198, 40, 40, 0.14)' },
  P2: { color: '#C46A06', bg: 'rgba(196, 106, 6, 0.14)' },
  P3: { color: '#1565C0', bg: 'rgba(21, 101, 192, 0.14)' },
  P4: { color: '#69717F', bg: 'rgba(105, 113, 127, 0.14)' },
};
const STATUS_STYLE: Record<TicketStatus, { color: string; bg: string }> = {
  New: { color: '#0F8A9C', bg: 'rgba(15, 138, 156, 0.14)' },
  Open: { color: '#1565C0', bg: 'rgba(21, 101, 192, 0.14)' },
  Pending: { color: '#C46A06', bg: 'rgba(196, 106, 6, 0.14)' },
  Resolved: { color: '#0E8F63', bg: 'rgba(14, 143, 99, 0.14)' },
  Closed: { color: '#69717F', bg: 'rgba(105, 113, 127, 0.14)' },
};
const SLA_STYLE: Record<SlaState, { color: string; bg: string }> = {
  'On track': { color: '#0E8F63', bg: 'rgba(14, 143, 99, 0.14)' },
  'At risk': { color: '#C46A06', bg: 'rgba(196, 106, 6, 0.14)' },
  Breached: { color: '#C62828', bg: 'rgba(198, 40, 40, 0.14)' },
  Paused: { color: '#69717F', bg: 'rgba(105, 113, 127, 0.14)' },
  Met: { color: '#0E8F63', bg: 'rgba(14, 143, 99, 0.14)' },
  Missed: { color: '#C62828', bg: 'rgba(198, 40, 40, 0.14)' },
};
const SENT_STYLE: Record<Sentiment, { color: string; bg: string }> = {
  Positive: { color: '#0E8F63', bg: 'rgba(14, 143, 99, 0.14)' },
  Neutral: { color: '#69717F', bg: 'rgba(105, 113, 127, 0.14)' },
  Negative: { color: '#C46A06', bg: 'rgba(196, 106, 6, 0.14)' },
  Angry: { color: '#C62828', bg: 'rgba(198, 40, 40, 0.14)' },
};

const Pill: React.FC<{ label: string; style: { color: string; bg: string } }> = ({ label, style }) => (
  <span className="siq-pill" style={{ color: style.color, backgroundColor: style.bg }}>
    {label}
  </span>
);

/* =====================================================================
   Inbox Page Component
   ===================================================================== */
const InboxPage: React.FC = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const initialData = useMemo(() => generateInitialTickets(), []);
  const [tickets, setTickets] = useState<Ticket[]>(initialData.tickets);
  const [notifs, setNotifs] = useState<NotificationItem[]>(initialData.notifs);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Inbox queue, filters, sort, pagination
  const [queue, setQueue] = useState<QueueKey>('mine');
  const [filterText, setFilterText] = useState('');
  const [filterPri, setFilterPri] = useState<string>('');
  const [filterTeam, setFilterTeam] = useState<string>('');
  const [filterChannel, setFilterChannel] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortKey>('slaRem');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  // Selected Ticket Workspace
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [composers, setComposers] = useState<Record<number, ComposerState>>({});
  const [drafts, setDrafts] = useState<Record<number, DraftState>>({});
  const [previewArticle, setPreviewArticle] = useState<KbArticle | null>(null);
  const [csvFallback, setCsvFallback] = useState<string | null>(null);

  const queues: { key: QueueKey; label: string; match: (t: Ticket) => boolean }[] = useMemo(
    () => [
      { key: 'mine', label: 'My tickets', match: (t) => OPEN_STATUSES.includes(t.status) && t.assignee === ME.id },
      { key: 'unassigned', label: 'Unassigned', match: (t) => OPEN_STATUSES.includes(t.status) && Boolean(t.team) && !t.assignee },
      { key: 'triage', label: 'Needs triage', match: (t) => OPEN_STATUSES.includes(t.status) && !t.team },
      { key: 'risk', label: 'At risk', match: (t) => OPEN_STATUSES.includes(t.status) && ['At risk', 'Breached'].includes(getSla(t).state) },
      { key: 'all', label: 'All open', match: (t) => OPEN_STATUSES.includes(t.status) },
      { key: 'done', label: 'Solved', match: (t) => !OPEN_STATUSES.includes(t.status) },
    ],
    []
  );

  const sidebarCounts = useMemo(() => {
    const open = tickets.filter((t) => OPEN_STATUSES.includes(t.status));
    return {
      myOpenCount: open.filter((t) => t.assignee === ME.id).length,
      breachedCount: open.filter((t) => getSla(t).state === 'Breached').length,
    };
  }, [tickets]);

  const filteredRows = useMemo(() => {
    const activeQ = queues.find((q) => q.key === queue) ?? queues[0];
    const q = filterText.trim().toLowerCase();
    const mapped = tickets
      .filter(
        (t) =>
          activeQ.match(t) &&
          (!q || `${t.num} ${t.subject} ${t.cust.name}`.toLowerCase().includes(q)) &&
          (!filterPri || t.pri === filterPri) &&
          (!filterTeam || t.team === filterTeam) &&
          (!filterChannel || t.ch === filterChannel)
      )
      .map((t) => {
        const s = getSla(t);
        return {
          id: t.id,
          num: t.num,
          subject: t.subject,
          cust: t.cust.name,
          ch: t.ch,
          pri: t.pri,
          priN: PRIORITIES.indexOf(t.pri),
          status: t.status,
          stN: STATUSES.indexOf(t.status),
          cat: t.cat.n,
          conf: t.conf,
          team: t.team ?? '',
          assignee: t.assignee ? getAgent(t.assignee)?.name ?? '' : '',
          sla: s.state,
          slaTxt: s.txt,
          slaRem: s.rem == null ? 1e9 : s.rem,
          upd: ticketUpdated(t),
        };
      });

    const dir = sortAsc ? 1 : -1;
    return mapped.sort((a, b) => {
      const x = a[sortBy];
      const y = b[sortBy];
      if (x === y) return 0;
      if (x == null || x === '') return 1;
      if (y == null || y === '') return -1;
      return (x < y ? -1 : 1) * dir;
    });
  }, [tickets, queues, queue, filterText, filterPri, filterTeam, filterChannel, sortBy, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const safePage = Math.min(page, totalPages - 1);
  const visibleRows = filteredRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);

  useEffect(() => {
    setPage(0);
  }, [queue, filterText, filterPri, filterTeam, filterChannel, rowsPerPage]);

  const selectedTicket = useMemo(
    () => (selectedTicketId != null ? tickets.find((t) => t.id === selectedTicketId) ?? null : null),
    [tickets, selectedTicketId]
  );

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
      setSelectedTicketId(null);
    } else if (id === 'kb') {
      navigate('/kb');
    } else {
      setToastMsg(`${label} page is coming soon.`);
    }
  };

  const handleNotifClick = (index: number) => {
    const item = notifs[index];
    setNotifs((prev) => prev.map((n, i) => (i === index ? { ...n, read: true } : n)));
    setNotifAnchor(null);
    setSelectedTicketId(item.tid);
  };

  const handleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const handleQueueChange = (key: QueueKey) => {
    setQueue(key);
    setSelectedTicketId(null);
    setSortBy(key === 'done' ? 'upd' : 'slaRem');
    setSortAsc(true);
  };

  const handleCopyCsv = () => {
    const q = (v: unknown) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
    const lines = [
      'Ticket,Subject,Customer,Channel,Priority,Status,Category,Team,Assignee,SLA',
      ...filteredRows.map((r) => [r.num, r.subject, r.cust, r.ch, r.pri, r.status, r.cat, r.team, r.assignee, `${r.sla} ${r.slaTxt}`].map(q).join(',')),
    ].join('\n');

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(lines).then(
        () => setToastMsg('Copied CSV.'),
        () => setCsvFallback(lines)
      );
    } else {
      setCsvFallback(lines);
    }
  };

  const updateTicket = (ticketId: number, updater: (t: Ticket) => Ticket, toast?: string) => {
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updater(t) : t)));
    if (toast) setToastMsg(toast);
  };

  const getComposer = (ticketId: number): ComposerState => composers[ticketId] ?? { mode: 'reply', text: '', next: 'Pending' };
  const setComposer = (ticketId: number, patch: Partial<ComposerState>) => {
    setComposers((prev) => ({
      ...prev,
      [ticketId]: { ...(prev[ticketId] ?? { mode: 'reply', text: '', next: 'Pending' }), ...patch },
    }));
  };

  const generateAiDraft = (t: Ticket, tone: DraftTone) => {
    setDrafts((prev) => ({ ...prev, [t.id]: { state: 'loading' } }));
    window.setTimeout(() => {
      const customerText = t.msgs
        .filter((m) => m.who === 'customer')
        .map((m) => m.body)
        .join(' ');
      const srcs = retrieveKb(`${t.subject} ${customerText}`, KB)
        .filter((x) => x.score >= AI_REL_THRESHOLD && (x.a.cat === t.cat.k || x.score >= 0.8))
        .slice(0, 2);
      const ms = 1400 + Math.floor(Math.random() * 1400);
      const tokens = 1100 + Math.floor(Math.random() * 900);

      setDrafts((prev) => ({
        ...prev,
        [t.id]: srcs.length
          ? { state: 'ready', srcs, tone, text: buildDraftText(t, srcs, tone), ms, tokens }
          : { state: 'none' },
      }));
    }, 850);
  };

  const handleSendMessage = (t: Ticket) => {
    const comp = getComposer(t.id);
    const text = comp.text.trim();
    if (!text) {
      setToastMsg('Write a message first.');
      return;
    }

    updateTicket(t.id, (prev) => {
      const nextEvents = [...prev.events];
      const isReply = comp.mode === 'reply';
      let nextFrMin = prev.frMin;
      let nextAssignee = prev.assignee;
      let nextStatus = prev.status;

      if (isReply) {
        if (nextFrMin == null) {
          nextFrMin = Math.max(1, prev.age);
          nextEvents.push({ at: 0, txt: 'First response sent' });
        }
        if (!nextAssignee) nextAssignee = ME.id;
        if (nextStatus !== comp.next) {
          nextStatus = comp.next;
          nextEvents.push({ at: 0, txt: `Status set to ${comp.next}` });
        }
      }

      return {
        ...prev,
        frMin: nextFrMin,
        assignee: nextAssignee,
        status: nextStatus,
        msgs: [...prev.msgs, { who: comp.mode === 'note' ? 'note' : 'agent', name: ME.name, body: text, at: 0 }],
        events: nextEvents,
      };
    });

    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[t.id];
      return copy;
    });
    setComposers((prev) => ({ ...prev, [t.id]: { mode: 'reply', text: '', next: 'Pending' } }));
    setToastMsg(comp.mode === 'note' ? 'Note added.' : `Reply sent to ${t.cust.first}.`);
  };

  const renderRail = () => (
    <>
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`siq-rail-item ${item.id === 'inbox' ? 'is-active' : ''}`}
          aria-current={item.id === 'inbox' ? 'page' : undefined}
          onClick={() => handleNavClick(item.id, item.label)}
        >
          <span className="siq-rail-icon">{item.icon}</span>
          <span>{item.label}</span>
          {item.count ? <span className="siq-rail-cnt">{item.count}</span> : null}
        </button>
      ))}
      <p className="siq-rail-foot">
        SupportIQ Team Lead Workspace · Sample data connected for inbox preview.
      </p>
    </>
  );

  return (
    <Box className="siq-app">
      {/* Sticky Header (Same as Dashboard: Team lead only, no View-as dropdown) */}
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
                    setSelectedTicketId(searchResults[0].id);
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
                          setSelectedTicketId(t.id);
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
          {!selectedTicket ? (
            /* ================= INBOX LIST VIEW ================= */
            <>
              <div className="siq-ph">
                <div>
                  <h2>Inbox</h2>
                  <p className="siq-sub">
                    Signed in as {ME.name}, team lead · {ME.team}
                  </p>
                </div>
                <Button variant="outlined" size="small" onClick={handleCopyCsv} sx={{ textTransform: 'none' }}>
                  Copy CSV
                </Button>
              </div>

              <div className="siq-tabs" role="tablist">
                {queues.map((q) => (
                  <button
                    key={q.key}
                    type="button"
                    role="tab"
                    aria-selected={queue === q.key}
                    className={`siq-tab ${queue === q.key ? 'is-active' : ''}`}
                    onClick={() => handleQueueChange(q.key)}
                  >
                    {q.label}
                    <span className="siq-tab-cnt">{tickets.filter(q.match).length}</span>
                  </button>
                ))}
              </div>

              <div className="siq-bar">
                <label className="siq-fld">
                  <span>Search</span>
                  <TextField
                    size="small"
                    type="search"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Number, subject or customer"
                    sx={{ minWidth: 220, backgroundColor: 'var(--surface)' }}
                  />
                </label>

                <label className="siq-fld">
                  <span>Priority</span>
                  <Select
                    size="small"
                    displayEmpty
                    value={filterPri}
                    onChange={(e) => setFilterPri(e.target.value)}
                    sx={{ minWidth: 145, backgroundColor: 'var(--surface)' }}
                  >
                    <MenuItem value="">All priorities</MenuItem>
                    {PRIORITIES.map((p) => (
                      <MenuItem key={p} value={p}>
                        {p} {PRI_NAME[p]}
                      </MenuItem>
                    ))}
                  </Select>
                </label>

                <label className="siq-fld">
                  <span>Team</span>
                  <Select
                    size="small"
                    displayEmpty
                    value={filterTeam}
                    onChange={(e) => setFilterTeam(e.target.value)}
                    sx={{ minWidth: 155, backgroundColor: 'var(--surface)' }}
                  >
                    <MenuItem value="">All teams</MenuItem>
                    {TEAMS.map((team) => (
                      <MenuItem key={team} value={team}>
                        {team}
                      </MenuItem>
                    ))}
                  </Select>
                </label>

                <label className="siq-fld">
                  <span>Channel</span>
                  <Select
                    size="small"
                    displayEmpty
                    value={filterChannel}
                    onChange={(e) => setFilterChannel(e.target.value)}
                    sx={{ minWidth: 135, backgroundColor: 'var(--surface)' }}
                  >
                    <MenuItem value="">All channels</MenuItem>
                    {CHANNELS.map((ch) => (
                      <MenuItem key={ch} value={ch}>
                        {ch}
                      </MenuItem>
                    ))}
                  </Select>
                </label>

                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => {
                    setFilterText('');
                    setFilterPri('');
                    setFilterTeam('');
                    setFilterChannel('');
                  }}
                  sx={{ textTransform: 'none', height: 40 }}
                >
                  Clear
                </Button>
              </div>

              <Typography sx={{ fontSize: 12, color: 'var(--ink-2)', mb: 1 }}>
                {filteredRows.length} tickets
              </Typography>

              <TableContainer className="siq-table-wrap">
                <Table size="small" aria-label="Inbox tickets">
                  <TableHead className="siq-table-head">
                    <TableRow>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'num'} direction={sortBy === 'num' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('num')}>
                          Ticket
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'priN'} direction={sortBy === 'priN' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('priN')}>
                          Priority
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'stN'} direction={sortBy === 'stN' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('stN')}>
                          Status
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'cat'} direction={sortBy === 'cat' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('cat')}>
                          Category (AI)
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'team'} direction={sortBy === 'team' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('team')}>
                          Team
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'assignee'} direction={sortBy === 'assignee' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('assignee')}>
                          Assignee
                        </TableSortLabel>
                      </TableCell>
                      <TableCell>
                        <TableSortLabel active={sortBy === 'slaRem'} direction={sortBy === 'slaRem' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('slaRem')}>
                          SLA
                        </TableSortLabel>
                      </TableCell>
                      <TableCell align="right">
                        <TableSortLabel active={sortBy === 'upd'} direction={sortBy === 'upd' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('upd')}>
                          Updated
                        </TableSortLabel>
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody className="siq-table-body">
                    {visibleRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} sx={{ textAlign: 'center', py: 4, color: 'var(--ink-2)' }}>
                          No tickets in this queue. Nice work.
                        </TableCell>
                      </TableRow>
                    ) : (
                      visibleRows.map((row) => (
                        <TableRow
                          key={row.id}
                          className="is-click"
                          tabIndex={0}
                          onClick={() => {
                            setSelectedTicketId(row.id);
                            window.scrollTo(0, 0);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedTicketId(row.id);
                              window.scrollTo(0, 0);
                            }
                          }}
                        >
                          <TableCell>
                            <div>
                              <span className="siq-mono" style={{ color: 'var(--ink-2)', marginRight: 6 }}>
                                {row.num}
                              </span>
                              <b>{row.subject}</b>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                              {row.cust} · {row.ch}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Pill label={`${row.pri} ${PRI_NAME[row.pri]}`} style={PRI_STYLE[row.pri]} />
                          </TableCell>
                          <TableCell>
                            <Pill label={row.status} style={STATUS_STYLE[row.status]} />
                          </TableCell>
                          <TableCell>
                            {row.cat}
                            <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>confidence {row.conf.toFixed(2)}</div>
                          </TableCell>
                          <TableCell>
                            {row.team || <span style={{ color: 'var(--warn)', fontWeight: 600 }}>Needs triage</span>}
                          </TableCell>
                          <TableCell>
                            {row.assignee || <span style={{ color: 'var(--ink-2)' }}>Unassigned</span>}
                          </TableCell>
                          <TableCell>
                            <Pill label={row.sla} style={SLA_STYLE[row.sla]} />
                            <div style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 2 }}>{row.slaTxt}</div>
                          </TableCell>
                          <TableCell className="siq-num">{formatAgo(row.upd)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                <div className="siq-pg">
                  <span>Rows per page</span>
                  <Select
                    size="small"
                    value={rowsPerPage}
                    onChange={(e) => setRowsPerPage(Number(e.target.value))}
                    sx={{ height: 28, fontSize: 13 }}
                  >
                    {[10, 25, 50].map((n) => (
                      <MenuItem key={n} value={n}>
                        {n}
                      </MenuItem>
                    ))}
                  </Select>
                  <span>
                    {filteredRows.length ? safePage * rowsPerPage + 1 : 0}–
                    {Math.min(filteredRows.length, safePage * rowsPerPage + rowsPerPage)} of {filteredRows.length}
                  </span>
                  <IconButton
                    size="small"
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeftIcon fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    disabled={safePage + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    aria-label="Next page"
                  >
                    <ChevronRightIcon fontSize="small" />
                  </IconButton>
                </div>
              </TableContainer>
            </>
          ) : (
            /* ================= TICKET WORKSPACE VIEW ================= */
            (() => {
              const t = selectedTicket;
              const s = getSla(t);
              const comp = getComposer(t.id);
              const draft = drafts[t.id];
              const teamMembers = AGENTS.filter((a) => !t.team || a.team === t.team);
              const otherTickets = tickets.filter((x) => x.cust.id === t.cust.id && x.id !== t.id);

              return (
                <>
                  <div className="siq-ph">
                    <div>
                      <h2>{t.subject}</h2>
                      <p className="siq-sub">
                        <button type="button" className="siq-link-btn" onClick={() => setSelectedTicketId(null)}>
                          ← {(queues.find((q) => q.key === queue) ?? queues[0]).label}
                        </button>
                        <span className="siq-mono">{t.num}</span>
                        <span>
                          · {t.cust.name} · via {t.ch} · created {formatAgo(t.age)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="siq-bar">
                    <label className="siq-fld">
                      <span>Status</span>
                      <Select
                        size="small"
                        value={t.status}
                        onChange={(e) => {
                          const v = e.target.value as TicketStatus;
                          updateTicket(
                            t.id,
                            (prev) => ({
                              ...prev,
                              status: v,
                              events: [...prev.events, { at: 0, txt: `Status set to ${v} by ${ME.name}` }],
                            }),
                            'Ticket updated.'
                          );
                        }}
                        sx={{ minWidth: 135, backgroundColor: 'var(--surface)' }}
                      >
                        {STATUSES.map((st) => (
                          <MenuItem key={st} value={st}>
                            {st}
                          </MenuItem>
                        ))}
                      </Select>
                    </label>

                    <label className="siq-fld">
                      <span>Priority</span>
                      <Select
                        size="small"
                        value={t.pri}
                        onChange={(e) => {
                          const v = e.target.value as Priority;
                          updateTicket(
                            t.id,
                            (prev) => ({
                              ...prev,
                              pri: v,
                              events: [...prev.events, { at: 0, txt: `Priority changed to ${v} by ${ME.name}` }],
                            }),
                            'Ticket updated.'
                          );
                        }}
                        sx={{ minWidth: 135, backgroundColor: 'var(--surface)' }}
                      >
                        {PRIORITIES.map((p) => (
                          <MenuItem key={p} value={p}>
                            {p} {PRI_NAME[p]}
                          </MenuItem>
                        ))}
                      </Select>
                    </label>

                    <label className="siq-fld">
                      <span>Assignee</span>
                      <Select
                        size="small"
                        displayEmpty
                        value={t.assignee != null ? String(t.assignee) : ''}
                        onChange={(e) => {
                          const raw = String(e.target.value);
                          const val = raw === '' ? null : Number(raw);
                          updateTicket(
                            t.id,
                            (prev) => ({
                              ...prev,
                              assignee: val,
                              events: [
                                ...prev.events,
                                {
                                  at: 0,
                                  txt: val ? `Assigned to ${getAgent(val)?.name} by ${ME.name}` : `Unassigned by ${ME.name}`,
                                },
                              ],
                            }),
                            'Ticket updated.'
                          );
                        }}
                        sx={{ minWidth: 165, backgroundColor: 'var(--surface)' }}
                      >
                        <MenuItem value="">Unassigned</MenuItem>
                        {teamMembers.map((a) => (
                          <MenuItem key={a.id} value={String(a.id)}>
                            {a.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </label>

                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', pb: 0.5 }}>
                      <Pill label={`${t.pri} ${PRI_NAME[t.pri]}`} style={PRI_STYLE[t.pri]} />
                      <Pill label={t.status} style={STATUS_STYLE[t.status]} />
                      <Pill label={t.sent} style={SENT_STYLE[t.sent]} />
                    </Box>
                  </div>

                  <div className="siq-ws">
                    {/* Left: Composer + Thread */}
                    <div>
                      <section className="siq-card">
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mb: 1.5 }}>
                          <div className="siq-seg" role="tablist">
                            <button
                              type="button"
                              role="tab"
                              className={comp.mode === 'reply' ? 'is-active' : ''}
                              onClick={() => setComposer(t.id, { mode: 'reply' })}
                            >
                              Reply to customer
                            </button>
                            <button
                              type="button"
                              role="tab"
                              className={comp.mode === 'note' ? 'is-active' : ''}
                              onClick={() => setComposer(t.id, { mode: 'note' })}
                            >
                              Internal note
                            </button>
                          </div>
                          <Box sx={{ flex: 1 }} />
                          {comp.mode === 'reply' && (
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />}
                              onClick={() => generateAiDraft(t, 'Friendly')}
                              sx={{ textTransform: 'none' }}
                            >
                              Draft with AI
                            </Button>
                          )}
                        </Box>

                        {draft?.state === 'loading' && (
                          <div className="siq-ai-box">
                            <span className="siq-ai-tag">
                              <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
                              Searching the knowledge base and drafting
                              <span className="siq-dots">
                                <i />
                                <i />
                                <i />
                              </span>
                            </span>
                          </div>
                        )}

                        {draft?.state === 'none' && (
                          <div className="siq-ai-box">
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                              <span className="siq-ai-tag">
                                <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
                                No grounded answer
                              </span>
                              <Button
                                size="small"
                                onClick={() =>
                                  setDrafts((prev) => {
                                    const copy = { ...prev };
                                    delete copy[t.id];
                                    return copy;
                                  })
                                }
                                sx={{ textTransform: 'none' }}
                              >
                                Dismiss
                              </Button>
                            </Box>
                            <Typography sx={{ my: 1, fontSize: 13.5 }}>
                              No published article matched this ticket above the {AI_REL_THRESHOLD.toFixed(2)} relevance threshold, so SupportIQ did not write a reply. Answer this one yourself.
                            </Typography>
                            <Button
                              variant="outlined"
                              size="small"
                              onClick={() => {
                                setDrafts((prev) => {
                                  const copy = { ...prev };
                                  delete copy[t.id];
                                  return copy;
                                });
                                setToastMsg('Flagged. It now appears under Knowledge gaps.');
                              }}
                              sx={{ textTransform: 'none' }}
                            >
                              Flag as a knowledge-base gap
                            </Button>
                          </div>
                        )}

                        {draft?.state === 'ready' && draft.srcs && (
                          <div className="siq-ai-box">
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                              <span className="siq-ai-tag">
                                <AutoAwesomeOutlinedIcon sx={{ fontSize: 15 }} />
                                AI draft · grounded in {draft.srcs.length} article{draft.srcs.length > 1 ? 's' : ''}
                              </span>
                              <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                                prompt v3 · {((draft.ms ?? 1500) / 1000).toFixed(1)}s · {draft.tokens} tokens
                              </span>
                              <Box sx={{ flex: 1 }} />
                              <div className="siq-seg" role="group" aria-label="Tone">
                                {(['Friendly', 'Formal', 'Shorter'] as DraftTone[]).map((tone) => (
                                  <button
                                    key={tone}
                                    type="button"
                                    className={draft.tone === tone ? 'is-active' : ''}
                                    onClick={() =>
                                      setDrafts((prev) => ({
                                        ...prev,
                                        [t.id]: {
                                          ...draft,
                                          tone,
                                          text: buildDraftText(t, draft.srcs!, tone),
                                        },
                                      }))
                                    }
                                  >
                                    {tone}
                                  </button>
                                ))}
                              </div>
                            </Box>

                            <div className="siq-draft-preview">{draft.text}</div>

                            <div className="siq-srcs">
                              <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>Sources</span>
                              {draft.srcs.map((x) => (
                                <button key={x.a.id} type="button" className="siq-src-btn" onClick={() => setPreviewArticle(x.a)}>
                                  {x.a.title}
                                  <b className="siq-mono" style={{ color: 'var(--ink-2)' }}>
                                    {x.score.toFixed(2)}
                                  </b>
                                </button>
                              ))}
                            </div>

                            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                              <Button
                                variant="contained"
                                size="small"
                                onClick={() => {
                                  setComposer(t.id, { text: draft.text ?? '' });
                                  setDrafts((prev) => ({
                                    ...prev,
                                    [t.id]: { ...draft, used: true, state: 'used' },
                                  }));
                                }}
                                sx={{ textTransform: 'none' }}
                              >
                                Use this draft
                              </Button>
                              <Button
                                variant="outlined"
                                size="small"
                                onClick={() => generateAiDraft(t, draft.tone ?? 'Friendly')}
                                sx={{ textTransform: 'none' }}
                              >
                                Regenerate
                              </Button>
                              <Button
                                variant="outlined"
                                color="error"
                                size="small"
                                onClick={() => {
                                  setDrafts((prev) => {
                                    const copy = { ...prev };
                                    delete copy[t.id];
                                    return copy;
                                  });
                                  setToastMsg('Draft rejected. Thanks, that feedback improves the prompts.');
                                }}
                                sx={{ textTransform: 'none' }}
                              >
                                Reject
                              </Button>
                              <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>
                                Nothing is sent until you press Send. Personal details were masked before the AI call.
                              </span>
                            </Box>
                          </div>
                        )}

                        <TextField
                          multiline
                          minRows={6}
                          fullWidth
                          value={comp.text}
                          onChange={(e) => setComposer(t.id, { text: e.target.value })}
                          placeholder={comp.mode === 'note' ? 'Add a note only your team can see' : `Write a reply to ${t.cust.first}`}
                          aria-label="Message"
                        />

                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 1.5, mt: 1.5 }}>
                          {comp.mode === 'reply' && (
                            <label className="siq-fld">
                              <span>Then set status to</span>
                              <Select
                                size="small"
                                value={comp.next}
                                onChange={(e) => setComposer(t.id, { next: e.target.value as 'Pending' | 'Open' | 'Resolved' })}
                                sx={{ minWidth: 130, backgroundColor: 'var(--surface)' }}
                              >
                                {(['Pending', 'Open', 'Resolved'] as const).map((st) => (
                                  <MenuItem key={st} value={st}>
                                    {st}
                                  </MenuItem>
                                ))}
                              </Select>
                            </label>
                          )}
                          <Box sx={{ flex: 1 }} />
                          <Button variant="contained" onClick={() => handleSendMessage(t)} sx={{ textTransform: 'none' }}>
                            {comp.mode === 'note' ? 'Add note' : 'Send reply'}
                          </Button>
                        </Box>
                      </section>

                      <div className="siq-thread">
                        {[...t.msgs]
                          .sort((a, b) => b.at - a.at)
                          .map((m, idx) => (
                            <article
                              key={idx}
                              className={`siq-msg ${m.who === 'agent' ? 'is-agent' : m.who === 'note' ? 'is-note' : ''}`}
                            >
                              <div className="siq-msg-h">
                                <span>
                                  <b>{m.name}</b> · {m.who === 'customer' ? 'Customer' : m.who === 'note' ? 'Internal note' : 'Agent reply'}
                                </span>
                                <span>{formatAgo(m.at)}</span>
                              </div>
                              <p>{m.body}</p>
                            </article>
                          ))}
                      </div>
                    </div>

                    {/* Right Sidebar: SLA, AI Triage, Customer, Activity */}
                    <aside className="siq-side">
                      <section className="siq-card">
                        <h3>SLA</h3>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <span
                            className="siq-big"
                            style={{
                              color: s.state === 'Breached' ? 'var(--bad)' : s.state === 'At risk' ? 'var(--warn)' : 'var(--ink)',
                            }}
                          >
                            {s.rem == null ? s.state : s.txt}
                          </span>
                          <Pill label={s.state} style={SLA_STYLE[s.state]} />
                        </Box>
                        {s.target ? (
                          <>
                            <p style={{ fontSize: 12, color: 'var(--ink-2)', margin: '6px 0 0' }}>
                              {s.kind} target {formatDur(s.target)} for {t.pri}
                            </p>
                            <div className="siq-meter">
                              <i
                                style={{
                                  width: `${Math.max(0, Math.min(100, ((s.rem ?? 0) / s.target) * 100))}%`,
                                  backgroundColor: SLA_STYLE[s.state].color,
                                }}
                              />
                            </div>
                          </>
                        ) : (
                          <p style={{ fontSize: 12, color: 'var(--ink-2)', margin: '6px 0 0' }}>{s.txt}</p>
                        )}
                      </section>

                      <section className="siq-card">
                        <h3>AI triage</h3>
                        <div className="siq-conf">
                          <span>Confidence</span>
                          <div className="siq-meter" style={{ marginTop: 0 }}>
                            <i
                              style={{
                                width: `${t.conf * 100}%`,
                                backgroundColor: t.conf >= AI_CONF_THRESHOLD ? 'var(--primary)' : 'var(--warn)',
                              }}
                            />
                          </div>
                          <span className="siq-num">{t.conf.toFixed(2)}</span>
                        </div>
                        <dl className="siq-kv" style={{ marginTop: 10 }}>
                          <dt>AI category</dt>
                          <dd>{t.aiCat.n}</dd>
                          <dt>AI team</dt>
                          <dd>{t.aiCat.team}</dd>
                          <dt>Sentiment</dt>
                          <dd>{t.sent}</dd>
                        </dl>
                        <div className="siq-bar" style={{ marginTop: 12, marginBottom: 0 }}>
                          <label className="siq-fld">
                            <span>Category</span>
                            <Select
                              size="small"
                              value={t.cat.k}
                              onChange={(e) => {
                                const c = getCat(e.target.value);
                                updateTicket(
                                  t.id,
                                  (prev) => ({
                                    ...prev,
                                    cat: c,
                                    override: prev.aiCat.k !== c.k || (Boolean(prev.team) && prev.team !== prev.aiCat.team),
                                    events: [...prev.events, { at: 0, txt: `Category changed from ${prev.cat.n} to ${c.n} by ${ME.name}` }],
                                  }),
                                  'Override saved as AI feedback.'
                                );
                              }}
                              sx={{ minWidth: 140, backgroundColor: 'var(--surface)' }}
                            >
                              {CATS.map((c) => (
                                <MenuItem key={c.k} value={c.k}>
                                  {c.n}
                                </MenuItem>
                              ))}
                            </Select>
                          </label>

                          <label className="siq-fld">
                            <span>Team</span>
                            <Select
                              size="small"
                              displayEmpty
                              value={t.team ?? ''}
                              onChange={(e) => {
                                const nextTeam = e.target.value || null;
                                updateTicket(
                                  t.id,
                                  (prev) => {
                                    const keepAssignee =
                                      prev.assignee && nextTeam && getAgent(prev.assignee)?.team === nextTeam ? prev.assignee : null;
                                    return {
                                      ...prev,
                                      team: nextTeam,
                                      assignee: keepAssignee,
                                      override: prev.aiCat.k !== prev.cat.k || (Boolean(nextTeam) && nextTeam !== prev.aiCat.team),
                                      events: [
                                        ...prev.events,
                                        {
                                          at: 0,
                                          txt: nextTeam ? `Routed to ${nextTeam} by ${ME.name}` : 'Moved to Needs triage',
                                        },
                                      ],
                                    };
                                  },
                                  'Override saved as AI feedback.'
                                );
                              }}
                              sx={{ minWidth: 140, backgroundColor: 'var(--surface)' }}
                            >
                              <MenuItem value="">Needs triage</MenuItem>
                              {TEAMS.map((team) => (
                                <MenuItem key={team} value={team}>
                                  {team}
                                </MenuItem>
                              ))}
                            </Select>
                          </label>
                        </div>
                        <p className="siq-card-f">
                          {t.override
                            ? 'Overridden by an agent. Overrides are saved as feedback for the evaluation set.'
                            : `Auto-route threshold ${AI_CONF_THRESHOLD.toFixed(2)}. Change a field to override.`}
                        </p>
                      </section>

                      <section className="siq-card">
                        <h3>Customer</h3>
                        <dl className="siq-kv">
                          <dt>Name</dt>
                          <dd>{t.cust.name}</dd>
                          <dt>Email</dt>
                          <dd className="siq-mono">{t.cust.email}</dd>
                          <dt>Plan</dt>
                          <dd>{t.cust.plan}</dd>
                          <dt>Customer since</dt>
                          <dd>{t.cust.since}</dd>
                        </dl>
                        {otherTickets.length > 0 && (
                          <>
                            <p style={{ fontSize: 12, color: 'var(--ink-2)', margin: '12px 0 0' }}>
                              Other tickets ({otherTickets.length})
                            </p>
                            <div className="siq-mini">
                              {otherTickets.slice(0, 4).map((x) => (
                                <button key={x.id} type="button" onClick={() => setSelectedTicketId(x.id)}>
                                  <span>{x.subject}</span>
                                  <Pill label={x.status} style={STATUS_STYLE[x.status]} />
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </section>

                      <section className="siq-card">
                        <h3>Activity</h3>
                        <ul className="siq-tl">
                          {[...t.events]
                            .sort((a, b) => a.at - b.at)
                            .map((ev, idx) => (
                              <li key={idx}>
                                {ev.txt}
                                <span>{formatAgo(ev.at)}</span>
                              </li>
                            ))}
                        </ul>
                      </section>
                    </aside>
                  </div>
                </>
              );
            })()
          )}
        </main>
      </div>

      {/* Knowledge Base Article Source Preview */}
      <Dialog open={Boolean(previewArticle)} onClose={() => setPreviewArticle(null)} maxWidth="sm" fullWidth>
        {previewArticle && (
          <>
            <DialogTitle>{previewArticle.title}</DialogTitle>
            <DialogContent dividers>
              <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                <Pill label={getCat(previewArticle.cat).n} style={{ color: '#1565C0', bg: 'rgba(21,101,192,0.14)' }} />
                <Pill
                  label={previewArticle.vis}
                  style={previewArticle.vis === 'Public' ? { color: '#0E8F63', bg: 'rgba(14,143,99,0.14)' } : { color: '#69717F', bg: 'rgba(105,113,127,0.14)' }}
                />
              </Box>
              {previewArticle.body.split('\n\n').map((para, i) => (
                <Typography key={i} sx={{ mb: 1.25, fontSize: 14.5, lineHeight: 1.6 }}>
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

      {/* CSV Fallback Copy Dialog */}
      <Dialog open={Boolean(csvFallback)} onClose={() => setCsvFallback(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Copy CSV</DialogTitle>
        <DialogContent dividers>
          <Typography sx={{ mb: 1, fontSize: 13, color: 'text.secondary' }}>Select all and copy.</Typography>
          <TextField multiline fullWidth minRows={8} value={csvFallback ?? ''} slotProps={{ input: { readOnly: true, sx: { fontFamily: 'var(--f-mono)', fontSize: 12 } } }} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCsvFallback(null)} variant="contained" size="small">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toastMsg)} autoHideDuration={3200} onClose={() => setToastMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setToastMsg(null)} variant="filled">
          {toastMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default InboxPage;

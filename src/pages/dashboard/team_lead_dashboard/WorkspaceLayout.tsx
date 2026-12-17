import React, { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Box,
  Button,
  ClickAwayListener,
  Drawer,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Snackbar,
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
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import './WorkspaceLayout.css';
import { useAuth } from '../../../auth/AuthProvider';
import { getUserName } from '../../../utils/userStorage';

type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type SlaState = 'On track' | 'At risk' | 'Breached' | 'Paused' | 'Met' | 'Missed';
type NavId =
  | 'dashboard'
  | 'inbox'
  | 'kb'
  | 'sla'
  | 'ai-quality'
  | 'tenant-management'
  | 'users'
  | 'teams'
  | 'settings';

interface HeaderTicketSummary {
  id: number;
  num: string;
  subject: string;
  custName: string;
  status: TicketStatus;
  pri: Priority;
  assignee: number | null;
  slaState: SlaState;
  upd: number;
}

interface NotificationItem {
  tid: number;
  txt: string;
  at: number;
  read: boolean;
}

const TENANT = 'ABC Retail';
const TEAM_LEAD_NAME = 'Priya Nair';
const TEAM_LEAD_ID = 1;
const OPEN_STATUSES: TicketStatus[] = ['New', 'Open', 'Pending'];
const POL: Record<Priority, { frt: number; res: number }> = {
  P1: { frt: 60, res: 480 },
  P2: { frt: 240, res: 1440 },
  P3: { frt: 480, res: 4320 },
  P4: { frt: 1440, res: 7200 },
};

function formatAgo(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

function generateHeaderData(): {
  tickets: HeaderTicketSummary[];
  notifs: NotificationItem[];
  myOpenCount: number;
  breachedCount: number;
} {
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

  const firstNames = [
    'Aditi', 'Karan', 'Neha', 'Vivek', 'Pooja', 'Imran', 'Sana', 'Rajesh', 'Lakshmi', 'Farhan',
    'Divya', 'Suresh', 'Anjali', 'Deepak', 'Kavya', 'Manish', 'Ritu', 'Abhishek', 'Nandini', 'Gaurav',
    'Shalini', 'Varun', 'Ishita', 'Tarun', 'Swati', 'Nikhil', 'Bhavna', 'Sameer', 'Prerna', 'Joseph',
  ];
  const lastNames = [
    'Kapoor', 'Reddy', 'Banerjee', 'Kulkarni', 'Fernandes', 'Khan', 'Chatterjee', 'Pillai',
    'Malhotra', 'Desai', 'Bhatt', 'Gill', 'Saxena', 'Thomas', 'Hegde', 'Mukherjee', 'Ahuja', 'Sharma',
  ];
  const customers: string[] = ['Rohan Sharma'];
  for (let i = 1; i < 70; i++) {
    customers.push(`${pick(firstNames)} ${pick(lastNames)}`);
  }

  const cats = [
    {
      team: 'Billing',
      subj: ['Charged twice for order #{o}', 'Refund not received after 7 days', 'GST number wrong on invoice for #{o}', 'UPI payment failed but money deducted'],
    },
    {
      team: 'Logistics',
      subj: ['Order #{o} stuck in transit', 'Package marked delivered but not received', 'Change delivery address for #{o}', 'Delivery delayed again for #{o}'],
    },
    {
      team: 'Customer care',
      subj: ['Return pickup not scheduled for #{o}', 'Item arrived damaged', 'Exchange for a different size', 'Is order #{o} still within the return window?'],
    },
    {
      team: 'Tech support',
      subj: ['Cannot log in after password reset', 'OTP not arriving on my phone', 'Please delete my account', 'Two accounts with the same email'],
    },
    {
      team: 'Tech support',
      subj: ['App crashes on the payment page', 'Coupon code not applying at checkout', 'Checkout very slow this week', 'Error 502 on order history page'],
    },
    {
      team: 'Customer care',
      subj: ['Is this charger compatible with my laptop?', 'Warranty terms for wireless earbuds', 'When will size M be back in stock?', 'Difference between Pro and Lite plans'],
    },
  ];

  const teamMembers: Record<string, number[]> = {
    'Customer care': [1, 2],
    Billing: [3, 4],
    Logistics: [5, 6],
    'Tech support': [7, 8],
  };

  const raw: {
    subject: string;
    custName: string;
    status: TicketStatus;
    pri: Priority;
    assignee: number | null;
    age: number;
    upd: number;
    slaState: SlaState;
  }[] = [];

  for (let i = 0; i < 150; i++) {
    const c = wpick(cats, [0.22, 0.24, 0.16, 0.14, 0.14, 0.1]);
    const j = Math.floor(rnd() * 4);
    const o = String(4100000 + Math.floor(rnd() * 899999));
    const custName = i < 4 ? customers[0] : customers[1 + Math.floor(rnd() * 69)];
    const r = rnd();
    const status: TicketStatus =
      i === 0 ? 'Resolved' : i === 1 ? 'Pending' : r < 0.11 ? 'New' : r < 0.4 ? 'Open' : r < 0.52 ? 'Pending' : r < 0.85 ? 'Resolved' : 'Closed';
    const pri = wpick<Priority>(['P1', 'P2', 'P3', 'P4'], [0.08, 0.24, 0.48, 0.2]);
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

    const conf = Math.round((0.52 + rnd() * 0.46) * 100) / 100;
    const aiCat = rnd() < 0.88 ? c : pick(cats);
    const auto = conf >= 0.75;
    wpick(['Email', 'Portal', 'Widget', 'API'], [0.45, 0.3, 0.15, 0.1]);
    const team = status === 'New' ? (auto ? aiCat.team : null) : c.team;
    let assignee: number | null = null;
    if (team && status !== 'New' && !(status === 'Open' && rnd() < 0.12)) {
      const m = teamMembers[team];
      assignee = team === 'Customer care' && rnd() < 0.55 ? TEAM_LEAD_ID : pick(m);
    }
    const frMin = status === 'New' ? null : Math.max(3, Math.round(Math.min(age * 0.7, pol.frt * (0.12 + rnd() * 1.0))));
    const msgTimes: number[] = [age];
    if (frMin != null) msgTimes.push(age - frMin);
    if (status === 'Pending' && frMin != null) msgTimes.push(Math.round((age - frMin) / 2));
    if (status === 'Open' && frMin != null && rnd() < 0.5) msgTimes.push(Math.round((age - frMin) * 0.6));
    if ((status === 'Resolved' || status === 'Closed') && frMin != null) msgTimes.push(Math.max(1, Math.round((age - frMin) * 0.3)));

    const missed = (status === 'Resolved' || status === 'Closed') && rnd() < 0.07;
    if (status === 'Resolved' || status === 'Closed') rnd();

    let slaState: SlaState = 'On track';
    if (status === 'Resolved' || status === 'Closed') slaState = missed ? 'Missed' : 'Met';
    else if (status === 'Pending') slaState = 'Paused';
    else {
      const target = frMin == null ? pol.frt : pol.res;
      const rem = target - age;
      slaState = rem < 0 ? 'Breached' : rem < target * 0.25 ? 'At risk' : 'On track';
    }

    raw.push({
      subject: c.subj[j].replace('{o}', o),
      custName,
      status,
      pri,
      assignee,
      age,
      upd: Math.min(...msgTimes),
      slaState,
    });
  }

  raw.sort((a, b) => b.age - a.age);
  const tickets: HeaderTicketSummary[] = raw.map((t, i) => ({
    id: i,
    num: `SIQ-${10300 + i}`,
    subject: t.subject,
    custName: t.custName,
    status: t.status,
    pri: t.pri,
    assignee: t.assignee,
    slaState: t.slaState,
    upd: t.upd,
  }));

  const open = tickets.filter((t) => OPEN_STATUSES.includes(t.status));
  const notifs = open
    .filter((t) => t.pri === 'P1' || t.slaState === 'Breached')
    .slice(-5)
    .reverse()
    .map((t) => ({
      tid: t.id,
      txt: `${t.num} ${t.slaState === 'Breached' ? 'breached its SLA' : 'is urgent'}: ${t.subject}`,
      at: t.upd,
      read: false,
    }));

  return {
    tickets,
    notifs,
    myOpenCount: open.filter((t) => t.assignee === TEAM_LEAD_ID).length,
    breachedCount: open.filter((t) => t.slaState === 'Breached').length,
  };
}

const WorkspaceLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const headerData = useMemo(() => generateHeaderData(), []);
  const [notifs, setNotifs] = useState<NotificationItem[]>(headerData.notifs);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifAnchor, setNotifAnchor] = useState<HTMLElement | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeNav: NavId = useMemo(() => {
    if (location.pathname.startsWith('/inbox')) return 'inbox';
    if (location.pathname.startsWith('/knowledge_base')) return 'kb';
    if (location.pathname.startsWith('/sla')) return 'sla';
    if (location.pathname.startsWith('/ai_quality')) return 'ai-quality';
    if (location.pathname.startsWith('/tenant_management')) return 'tenant-management';
    if (location.pathname.startsWith('/users')) return 'users';
    if (location.pathname.startsWith('/teams')) return 'teams';
    if (location.pathname.startsWith('/settings')) return 'settings';
    return 'dashboard';
  }, [location.pathname]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return headerData.tickets
      .filter((t) => `${t.num} ${t.subject} ${t.custName}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [searchQuery, headerData.tickets]);

  const unreadNotifs = notifs.filter((n) => !n.read).length;

  const navItems: { id: NavId; label: string; path?: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', path: '/dashboard', icon: <DashboardOutlinedIcon fontSize="small" /> },
    { id: 'inbox', label: 'Inbox', path: '/inbox', icon: <InboxOutlinedIcon fontSize="small" />, count: headerData.myOpenCount },
    { id: 'kb', label: 'Knowledge base', path: '/knowledge_base', icon: <MenuBookOutlinedIcon fontSize="small" /> },
    { id: 'sla', label: 'SLA monitor',path: "/sla_monitoring", icon: <AccessTimeOutlinedIcon fontSize="small" />, count: headerData.breachedCount },
    { id: 'ai-quality', label: 'AI quality',path: "/ai_quality", icon: <AutoAwesomeOutlinedIcon fontSize="small" /> },
    { id: 'tenant-management', label: 'Tenant Management', path: '/tenant_management', icon: <BusinessOutlinedIcon fontSize="small" /> },
    { id: 'users', label: 'Users', path: '/users', icon: <PeopleOutlinedIcon fontSize="small" /> },
    { id: 'teams', label: 'Teams', path: '/teams', icon: <GroupsOutlinedIcon fontSize="small" /> },
    { id: 'settings',path:"/settings", label: 'Settings', icon: <SettingsOutlinedIcon fontSize="small" /> },
  ];

  const handleNavClick = (item: { id: NavId; label: string; path?: string }) => {
  setMobileNavOpen(false);

  if (item.path) {
    if (item.id === 'inbox') {
      navigate(item.path, {
        state: { resetTicket: Date.now() },
      });
    } else {
      navigate(item.path);
    }

    window.scrollTo(0, 0);
  } else {
    setToastMsg(`${item.label} page is coming soon.`);
  }
};

  const openTicketInInbox = (ticketId: number) => {
    navigate('/inbox', { state: { ticketId, ts: Date.now() } });
    window.scrollTo(0, 0);
  };

  const handleNotifClick = (index: number) => {
    const item = notifs[index];
    setNotifs((prev) => prev.map((n, i) => (i === index ? { ...n, read: true } : n)));
    setNotifAnchor(null);
    openTicketInInbox(item.tid);
  };

  const renderRail = () => (
    <>
      {navItems.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`siq-rail-item ${activeNav === item.id ? 'is-active' : ''}`}
          aria-current={activeNav === item.id ? 'page' : undefined}
          onClick={() => handleNavClick(item)}
        >
          <span className="siq-rail-icon">{item.icon}</span>
          <span>{item.label}</span>
          {item.count ? <span className="siq-rail-cnt">{item.count}</span> : null}
        </button>
      ))}
      <p className="siq-rail-foot">
        SupportIQ Team Lead Workspace · Sample data connected for preview.
      </p>
    </>
  );

  return (
    <Box className="siq-app">
      {/* Fixed Sticky Navbar */}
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
                    openTicketInInbox(searchResults[0].id);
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
                          openTicketInInbox(t.id);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                      >
                        <span>
                          {t.subject}
                          <br />
                          <span style={{ fontSize: 12, color: 'var(--ink-2)' }}>{t.custName}</span>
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
            <span>{getUserName()}</span>
          </div>

          <Button variant="outlined" size="small" onClick={() => logout()} sx={{ textTransform: 'none', height: 36 }}>
            Logout
          </Button>
        </div>
      </header>

      {/* Mobile Sidebar Drawer */}
      <Drawer
        anchor="left"
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        slotProps={{ paper: { sx: { width: 248, p: 1.5, background: 'var(--surface)', color: 'var(--ink)' } } }}
      >
        <nav aria-label="Main mobile navigation">{renderRail()}</nav>
      </Drawer>

      {/* Fixed Desktop Sidebar + Dynamic Route Content */}
      <div className="siq-shell">
        <nav className="siq-rail siq-rail-desktop" aria-label="Main">
          {renderRail()}
        </nav>

        <main className="siq-main">
          <Outlet />
        </main>
      </div>

      <Snackbar open={Boolean(toastMsg)} autoHideDuration={3000} onClose={() => setToastMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setToastMsg(null)} variant="filled">
          {toastMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default WorkspaceLayout;

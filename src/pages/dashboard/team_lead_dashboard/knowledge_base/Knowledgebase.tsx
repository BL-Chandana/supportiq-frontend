
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import './Knowledgebase.css';
import { createArticle, getArticles, KnowledgeBaseSearchResult, searchArticles, updateArticle } from '../../../../services/articles/articleService';
import { Article } from '../../../../types/article';
import { getRelativeTime } from '../../../../utils/dateUtils';

/* =====================================================================
   Types & Reference Data
   ===================================================================== */
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type TicketStatus = 'New' | 'Open' | 'Pending' | 'Resolved' | 'Closed';
type ArticleVisibility = 'PUBLIC' | 'INTERNAL';
type ArticleStatus = 'PUBLISHED' | 'DRAFT'| 'ARCHIVED';
type KbSortKey = 'title' | 'visibility' | 'status' ;

interface Category {
  k: string;
  n: string;
  subj: string[];
}

interface TicketSummary {
  subject: string;
  catKey: string;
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

const PRIORITIES: Priority[] = ['P1', 'P2', 'P3', 'P4'];
const POL: Record<Priority, { frt: number; res: number }> = {
  P1: { frt: 60, res: 480 },
  P2: { frt: 240, res: 1440 },
  P3: { frt: 480, res: 4320 },
  P4: { frt: 1440, res: 7200 },
};
//const AI_REL_THRESHOLD = 0.5;

const CATS: Category[] = [
  {
    k: 'Billing & payments',
    n: 'Billing & payments',
    subj: ['Charged twice for order #{o}', 'Refund not received after 7 days', 'GST number wrong on invoice for #{o}', 'UPI payment failed but money deducted'],
  },
  {
    k: 'Orders & delivery',
    n: 'Orders & delivery',
    subj: ['Order #{o} stuck in transit', 'Package marked delivered but not received', 'Change delivery address for #{o}', 'Delivery delayed again for #{o}'],
  },
  {
    k: 'Returns & refunds',
    n: 'Returns & refunds',
    subj: ['Return pickup not scheduled for #{o}', 'Item arrived damaged', 'Exchange for a different size', 'Is order #{o} still within the return window?'],
  },
  {
    k: 'Account & login',
    n: 'Account & login',
    subj: ['Cannot log in after password reset', 'OTP not arriving on my phone', 'Please delete my account', 'Two accounts with the same email'],
  },
  {
    k: 'Website & app issues',
    n: 'Website & app issues',
    subj: ['App crashes on the payment page', 'Coupon code not applying at checkout', 'Checkout very slow this week', 'Error 502 on order history page'],
  },
  {
    k: 'Product questions',
    n: 'Product questions',
    subj: ['Is this charger compatible with my laptop?', 'Warranty terms for wireless earbuds', 'When will size M be back in stock?', 'Difference between Pro and Lite plans'],
  },
];
const findCategory = (value: string) => {
  const normalized = value.trim().toLowerCase();
  return CATS.find((c) => c.k.toLowerCase() === normalized || c.n.toLowerCase() === normalized);
};

const getCategoryLabel = (value: string) => {
  const match = findCategory(value);
  return match ? match.n : value || 'Uncategorized';
};

const isPublishedStatus = (status: string) => status.trim().toUpperCase() === 'PUBLISHED';
const isPublicVisibility = (visibility: string) => visibility.trim().toUpperCase() === 'PUBLIC';

const normalizeVisibility = (visibility: string): ArticleVisibility => {
  const upper = visibility.trim().toUpperCase();
  if (upper === 'INTERNAL') return 'INTERNAL';
  return 'PUBLIC';
};

const formatEnumLabel = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return '—';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

const formatUpdatedAt = (dateString?: string | null) => {
  if (!dateString) return 'recently';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return 'recently';
  return getRelativeTime(dateString);
};

// const STOP = new Set(
//   'a an the is are was were be to of for on in at my me i it this that and or but with from your you we our can do does did not no have has how what when why will would should please hi hello order still just also any its they them there yesterday today'.split(
//     ' '
//   )
// );
// const extractWords = (s: string) =>
//   s
//     .toLowerCase()
//     .replace(/#?\d+/g, ' ')
//     .split(/[^a-z]+/)
//     .filter((w) => w.length > 2 && !STOP.has(w));
// const stemWord = (w: string) => w.replace(/(ing|ed|es|s)$/, '');

// function retrieveKb(query: string, articles: Article[]) {
//   const qs = [...new Set(extractWords(query).map(stemWord))];
//   if (!qs.length) return [];
//   return articles
//     .map((a) => {
//       const tw = new Set(extractWords(a.title ?? '').map(stemWord));
//       const bw = new Set(extractWords(a.bodyMd ?? '').map(stemWord));
//       let m = 0;
//       qs.forEach((w) => {
//         if (tw.has(w)) m += 2;
//         else if (bw.has(w)) m += 1;
//       });
//       const score = m ? Math.round((0.3 + 0.66 * (1 - Math.exp(-m / 3))) * 100) / 100 : 0;
//       return { a, score };
//     })
//     .filter((x) => x.score > 0)
//     .sort((x, y) => y.score - x.score);
// }

 
function generateSampleTicketSummaries(): TicketSummary[] {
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

  for (let i = 1; i < 70; i++) {
    rnd();
    rnd();
    wpick(['Free', 'Plus', 'Business'], [0.5, 0.35, 0.15]);
    rnd();
  }

  const tickets: TicketSummary[] = [];
  for (let i = 0; i < 150; i++) {
    const c = wpick(CATS, [0.22, 0.24, 0.16, 0.14, 0.14, 0.1]);
    const j = Math.floor(rnd() * 4);
    const orderNum = String(4100000 + Math.floor(rnd() * 899999));
    if (i >= 4) rnd();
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

    rnd();
    const aiCat = rnd() < 0.88 ? c : pick(CATS);
    wpick(['Email', 'Portal', 'Widget', 'API'], [0.45, 0.3, 0.15, 0.1]);
    const finalCat = status === 'New' ? aiCat : c;
    if (status !== 'New' && !(status === 'Open' && rnd() < 0.12)) rnd();
    const frMin = status === 'New' ? null : Math.max(3, Math.round(Math.min(age * 0.7, pol.frt * (0.12 + rnd() * 1.0))));
    if (status === 'Open' && frMin != null) rnd();
    if (status === 'Resolved' || status === 'Closed') {
      rnd();
      if (rnd() < 0.55) wpick([1, 2, 3, 4, 5], [0.04, 0.06, 0.12, 0.33, 0.45]);
    }

    tickets.push({
      subject: c.subj[j].replace('{o}', orderNum),
      catKey: finalCat.k,
    });
  }

  return tickets;
}

const Pill: React.FC<{ label: string; color: string; bg: string }> = ({ label, color, bg }) => (
  <span className="siq-pill" style={{ color, backgroundColor: bg }}>
    {label}
  </span>
);

const KnowledgebasePage: React.FC = () => {
  const ticketSummaries = useMemo(() => generateSampleTicketSummaries(), []);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | 'new' | null>(null);
  const [edTitle, setEdTitle] = useState('');
  const [edCat, setEdCat] = useState('');
  const [edVis, setEdVis] = useState<ArticleVisibility>('PUBLIC');
  const [edBody, setEdBody] = useState('');
  const [testQuery, setTestQuery] = useState('refund has not reached my account');
  const [retrievalResults, setRetrievalResults] = useState<KnowledgeBaseSearchResult[]>([])
const [retrievalThreshold, setRetrievalThreshold] = useState(0.5)
const [retrievalLoading, setRetrievalLoading] = useState(false)
const [retrievalError, setRetrievalError] = useState('')
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [sortBy, setSortBy] = useState<KbSortKey>('title');
  const [sortAsc, setSortAsc] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastSeverity, setToastSeverity] = useState<'success' | 'error' | 'info'>('info');
  const titleInputRef = useRef<HTMLInputElement | null>(null);


  const showToast = useCallback((message: string, severity: 'success' | 'error' | 'info' = 'info') => {
    setToastSeverity(severity);
    setToastMsg(message);
  }, []);

  const fetchArticles = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const response = await getArticles();
      setArticles(Array.isArray(response?.content) ? response.content : []);
    } catch (error) {
      console.error('Failed to fetch articles:', error);
      const message = error instanceof Error ? error.message : 'Failed to load articles.';
      setFetchError(message);
      showToast('Failed to load articles.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const publishedArticles = useMemo(() => articles.filter((a) => isPublishedStatus(a.status)), [articles]);

  const kbMetrics = useMemo(() => {
    const chunks = publishedArticles.reduce((sum, a) => sum + Math.max(1, Math.ceil((a.bodyMd ?? '').length / 380)), 0);
    // const totalCitations = articles.reduce((sum, a) => sum + a.cited, 0);
    return {
      publishedCount: publishedArticles.length,
      draftCount: articles.length - publishedArticles.length,
      chunks,
      // totalCitations,
    };
  }, [articles, publishedArticles]);

  const gaps = useMemo(
    () => [
      {
        topic: 'Product compatibility, stock and warranty',
        n: ticketSummaries.filter((t) => t.catKey === 'product').length,
        title: 'Product compatibility and warranty: what we can confirm',
      },
      {
        topic: 'Membership plans (Pro vs Lite)',
        n: ticketSummaries.filter((t) => /Pro and Lite/.test(t.subject)).length,
        title: 'Pro and Lite membership plans compared',
      },
    ],
    [ticketSummaries]
  );

  const sortedArticles = useMemo(() => {
    const dir = sortAsc ? 1 : -1;
    return [...articles].sort((a, b) => {
      const x = (a[sortBy] ?? '').toString().toLowerCase();
      const y = (b[sortBy] ?? '').toString().toLowerCase();
      if (x === y) return 0;
      if (!x) return 1;
      if (!y) return -1;
      return (x < y ? -1 : 1) * dir;
    });
  }, [articles, sortBy, sortAsc]);

  //const retrievalResults = useMemo(() => retrieveKb(testQuery, publishedArticles), [testQuery, publishedArticles]);
  const handleTestRetrieval = async () => {
  if (!testQuery.trim()) {
    setRetrievalResults([])
    setRetrievalError('Please enter a search query.')
    return
  }

  try {
    setRetrievalLoading(true)
    setRetrievalError('')

    const response = await searchArticles(testQuery.trim())

    setRetrievalResults(response.results)
    setRetrievalThreshold(response.threshold)
  } catch (error) {
    console.error('Test retrieval failed:', error)
    setRetrievalError(
      error instanceof Error ? error.message : 'Failed to retrieve articles.'
    )
    setRetrievalResults([])
  } finally {
    setRetrievalLoading(false)
  }
}

  const handleSort = (key: KbSortKey) => {
    if (sortBy === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortBy(key);
      setSortAsc(true);
    }
  };

  const openEditorForArticle = (article: Article) => {
    setSelectedArticleId(article.id);
    setEdTitle(article.title ?? '');
    setEdCat(getCategoryLabel(article.category ?? ''));
    setEdVis(normalizeVisibility(article.visibility ?? 'PUBLIC'));
    setEdBody(article.bodyMd ?? '');
  };

  const openNewArticleEditor = (presetTitle = '', presetCategory = '') => {
    setSelectedArticleId('new');
    setEdTitle(presetTitle);
    setEdCat(presetCategory);
    setEdVis('PUBLIC');
    setEdBody('');
    window.setTimeout(() => titleInputRef.current?.focus(), 0);
  };

  const handleStoreArticle = async (status: ArticleStatus) => {
    const title = edTitle.trim();
    const bodyMd = edBody.trim();

    if (!title || !bodyMd) {
      showToast('Add a title and body first.', 'error');
      return;
    }

    if (selectedArticleId === null) {
      showToast('Open the article editor before saving.', 'error');
      return;
    }

    const articleData = {
      title,
      bodyMd,
      category: edCat,
      visibility: edVis,
     status: status,
    };

    try {
      setSaving(true);

      if (selectedArticleId === 'new') {
        // Publish and Save draft both create the article with the selected status.
        const createdArticle = await createArticle(articleData);
        setArticles((prev) => [createdArticle, ...prev.filter((a) => a.id !== createdArticle.id)]);
        setSelectedArticleId(createdArticle.id);
        showToast(
          status === 'PUBLISHED' ? 'Article published successfully.' : 'Article saved as draft.',
          'success'
        );
      } else {
        const updatedArticle = await updateArticle(selectedArticleId, articleData);
        setArticles((prev) =>
          prev.map((article) => article.id === updatedArticle.id ? updatedArticle : article)
        );
        showToast(
          status === 'PUBLISHED' ? 'Article published successfully.' : 'Article saved as draft.',
          'success'
        );
      }

      await fetchArticles();
    } catch (error) {
      console.error('Error saving article:', error);
      const message = error instanceof Error ? error.message : 'Unable to save article. Please try again.';
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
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

        {/* <div className="siq-kpi">
          <span className="siq-kpi-label">Citations (14d)</span>
          <b className="siq-kpi-value">{kbMetrics.totalCitations}</b>
          <span className="siq-kpi-sub">in accepted or edited drafts</span>
        </div> */}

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
                  <TableSortLabel active={sortBy === 'visibility'} direction={sortBy === 'visibility' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('visibility')}>
                    Visibility
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel active={sortBy === 'status'} direction={sortBy === 'status' && !sortAsc ? 'desc' : 'asc'} onClick={() => handleSort('status')}>
                    Status
                  </TableSortLabel>
                </TableCell>
                {/* <TableCell align="right">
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
                </TableCell> */}
              </TableRow>
            </TableHead>

            <TableBody className="siq-table-body">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} sx={{ textAlign: 'center', py: 4 }}>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, color: 'var(--ink-2)' }}>
                      <CircularProgress size={18} />
                      <span>Loading articles...</span>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : fetchError ? (
                <TableRow>
                  <TableCell colSpan={3} sx={{ py: 2 }}>
                    <Alert
                      severity="error"
                      action={
                        <Button color="inherit" size="small" onClick={fetchArticles}>
                          Retry
                        </Button>
                      }
                    >
                      {fetchError}
                    </Alert>
                  </TableCell>
                </TableRow>
              ) : sortedArticles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} sx={{ textAlign: 'center', py: 4, color: 'var(--ink-2)' }}>
                    No articles found. Click "New article" to create one.
                  </TableCell>
                </TableRow>
              ) : (
                sortedArticles.map((art) => (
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
                        {getCategoryLabel(art.category)} · updated {formatUpdatedAt(art.updatedAt)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Pill
                        label={formatEnumLabel(art.visibility)}
                        color={isPublicVisibility(art.visibility) ? 'var(--ok)' : 'var(--nm)'}
                        bg={isPublicVisibility(art.visibility) ? 'rgba(14, 143, 99, 0.14)' : 'rgba(105, 113, 127, 0.14)'}
                      />
                    </TableCell>
                    <TableCell>
                      <Pill
                        label={formatEnumLabel(art.status)}
                        color={isPublishedStatus(art.status) ? 'var(--primary)' : 'var(--warn)'}
                        bg={isPublishedStatus(art.status) ? 'rgba(21, 101, 192, 0.14)' : 'rgba(196, 106, 6, 0.14)'}
                      />
                    </TableCell>
                    {/* <TableCell className="siq-num">{art.views}</TableCell>
                    <TableCell className="siq-num">{art.cited}</TableCell>
                    <TableCell className="siq-num">{art.helpful == null ? '—' : `${art.helpful}%`}</TableCell> */}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <div className="siq-side">
          {selectedArticleId !== null && (
            <section className="siq-card">
              <h3 style={{ marginBottom: 10 }}>{selectedArticleId === 'new' ? 'New article' : 'Edit article'}</h3>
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
                      <MenuItem value="PUBLIC">Public</MenuItem>
                      <MenuItem value="INTERNAL">Internal</MenuItem>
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
                    disabled={saving}
                    onClick={() => handleStoreArticle('PUBLISHED')}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Publish
                  </Button>
                {selectedArticleId !== null &&
  articles.find((article) => article.id === selectedArticleId)?.status !== 'PUBLISHED' && (
    <Button
      variant="outlined"
      size="small"
      disabled={saving}
      onClick={() => handleStoreArticle('DRAFT')}
      sx={{ textTransform: 'none', fontWeight: 600 }}
    >
      Save draft
    </Button>
  )}
                  <Button
                    variant="text"
                    size="small"
                    disabled={saving}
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
  <h3 style={{ marginBottom: 10 }}>Test retrieval</h3>

  <label className="siq-fld">
    <span>Ask the way a customer would</span>
    <TextField
      size="small"
      type="search"
      fullWidth
      value={testQuery}
      onChange={(e) => setTestQuery(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          handleTestRetrieval()
        }
      }}
    />
  </label>

  <Button
    variant="contained"
    size="small"
    onClick={handleTestRetrieval}
    disabled={retrievalLoading}
    sx={{ mt: 1, textTransform: 'none' }}
  >
    {retrievalLoading ? 'Searching...' : 'Search'}
  </Button>

  {retrievalError && (
    <Typography sx={{ color: 'error.main', fontSize: 13, mt: 1 }}>
      {retrievalError}
    </Typography>
  )}

  <div className="siq-ret-list">
    {retrievalLoading ? (
      <Typography sx={{ fontSize: 13.5 }}>
        Searching articles...
      </Typography>
    ) : retrievalResults.length > 0 ? (
      retrievalResults.slice(0, 4).map((x) => {
        const above = x.aboveThreshold

        return (
          <div key={x.articleId}>
            <div className="siq-ret-row">
              <button
                type="button"
                className="siq-link-btn"
                onClick={() => {
                  const article = articles.find(
                    (a) => a.id === x.articleId
                  )
                  if (article) setPreviewArticle(article)
                }}
              >
                {x.title}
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
                {x.relevanceScore.toFixed(2)}
              </span>
            </div>

            <div className="siq-meter">
              <i
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, x.relevanceScore * 100)
                  )}%`,
                  backgroundColor: above ? 'var(--ok)' : 'var(--nm)',
                }}
              />
            </div>
          </div>
        )
      })
    ) : (
      <Typography sx={{ fontSize: 13.5, color: 'var(--ink-2)' }}>
        No article matches. This would be a no-grounded-answer case.
      </Typography>
    )}
  </div>

  <p className="siq-card-f">
    Articles at or above {retrievalThreshold.toFixed(2)} relevance can be
    used in drafts.
  </p>
</section>

        </div>
      </div>

      {/* Knowledge Gaps Card */}
      <section className="siq-card">
        <h3 style={{ marginBottom: 10 }}>Knowledge gaps</h3>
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
                      onClick={() => openNewArticleEditor(gap.title, 'Product questions')}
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

      {/* Article Preview Dialog */}
      <Dialog open={Boolean(previewArticle)} onClose={() => setPreviewArticle(null)} maxWidth="sm" fullWidth>
        {previewArticle && (
          <>
            <DialogTitle>{previewArticle.title}</DialogTitle>
            <DialogContent dividers>
              <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                <Pill label={getCategoryLabel(previewArticle.category)} color="#1565C0" bg="rgba(21, 101, 192, 0.14)" />
                <Pill
                  label={formatEnumLabel(previewArticle.visibility)}
                  color={isPublicVisibility(previewArticle.visibility) ? '#0E8F63' : '#69717F'}
                  bg={isPublicVisibility(previewArticle.visibility) ? 'rgba(14, 143, 99, 0.14)' : 'rgba(105, 113, 127, 0.14)'}
                />
              </Box>
              {(previewArticle.bodyMd ?? '').split('\n\n').map((para, idx) => (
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

      <Snackbar open={Boolean(toastMsg)} autoHideDuration={3200} onClose={() => setToastMsg(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={toastSeverity} onClose={() => setToastMsg(null)} variant="filled">
          {toastMsg}
        </Alert>
      </Snackbar>
    </>
  );
};

export default KnowledgebasePage;

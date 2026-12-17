import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Select,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import './tenantmanagement.css';

type TenantStatus = 'Active' | 'Suspended';
type TenantPlan = 'Starter' | 'Growth' | 'Enterprise';

interface TenantRecord {
  id: number;
  name: string;
  slug: string;
  region: string;
  plan: TenantPlan;
  users: number;
  status: TenantStatus;
  adminName?: string;
  adminEmail?: string;
}

const REGION_OPTIONS = [
  { label: 'Asia Pacific', code: 'ap-south-1' },
  { label: 'Europe', code: 'eu-west-1' },
  { label: 'US', code: 'us-east-1' },
];

const INITIAL_TENANTS: TenantRecord[] = [
  {
    id: 1,
    name: 'Acme Support',
    slug: 'acme',
    region: 'ap-south-1',
    plan: 'Growth',
    users: 84,
    status: 'Active',
    adminName: 'Maya Chen',
    adminEmail: 'maya@acme.com',
  },
  {
    id: 2,
    name: 'Northstar Retail',
    slug: 'northstar',
    region: 'ap-south-1',
    plan: 'Starter',
    users: 52,
    status: 'Active',
    adminName: 'Nadia Verma',
    adminEmail: 'admin@northstar.com',
  },
  {
    id: 3,
    name: 'BluePeak Services',
    slug: 'bluepeak',
    region: 'eu-west-1',
    plan: 'Growth',
    users: 31,
    status: 'Suspended',
    adminName: 'Daniel Grant',
    adminEmail: 'ops@bluepeak.eu',
  },
];

const toSlug = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const dialogPaperSx = {
  bgcolor: 'var(--surface)',
  color: 'var(--ink)',
  border: '1px solid var(--line)',
  backgroundImage: 'none',
  borderRadius: '12px',
};

const selectMenuProps = {
  slotProps: {
    paper: {
      sx: {
        bgcolor: 'var(--surface)',
        color: 'var(--ink)',
        border: '1px solid var(--line)',
      },
    },
  },
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    color: 'var(--ink)',
    bgcolor: 'var(--surface)',
    '& fieldset': { borderColor: 'var(--line-2)' },
    '&:hover fieldset': { borderColor: 'var(--primary)' },
    '&.Mui-focused fieldset': { borderColor: 'var(--primary)' },
  },
  '& .MuiInputBase-input::placeholder': {
    color: 'var(--ink-3)',
    opacity: 1,
  },
};

const selectSx = {
  color: 'var(--ink)',
  bgcolor: 'var(--surface)',
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--line-2)' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--primary)' },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: 'var(--primary)' },
  '& .MuiSelect-icon': { color: 'var(--ink-2)' },
};

const TenantManagement: React.FC = () => {
  const [tenants, setTenants] = useState<TenantRecord[]>(INITIAL_TENANTS);
  const [searchQuery, setSearchQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [region, setRegion] = useState('ap-south-1');
  const [plan, setPlan] = useState<TenantPlan>('Starter');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [selectedTenant, setSelectedTenant] = useState<TenantRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter((t) =>
      `${t.name} ${t.slug} ${t.region} ${t.plan} ${t.status}`.toLowerCase().includes(q)
    );
  }, [tenants, searchQuery]);

  const resetCreateForm = () => {
    setName('');
    setSlug('');
    setSlugTouched(false);
    setRegion('ap-south-1');
    setPlan('Starter');
    setAdminName('');
    setAdminEmail('');
    setFormError(null);
  };

  const handleOpenCreate = () => {
    resetCreateForm();
    setCreateOpen(true);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) {
      setSlug(toSlug(value));
    }
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = toSlug(slug);
    const cleanAdminName = adminName.trim();
    const cleanAdminEmail = adminEmail.trim();

    if (!cleanName) {
      setFormError('Please enter a company or tenant name.');
      return;
    }
    if (!cleanSlug) {
      setFormError('Please enter a valid unique slug.');
      return;
    }
    if (tenants.some((t) => t.slug.toLowerCase() === cleanSlug)) {
      setFormError(`Slug "${cleanSlug}" is already in use.`);
      return;
    }
    if (!cleanAdminName || !cleanAdminEmail || !cleanAdminEmail.includes('@')) {
      setFormError('Please enter a valid first Tenant Admin name and email.');
      return;
    }

    const nextId = tenants.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const newTenant: TenantRecord = {
      id: nextId,
      name: cleanName,
      slug: cleanSlug,
      region,
      plan,
      users: 1,
      status: 'Active',
      adminName: cleanAdminName,
      adminEmail: cleanAdminEmail,
    };

    setTenants((prev) => [newTenant, ...prev]);
    setCreateOpen(false);
    resetCreateForm();
    setToast(`Tenant "${cleanName}" added. Admin invitation queued for ${cleanAdminEmail}.`);
  };

  const handleToggleStatus = (tenant: TenantRecord) => {
    const nextStatus: TenantStatus = tenant.status === 'Active' ? 'Suspended' : 'Active';
    setTenants((prev) =>
      prev.map((t) => (t.id === tenant.id ? { ...t, status: nextStatus } : t))
    );
    setSelectedTenant((prev) =>
      prev && prev.id === tenant.id ? { ...prev, status: nextStatus } : prev
    );
    setToast(`Tenant "${tenant.name}" marked as ${nextStatus}.`);
  };

  return (
    <section aria-label="Tenant Management">
      <div className="siq-ph">
        <div>
          <h2>Tenant Management</h2>
          <p className="siq-sub">Create and manage customer organisations.</p>
        </div>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreate}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: 'var(--primary)',
            color: 'var(--primary-ink)',
            '&:hover': { bgcolor: 'var(--primary-strong)' },
          }}
        >
          Create tenant
        </Button>
      </div>

      <div className="siq-card">
        <div className="siq-tm-toolbar">
          <h3>All tenants</h3>
          <TextField
            size="small"
            placeholder="Search tenants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ width: { xs: '100%', sm: 260 }, ...fieldSx }}
            slotProps={{
              input: {
                'aria-label': 'Search tenants',
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: 'var(--ink-3)' }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </div>

        <TableContainer className="siq-table-wrap">
          <Table size="small" aria-label="All tenants">
            <TableHead className="siq-table-head">
              <TableRow>
                <TableCell>Tenant</TableCell>
                <TableCell>Slug</TableCell>
                <TableCell>Region</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell align="right">Users</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody className="siq-table-body">
              {filteredTenants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <div className="siq-tm-empty">No tenants match your search.</div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredTenants.map((tenant) => (
                  <TableRow key={tenant.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{tenant.name}</TableCell>
                    <TableCell>
                      <span className="siq-mono" style={{ color: 'var(--ink-2)' }}>
                        {tenant.slug}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="siq-mono" style={{ color: 'var(--ink-2)' }}>
                        {tenant.region}
                      </span>
                    </TableCell>
                    <TableCell>{tenant.plan}</TableCell>
                    <TableCell align="right" className="siq-num">
                      {tenant.users}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`siq-tm-pill ${
                          tenant.status === 'Active' ? 'is-active' : 'is-suspended'
                        }`}
                      >
                        {tenant.status}
                      </span>
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => setSelectedTenant(tenant)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 600,
                          fontSize: '12px',
                          color: 'var(--ink)',
                          borderColor: 'var(--line-2)',
                          '&:hover': {
                            borderColor: 'var(--primary)',
                            bgcolor: 'var(--primary-soft)',
                          },
                        }}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <p className="siq-card-f">
          Showing {filteredTenants.length} of {tenants.length} tenants · Sample preview data
        </p>
      </div>

      {/* Create Tenant Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: dialogPaperSx } }}
      >
        <form onSubmit={handleCreateTenant}>
          <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>Create tenant</DialogTitle>
          <DialogContent sx={{ pt: '8px !important' }}>
            <div className="siq-tm-notice">
              Creating a tenant should also start the first Tenant Admin invitation workflow.
            </div>
            {formError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {formError}
              </Alert>
            )}
            <div className="siq-tm-formgrid">
              <div className="siq-tm-field">
                <label htmlFor="tm-name">Company / tenant name</label>
                <TextField
                  id="tm-name"
                  size="small"
                  placeholder="Example: Acme Support"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-tm-field">
                <label htmlFor="tm-slug">Unique slug</label>
                <TextField
                  id="tm-slug"
                  size="small"
                  placeholder="acme-support"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-tm-field">
                <label htmlFor="tm-region">Region</label>
                <Select
                  id="tm-region"
                  size="small"
                  value={region}
                  onChange={(e) => setRegion(String(e.target.value))}
                  MenuProps={selectMenuProps}
                  sx={selectSx}
                >
                  {REGION_OPTIONS.map((opt) => (
                    <MenuItem key={opt.code} value={opt.code}>
                      {opt.label} ({opt.code})
                    </MenuItem>
                  ))}
                </Select>
              </div>
              <div className="siq-tm-field">
                <label htmlFor="tm-plan">Plan</label>
                <Select
                  id="tm-plan"
                  size="small"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as TenantPlan)}
                  MenuProps={selectMenuProps}
                  sx={selectSx}
                >
                  <MenuItem value="Starter">Starter</MenuItem>
                  <MenuItem value="Growth">Growth</MenuItem>
                  <MenuItem value="Enterprise">Enterprise</MenuItem>
                </Select>
              </div>
              <div className="siq-tm-field">
                <label htmlFor="tm-admin-name">First Tenant Admin name</label>
                <TextField
                  id="tm-admin-name"
                  size="small"
                  placeholder="Full name"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-tm-field">
                <label htmlFor="tm-admin-email">Admin email</label>
                <TextField
                  id="tm-admin-email"
                  size="small"
                  type="email"
                  placeholder="admin@company.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  sx={fieldSx}
                />
              </div>
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
            <Button
              onClick={() => setCreateOpen(false)}
              variant="outlined"
              sx={{
                textTransform: 'none',
                color: 'var(--ink)',
                borderColor: 'var(--line-2)',
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                bgcolor: 'var(--primary)',
                color: 'var(--primary-ink)',
                '&:hover': { bgcolor: 'var(--primary-strong)' },
              }}
            >
              Create tenant &amp; invite admin
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Tenant Details Dialog */}
      <Dialog
        open={Boolean(selectedTenant)}
        onClose={() => setSelectedTenant(null)}
        fullWidth
        maxWidth="xs"
        slotProps={{ paper: { sx: dialogPaperSx } }}
      >
        <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>
          {selectedTenant?.name ?? 'Tenant details'}
        </DialogTitle>
        <DialogContent>
          {selectedTenant && (
            <div className="siq-tm-details">
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Slug</span>
                <span className="siq-tm-detail-value siq-mono">{selectedTenant.slug}</span>
              </div>
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Region</span>
                <span className="siq-tm-detail-value siq-mono">{selectedTenant.region}</span>
              </div>
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Plan</span>
                <span className="siq-tm-detail-value">{selectedTenant.plan}</span>
              </div>
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Users</span>
                <span className="siq-tm-detail-value">{selectedTenant.users}</span>
              </div>
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Status</span>
                <span className="siq-tm-detail-value">
                  <span
                    className={`siq-tm-pill ${
                      selectedTenant.status === 'Active' ? 'is-active' : 'is-suspended'
                    }`}
                  >
                    {selectedTenant.status}
                  </span>
                </span>
              </div>
              <div className="siq-tm-detail-item">
                <span className="siq-tm-detail-label">Primary Admin</span>
                <span className="siq-tm-detail-value">
                  {selectedTenant.adminEmail ?? '—'}
                </span>
              </div>
            </div>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
          {selectedTenant && (
            <Button
              variant="outlined"
              onClick={() => handleToggleStatus(selectedTenant)}
              sx={{
                textTransform: 'none',
                mr: 'auto',
                color: selectedTenant.status === 'Active' ? 'var(--warn)' : 'var(--ok)',
                borderColor: 'var(--line-2)',
              }}
            >
              {selectedTenant.status === 'Active' ? 'Suspend tenant' : 'Activate tenant'}
            </Button>
          )}
          <Button
            variant="contained"
            onClick={() => setSelectedTenant(null)}
            sx={{
              textTransform: 'none',
              bgcolor: 'var(--primary)',
              color: 'var(--primary-ink)',
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity="success" onClose={() => setToast(null)} sx={{ width: '100%' }}>
          {toast}
        </Alert>
      </Snackbar>
    </section>
  );
};

export default TenantManagement;

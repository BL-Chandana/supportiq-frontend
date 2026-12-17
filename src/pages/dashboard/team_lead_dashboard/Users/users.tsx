import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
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
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import './users.css';

type UserRole = 'TENANT_ADMIN' | 'TEAM_LEAD' | 'AGENT' | 'CUSTOMER';
type UserStatus = 'Active' | 'Invited' | 'Disabled';

interface UserRecord {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  team: string;
  status: UserStatus;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'TENANT_ADMIN', label: 'Tenant Admin' },
  { value: 'TEAM_LEAD', label: 'Team Lead' },
  { value: 'AGENT', label: 'Agent' },
  { value: 'CUSTOMER', label: 'Customer' },
];

const INVITE_ROLE_OPTIONS: UserRole[] = ['AGENT', 'TEAM_LEAD', 'CUSTOMER'];
const TEAM_OPTIONS = ['Tier 1 Support', 'Tier 2 Support', 'Billing'];

const INITIAL_USERS: UserRecord[] = [
  {
    id: 1,
    name: 'Maya Chen',
    email: 'maya@acme.com',
    role: 'TENANT_ADMIN',
    team: '—',
    status: 'Active',
  },
  {
    id: 2,
    name: 'Arun Kumar',
    email: 'arun@acme.com',
    role: 'TEAM_LEAD',
    team: 'Tier 1',
    status: 'Active',
  },
  {
    id: 3,
    name: 'Priya Shah',
    email: 'priya@acme.com',
    role: 'AGENT',
    team: 'Tier 1',
    status: 'Active',
  },
  {
    id: 4,
    name: 'Sam Lee',
    email: 'sam@acme.com',
    role: 'AGENT',
    team: 'Tier 2',
    status: 'Invited',
  },
  {
    id: 5,
    name: 'Alex Morgan',
    email: 'alex@example.com',
    role: 'CUSTOMER',
    team: '—',
    status: 'Active',
  },
];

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

const statusPillClass = (status: UserStatus): string => {
  if (status === 'Active') return 'is-green';
  if (status === 'Invited') return 'is-amber';
  return 'is-red';
};

const Users: React.FC = () => {
  const [users, setUsers] = useState<UserRecord[]>(INITIAL_USERS);
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('AGENT');
  const [inviteTeam, setInviteTeam] = useState<string>(TEAM_OPTIONS[0]);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Manage modal state
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('AGENT');
  const [editTeam, setEditTeam] = useState<string>('—');
  const [editStatus, setEditStatus] = useState<UserStatus>('Active');

  const [toast, setToast] = useState<string | null>(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      return true;
    });
  }, [users, roleFilter]);

  const handleOpenInvite = () => {
    setInviteName('');
    setInviteEmail('');
    setInviteRole('AGENT');
    setInviteTeam(TEAM_OPTIONS[0]);
    setInviteError(null);
    setInviteOpen(true);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = inviteName.trim();
    const cleanEmail = inviteEmail.trim().toLowerCase();

    if (!cleanName) {
      setInviteError('Please enter the user’s full name.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setInviteError('Please enter a valid email address.');
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      setInviteError(`A user with email "${cleanEmail}" already exists.`);
      return;
    }

    const nextId = users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const newUser: UserRecord = {
      id: nextId,
      name: cleanName,
      email: cleanEmail,
      role: inviteRole,
      team: inviteRole === 'CUSTOMER' ? '—' : inviteTeam,
      status: 'Invited',
    };

    setUsers((prev) => [...prev, newUser]);
    setInviteOpen(false);
    setToast(`Invitation queued for ${cleanEmail} (preview only).`);
  };

  const handleOpenManage = (user: UserRecord) => {
    setEditingUser(user);
    setEditRole(user.role);
    setEditTeam(user.team);
    setEditStatus(user.status);
  };

  const handleSaveManage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const nextTeam =
      editRole === 'CUSTOMER'
        ? '—'
        : editRole === 'TENANT_ADMIN' && editTeam === '—'
        ? '—'
        : editTeam === '—'
        ? TEAM_OPTIONS[0]
        : editTeam;

    setUsers((prev) =>
      prev.map((u) =>
        u.id === editingUser.id
          ? { ...u, role: editRole, team: nextTeam, status: editStatus }
          : u
      )
    );
    setToast(`Updated ${editingUser.name} (${editRole}).`);
    setEditingUser(null);
  };

  return (
    <section aria-label="User management">
      <div className="siq-ph">
        <div>
          <h2>User management</h2>
          <p className="siq-sub">Invite users, assign roles and manage account status.</p>
        </div>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenInvite}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: 'var(--primary)',
            color: 'var(--primary-ink)',
            '&:hover': { bgcolor: 'var(--primary-strong)' },
          }}
        >
          Invite user
        </Button>
      </div>

      <div className="siq-card">
        <div className="siq-usr-toolbar">
          <h3>Users</h3>
          <Select
            size="small"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
            MenuProps={selectMenuProps}
            slotProps={{
              input: { 'aria-label': 'Filter by role' },
            }}
            sx={{ minWidth: 160, ...selectSx }}
          >
            <MenuItem value="ALL">All roles</MenuItem>
            {ROLE_OPTIONS.map((r) => (
              <MenuItem key={r.value} value={r.value}>
                {r.label}
              </MenuItem>
            ))}
          </Select>
        </div>

        <TableContainer className="siq-table-wrap">
          <Table size="small" aria-label="Users">
            <TableHead className="siq-table-head">
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Team</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody className="siq-table-body">
              {filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div className="siq-usr-empty">No users match the selected filters.</div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{user.name}</TableCell>
                    <TableCell>
                      <span className="siq-mono" style={{ color: 'var(--ink-2)' }}>
                        {user.email}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`siq-usr-pill ${
                          user.role === 'TENANT_ADMIN' ? 'is-blue' : 'is-neutral'
                        }`}
                      >
                        {user.role}
                      </span>
                    </TableCell>
                    <TableCell>{user.team}</TableCell>
                    <TableCell>
                      <span className={`siq-usr-pill ${statusPillClass(user.status)}`}>
                        {user.status}
                      </span>
                    </TableCell>
                    <TableCell align="right">
                      {user.status === 'Invited' ? (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() =>
                            setToast(`Invitation resent to ${user.email} (preview only).`)
                          }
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
                          Resend invite
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleOpenManage(user)}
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
                          Manage
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <p className="siq-card-f">
          Showing {filteredUsers.length} of {users.length} users · Sample preview data
        </p>
      </div>

      {/* Invite User Dialog */}
      <Dialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{ paper: { sx: dialogPaperSx } }}
      >
        <form onSubmit={handleSendInvite}>
          <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>Invite user</DialogTitle>
          <DialogContent sx={{ pt: '8px !important' }}>
            <div className="siq-usr-notice">
              The backend provisions the identity in Keycloak and associates the user with this
              tenant. Do not ask admins to create users in Keycloak Console.
            </div>
            {inviteError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {inviteError}
              </Alert>
            )}
            <div className="siq-usr-formgrid">
              <div className="siq-usr-field">
                <label htmlFor="usr-invite-name">Full name</label>
                <TextField
                  id="usr-invite-name"
                  size="small"
                  placeholder="Full name"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-usr-field">
                <label htmlFor="usr-invite-email">Email</label>
                <TextField
                  id="usr-invite-email"
                  size="small"
                  type="email"
                  placeholder="name@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-usr-field">
                <label htmlFor="usr-invite-role">Role</label>
                <Select
                  id="usr-invite-role"
                  size="small"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  MenuProps={selectMenuProps}
                  sx={selectSx}
                >
                  {INVITE_ROLE_OPTIONS.map((role) => (
                    <MenuItem key={role} value={role}>
                      {role}
                    </MenuItem>
                  ))}
                </Select>
              </div>
              {inviteRole !== 'CUSTOMER' && (
                <div className="siq-usr-field">
                  <label htmlFor="usr-invite-team">Team</label>
                  <Select
                    id="usr-invite-team"
                    size="small"
                    value={inviteTeam}
                    onChange={(e) => setInviteTeam(String(e.target.value))}
                    MenuProps={selectMenuProps}
                    sx={selectSx}
                  >
                    {TEAM_OPTIONS.map((team) => (
                      <MenuItem key={team} value={team}>
                        {team}
                      </MenuItem>
                    ))}
                  </Select>
                </div>
              )}
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
            <Button
              onClick={() => setInviteOpen(false)}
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
              Send invitation
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Manage User Dialog */}
      <Dialog
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        fullWidth
        maxWidth="xs"
        slotProps={{ paper: { sx: dialogPaperSx } }}
      >
        <form onSubmit={handleSaveManage}>
          <DialogTitle sx={{ fontWeight: 600, pb: 0.5 }}>
            {editingUser?.name ?? 'Manage user'}
          </DialogTitle>
          <DialogContent>
            {editingUser && (
              <>
                <p style={{ margin: '0 0 14px', fontSize: 12.5, color: 'var(--ink-3)' }}>
                  {editingUser.email}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="siq-usr-field">
                    <label htmlFor="usr-edit-role">Role</label>
                    <Select
                      id="usr-edit-role"
                      size="small"
                      value={editRole}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      MenuProps={selectMenuProps}
                      sx={selectSx}
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <MenuItem key={r.value} value={r.value}>
                          {r.value}
                        </MenuItem>
                      ))}
                    </Select>
                  </div>
                  {editRole !== 'CUSTOMER' && (
                    <div className="siq-usr-field">
                      <label htmlFor="usr-edit-team">Team</label>
                      <Select
                        id="usr-edit-team"
                        size="small"
                        value={editTeam}
                        onChange={(e) => setEditTeam(String(e.target.value))}
                        MenuProps={selectMenuProps}
                        sx={selectSx}
                      >
                        <MenuItem value="—">—</MenuItem>
                        <MenuItem value="Tier 1">Tier 1</MenuItem>
                        <MenuItem value="Tier 2">Tier 2</MenuItem>
                        {TEAM_OPTIONS.map((t) => (
                          <MenuItem key={t} value={t}>
                            {t}
                          </MenuItem>
                        ))}
                      </Select>
                    </div>
                  )}
                  <div className="siq-usr-field">
                    <label htmlFor="usr-edit-status">Status</label>
                    <Select
                      id="usr-edit-status"
                      size="small"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as UserStatus)}
                      MenuProps={selectMenuProps}
                      sx={selectSx}
                    >
                      <MenuItem value="Active">Active</MenuItem>
                      <MenuItem value="Invited">Invited</MenuItem>
                      <MenuItem value="Disabled">Disabled</MenuItem>
                    </Select>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
            <Button
              onClick={() => setEditingUser(null)}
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
              Save changes
            </Button>
          </DialogActions>
        </form>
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

export default Users;

import React, { useState } from 'react';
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
import './teams.css';

type TeamStatus = 'Active' | 'Inactive';

interface TeamRecord {
  id: number;
  name: string;
  lead: string;
  members: number;
  openTickets: number;
  status: TeamStatus;
}

const INITIAL_TEAMS: TeamRecord[] = [
  {
    id: 1,
    name: 'Tier 1 Support',
    lead: 'Arun Kumar',
    members: 12,
    openTickets: 42,
    status: 'Active',
  },
  {
    id: 2,
    name: 'Tier 2 Support',
    lead: 'Nina Patel',
    members: 8,
    openTickets: 31,
    status: 'Active',
  },
  {
    id: 3,
    name: 'Billing',
    lead: 'John Park',
    members: 5,
    openTickets: 18,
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

const Teams: React.FC = () => {
  const [teams, setTeams] = useState<TeamRecord[]>(INITIAL_TEAMS);

  // Create team dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamLead, setTeamLead] = useState('');
  const [members, setMembers] = useState('1');
  const [status, setStatus] = useState<TeamStatus>('Active');
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const openCreateDialog = () => {
    setTeamName('');
    setTeamLead('');
    setMembers('1');
    setStatus('Active');
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = teamName.trim();
    const cleanLead = teamLead.trim();
    const parsedMembers = Number(members);

    if (!cleanName) {
      setFormError('Please enter a team name.');
      return;
    }
    if (!cleanLead) {
      setFormError('Please assign a team lead.');
      return;
    }
    if (!Number.isFinite(parsedMembers) || parsedMembers < 0 || !Number.isInteger(parsedMembers)) {
      setFormError('Members must be a non-negative whole number.');
      return;
    }

    const duplicate = teams.some(
      (t) => t.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setFormError(`A team named "${cleanName}" already exists.`);
      return;
    }

    const nextId = teams.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    setTeams((prev) => [
      ...prev,
      {
        id: nextId,
        name: cleanName,
        lead: cleanLead,
        members: parsedMembers,
        openTickets: 0,
        status,
      },
    ]);
    setToast(`Team "${cleanName}" created.`);
    setDialogOpen(false);
  };

  return (
    <section aria-label="Teams">
      <div className="siq-ph">
        <div>
          <h2>Teams</h2>
          <p className="siq-sub">Organise agents and team leads for ticket routing.</p>
        </div>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={openCreateDialog}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            bgcolor: 'var(--primary)',
            color: 'var(--primary-ink)',
            '&:hover': { bgcolor: 'var(--primary-strong)' },
          }}
        >
          Create team
        </Button>
      </div>

      <div className="siq-card">
        <TableContainer className="siq-table-wrap">
          <Table size="small" aria-label="Teams">
            <TableHead className="siq-table-head">
              <TableRow>
                <TableCell>Team</TableCell>
                <TableCell>Team lead</TableCell>
                <TableCell align="right">Members</TableCell>
                <TableCell align="right">Open tickets</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody className="siq-table-body">
              {teams.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="siq-teams-empty">No teams configured yet.</div>
                  </TableCell>
                </TableRow>
              ) : (
                teams.map((team) => (
                  <TableRow key={team.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{team.name}</TableCell>
                    <TableCell>{team.lead}</TableCell>
                    <TableCell align="right" className="siq-num">
                      {team.members}
                    </TableCell>
                    <TableCell align="right" className="siq-num">
                      {team.openTickets}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`siq-teams-pill ${
                          team.status === 'Active' ? 'is-active' : 'is-inactive'
                        }`}
                      >
                        {team.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <p className="siq-card-f">
          {teams.length} teams configured · Sample preview data
        </p>
      </div>

      {/* Create Team Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="xs"
        slotProps={{ paper: { sx: dialogPaperSx } }}
      >
        <form onSubmit={handleSaveTeam}>
          <DialogTitle sx={{ fontWeight: 600, pb: 1 }}>Create team</DialogTitle>
          <DialogContent sx={{ pt: '8px !important' }}>
            {formError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {formError}
              </Alert>
            )}
            <div className="siq-teams-form">
              <div className="siq-teams-field">
                <label htmlFor="team-name">Team name</label>
                <TextField
                  id="team-name"
                  size="small"
                  placeholder="Example: Escalations"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-teams-field">
                <label htmlFor="team-lead">Team lead</label>
                <TextField
                  id="team-lead"
                  size="small"
                  placeholder="Full name"
                  value={teamLead}
                  onChange={(e) => setTeamLead(e.target.value)}
                  sx={fieldSx}
                />
              </div>
              <div className="siq-teams-formgrid">
                <div className="siq-teams-field">
                  <label htmlFor="team-members">Members</label>
                  <TextField
                    id="team-members"
                    size="small"
                    type="number"
                    value={members}
                    onChange={(e) => setMembers(e.target.value)}
                    slotProps={{ htmlInput: { min: 0, step: 1 } }}
                    sx={fieldSx}
                  />
                </div>
                <div className="siq-teams-field">
                  <label htmlFor="team-status">Status</label>
                  <Select
                    id="team-status"
                    size="small"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TeamStatus)}
                    MenuProps={selectMenuProps}
                    sx={selectSx}
                  >
                    <MenuItem value="Active">Active</MenuItem>
                    <MenuItem value="Inactive">Inactive</MenuItem>
                  </Select>
                </div>
              </div>
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
            <Button
              onClick={() => setDialogOpen(false)}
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
              Create team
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

export default Teams;

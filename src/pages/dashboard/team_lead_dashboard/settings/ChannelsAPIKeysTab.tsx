import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'

type ApiKey = {
  id: number
  name: string
  key: string
  scopes: string
  lastUsed: string
  status: 'Active' | 'Revoked'
}

const initialKeys: ApiKey[] = [
  {
    id: 1,
    name: 'Website widget',
    key: 'siq_live_7Hk2••••',
    scopes: 'tickets:write',
    lastUsed: '2m ago',
    status: 'Active'
  },
  {
    id: 2,
    name: 'Order system webhook',
    key: 'siq_live_Qa91••••',
    scopes: 'tickets:read, tickets:write',
    lastUsed: '1h ago',
    status: 'Active'
  },
  {
    id: 3,
    name: 'Old CRM sync',
    key: 'siq_live_x0Lm••••',
    scopes: 'tickets:read',
    lastUsed: '34d ago',
    status: 'Revoked'
  }
]

const cardSx = {
  border: '1px solid #dfe3eb',
  borderRadius: 2,
  p: 2,
  backgroundColor: '#ffffff',
  textAlign: 'start'
}

const headerCellSx = {
  backgroundColor: '#202b3d',
  color: '#ffffff',
  fontSize: 11.5,
  fontWeight: 700,
  py: 1,
  px: 1.5,
  whiteSpace: 'nowrap' as const,
  borderBottom: 'none'
}

const cellSx = { fontSize: 13, color: '#303b4c', py: 1, px: 1.5 }

export default function ChannelsApiKeysTab () {
  const [keys, setKeys] = useState<ApiKey[]>(initialKeys)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [keyName, setKeyName] = useState('')
  const [scope, setScope] = useState('tickets:write')
  const [copied, setCopied] = useState(false)

  const snippet =
    '<script src="https://widget.supportiq.example/v1.js"\\n  data-tenant="acme-retail" data-key="siq_live_7Hk2••••"></script>'

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const handleCreateKey = () => {
    if (!keyName.trim()) return
    setKeys(prev => [
      {
        id: Date.now(),
        name: keyName.trim(),
        key: `siq_live_${Math.random().toString(36).slice(2, 6)}••••`,
        scopes: scope,
        lastUsed: 'Never',
        status: 'Active'
      },
      ...prev
    ])
    setKeyName('')
    setScope('tickets:write')
    setDialogOpen(false)
  }

  const revokeKey = (id: number) => {
    setKeys(prev =>
      prev.map(item => (item.id === id ? { ...item, status: 'Revoked' } : item))
    )
  }

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2
        }}
      >
        <Paper elevation={0} sx={cardSx}>
          <Typography
            sx={{ fontSize: 15, fontWeight: 700, color: '#202b3d', mb: 1.5 }}
          >
            Email
          </Typography>
          <Stack spacing={0.8}>
            <Box
              sx={{ display: 'grid', gridTemplateColumns: '105px 1fr', gap: 1 }}
            >
              <Typography sx={{ fontSize: 13, color: '#697386' }}>
                Support address
              </Typography>
              <Typography
                sx={{
                  fontSize: 12.5,
                  fontFamily: 'monospace',
                  color: '#202b3d',
                  overflowWrap: 'anywhere'
                }}
              >
                support@acme-retail.example
              </Typography>
            </Box>
            <Box
              sx={{ display: 'grid', gridTemplateColumns: '105px 1fr', gap: 1 }}
            >
              <Typography sx={{ fontSize: 13, color: '#697386' }}>
                Forwarding
              </Typography>
              <Typography
                sx={{ fontSize: 13, color: '#16805d', fontWeight: 700 }}
              >
                Verified
              </Typography>
            </Box>
            <Box
              sx={{ display: 'grid', gridTemplateColumns: '105px 1fr', gap: 1 }}
            >
              <Typography sx={{ fontSize: 13, color: '#697386' }}>
                Threading
              </Typography>
              <Typography sx={{ fontSize: 13, color: '#303b4c' }}>
                Ticket number in subject plus message headers
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={cardSx}>
          <Typography
            sx={{ fontSize: 15, fontWeight: 700, color: '#202b3d', mb: 1.2 }}
          >
            Web widget
          </Typography>
          <Box
            component='pre'
            sx={{
              m: 0,
              p: 1.2,
              border: '1px solid #dfe3eb',
              borderRadius: 1.5,
              backgroundColor: '#f7f8fb',
              color: '#303b4c',
              fontSize: 11.5,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere'
            }}
          >
            {snippet}
          </Box>
          <Button
            variant='outlined'
            size='small'
            onClick={handleCopy}
            sx={{ mt: 1, textTransform: 'none', fontSize: 12 }}
          >
            {copied ? 'Copied' : 'Copy snippet'}
          </Button>
        </Paper>
      </Box>

      <Paper elevation={0} sx={cardSx}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 1.2,
            gap: 1
          }}
        >
          <Typography sx={{ fontSize: 15, fontWeight: 700, color: '#202b3d' }}>
            API keys
          </Typography>
          <Button
            variant='contained'
            disableElevation
            onClick={() => setDialogOpen(true)}
            sx={{ textTransform: 'none', fontSize: 12.5, whiteSpace: 'nowrap' }}
          >
            Create key
          </Button>
        </Box>
        <TableContainer
          sx={{
            border: '1px solid #dfe3eb',
            borderRadius: 1.5,
            overflowX: 'auto'
          }}
        >
          <Table size='small'>
            <TableHead>
              <TableRow>
                {['NAME', 'KEY', 'SCOPES', 'LAST USED', 'STATUS', ''].map(
                  (heading, index) => (
                    <TableCell key={`${heading}-${index}`} sx={headerCellSx}>
                      {heading}
                    </TableCell>
                  )
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {keys.map((item, index) => (
                <TableRow
                  key={item.id}
                  sx={{
                    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f5f6f9',
                    '&:last-child td': { borderBottom: 0 }
                  }}
                >
                  <TableCell
                    sx={{
                      ...cellSx,
                      fontWeight: 700,
                      color: '#202b3d',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.name}
                  </TableCell>
                  <TableCell
                    sx={{
                      ...cellSx,
                      fontFamily: 'monospace',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {item.key}
                  </TableCell>
                  <TableCell sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
                    {item.scopes}
                  </TableCell>
                  <TableCell sx={{ ...cellSx, whiteSpace: 'nowrap' }}>
                    {item.lastUsed}
                  </TableCell>
                  <TableCell sx={cellSx}>
                    <Chip
                      label={item.status}
                      size='small'
                      sx={{
                        height: 21,
                        fontSize: 11,
                        fontWeight: 600,
                        backgroundColor:
                          item.status === 'Active' ? '#dff2eb' : '#eceef1',
                        color: item.status === 'Active' ? '#16805d' : '#697386'
                      }}
                    />
                  </TableCell>
                  <TableCell sx={cellSx}>
                    {item.status === 'Active' && (
                      <Button
                        size='small'
                        color='error'
                        variant='outlined'
                        onClick={() => revokeKey(item.id)}
                        sx={{
                          textTransform: 'none',
                          fontSize: 11.5,
                          minWidth: 0
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography sx={{ fontSize: 12, color: '#929baa', mt: 1.2 }}>
          Keys are stored hashed; only the prefix is shown after creation.
        </Typography>
      </Paper>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth='xs'
      >
        <DialogTitle sx={{ fontSize: 17, fontWeight: 700 }}>
          Create API key
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              size='small'
              label='Key name'
              value={keyName}
              onChange={event => setKeyName(event.target.value)}
              fullWidth
            />
            <Select
              size='small'
              value={scope}
              onChange={event => setScope(event.target.value)}
              fullWidth
            >
              <MenuItem value='tickets:read'>tickets:read</MenuItem>
              <MenuItem value='tickets:write'>tickets:write</MenuItem>
              <MenuItem value='tickets:read, tickets:write'>
                tickets:read, tickets:write
              </MenuItem>
            </Select>
            <Alert severity='info'>
              Demo only: connect your backend to securely generate and store
              real API keys.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            variant='contained'
            disableElevation
            onClick={handleCreateKey}
            disabled={!keyName.trim()}
            sx={{ textTransform: 'none' }}
          >
            Create key
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}

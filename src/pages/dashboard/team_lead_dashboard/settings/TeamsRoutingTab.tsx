import {
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'

const teams = [
  {
    team: 'Customer care',
    lead: 'Priya Nair',
    members: 2,
    openTickets: 19,
    atRisk: 1
  },
  {
    team: 'Billing',
    lead: 'Ananya Iyer',
    members: 2,
    openTickets: 14,
    atRisk: 2
  },
  {
    team: 'Logistics',
    lead: 'Karthik Rao',
    members: 2,
    openTickets: 23,
    atRisk: 4
  },
  {
    team: 'Tech support',
    lead: 'Rahul Menon',
    members: 2,
    openTickets: 17,
    atRisk: 6
  }
]

const fallbackRules = [
  { when: 'Mentions refund, charged, invoice, GST, UPI', routeTo: 'Billing' },
  {
    when: 'Mentions tracking, courier, delivered, address',
    routeTo: 'Logistics'
  },
  {
    when: 'Mentions login, OTP, crash, error, coupon',
    routeTo: 'Tech support'
  },
  { when: 'Anything else', routeTo: 'Customer care' }
]

const cardSx = {
  border: '1px solid #dfe3eb',
  borderRadius: 2,
  p: 2,
  backgroundColor: '#ffffff',
  textAlign: 'start'
}

const headerCellSx = {
  color: '#ffffff',
  backgroundColor: '#202b3d',
  fontSize: 11.5,
  fontWeight: 700,
  py: 1,
  px: 1.5,
  whiteSpace: 'nowrap' as const,
  borderBottom: 'none'
}

const bodyCellSx = {
  fontSize: 13,
  color: '#303b4c',
  py: 1,
  px: 1.5
}

export default function TeamsRoutingTab () {
  return (
    <Stack spacing={2}>
      <Paper elevation={0} sx={cardSx}>
        <Typography
          sx={{ fontSize: 15, fontWeight: 700, color: '#202b3d', mb: 1.5 }}
        >
          Teams
        </Typography>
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
                <TableCell sx={headerCellSx}>TEAM</TableCell>
                <TableCell sx={headerCellSx}>LEAD</TableCell>
                <TableCell align='right' sx={headerCellSx}>
                  MEMBERS
                </TableCell>
                <TableCell align='right' sx={headerCellSx}>
                  OPEN TICKETS
                </TableCell>
                <TableCell align='right' sx={headerCellSx}>
                  AT RISK
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {teams.map((team, index) => (
                <TableRow
                  key={team.team}
                  sx={{
                    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f5f6f9',
                    '&:last-child td': { borderBottom: 0 }
                  }}
                >
                  <TableCell
                    sx={{ ...bodyCellSx, fontWeight: 700, color: '#202b3d' }}
                  >
                    {team.team}
                  </TableCell>
                  <TableCell sx={bodyCellSx}>{team.lead}</TableCell>
                  <TableCell align='right' sx={bodyCellSx}>
                    {team.members}
                  </TableCell>
                  <TableCell align='right' sx={bodyCellSx}>
                    {team.openTickets}
                  </TableCell>
                  <TableCell
                    align='right'
                    sx={{ ...bodyCellSx, fontWeight: 700, color: '#c62828' }}
                  >
                    {team.atRisk}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper elevation={0} sx={cardSx}>
        <Typography
          sx={{ fontSize: 15, fontWeight: 700, color: '#202b3d', mb: 1.5 }}
        >
          Fallback routing rules
        </Typography>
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
                <TableCell sx={{ ...headerCellSx, width: '75%' }}>
                  WHEN
                </TableCell>
                <TableCell sx={headerCellSx}>ROUTE TO</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fallbackRules.map((rule, index) => (
                <TableRow
                  key={rule.when}
                  sx={{
                    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f5f6f9',
                    '&:last-child td': { borderBottom: 0 }
                  }}
                >
                  <TableCell
                    sx={{ ...bodyCellSx, fontWeight: 600, color: '#202b3d' }}
                  >
                    {rule.when}
                  </TableCell>
                  <TableCell sx={bodyCellSx}>{rule.routeTo}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography sx={{ fontSize: 12, color: '#929baa', mt: 1.2 }}>
          Used when AI confidence is below the threshold or the AI provider is
          unavailable.
        </Typography>
      </Paper>
    </Stack>
  )
}

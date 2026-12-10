import { useState } from 'react'
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination
} from '@mui/material'

import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined'
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined'
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlined'

interface Ticket {
  id: string
  subject: string
  customer: string
  channel: string
  priority: string
  status: string
  category: string
  confidence: string
  team: string
  assignee: string
  slaStatus: string
  slaTime: string
  updated: string
}

const tickets: Ticket[] = [
  {
    id: 'SIQ-10361',
    subject: 'Delivery delayed again for #4652278',
    customer: 'Deepak Mukherjee',
    channel: 'Email',
    priority: 'P3 Normal',
    status: 'Open',
    category: 'Orders & delivery',
    confidence: '0.61',
    team: 'Logistics',
    assignee: 'Karthik Rao',
    slaStatus: 'At risk',
    slaTime: '16h 20m left',
    updated: '2d ago'
  },
  {
    id: 'SIQ-10355',
    subject: 'Charged twice for order #4546157',
    customer: 'Rajesh Chatterjee',
    channel: 'Email',
    priority: 'P3 Normal',
    status: 'Open',
    category: 'Billing & payments',
    confidence: '0.81',
    team: 'Billing',
    assignee: 'Vikram Shetty',
    slaStatus: 'At risk',
    slaTime: '6h 25m left',
    updated: '2d ago'
  },
  {
    id: 'SIQ-10354',
    subject: 'Order #4758583 stuck in transit',
    customer: 'Imran Hegde',
    channel: 'Email',
    priority: 'P3 Normal',
    status: 'Open',
    category: 'Orders & delivery',
    confidence: '0.78',
    team: 'Logistics',
    assignee: 'Meera Joshi',
    slaStatus: 'At risk',
    slaTime: '4h 52m left',
    updated: '2d ago'
  },
  {
    id: 'SIQ-10352',
    subject: 'Item arrived damaged',
    customer: 'Rohan Sharma',
    channel: 'Widget',
    priority: 'P3 Normal',
    status: 'Open',
    category: 'Returns & refunds',
    confidence: '0.78',
    team: 'Customer care',
    assignee: 'Priya Nair',
    slaStatus: 'At risk',
    slaTime: '1h 9m left',
    updated: '2d ago'
  },
  {
    id: 'SIQ-10351',
    subject: 'Charged twice for order #4881481',
    customer: 'Varun Hegde',
    channel: 'Portal',
    priority: 'P3 Normal',
    status: 'Open',
    category: 'Billing & payments',
    confidence: '0.76',
    team: 'Billing',
    assignee: 'Ananya Iyer',
    slaStatus: 'Breached',
    slaTime: '21m overdue',
    updated: '1d ago'
  }
]

const policies = [
  { priority: 'P1 Urgent', response: '1h 0m', resolution: '8h 0m', open: 7 },
  { priority: 'P2 High', response: '4h 0m', resolution: '1d 0h', open: 25 },
  { priority: 'P3 Normal', response: '8h 0m', resolution: '3d 0h', open: 33 },
  { priority: 'P4 Low', response: '1d 0h', resolution: '5d 0h', open: 20 }
]

const escalationRules = [
  {
    when: 'SLA at risk (25% of time left)',
    then: 'Notify assignee in-app and by email'
  },
  {
    when: 'SLA breached',
    then: 'Notify team lead; post to #support-escalations on Slack'
  },
  {
    when: 'P1 or P2 with Angry sentiment',
    then: 'Alert team lead immediately'
  },
  {
    when: 'Breached for 2 hours',
    then: 'Raise priority one level and reassign to team lead'
  }
]

function SLAMonitor () {
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [filter, setFilter] = useState('All')
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)

  const filteredTickets = tickets.filter(
    ticket => filter === 'All' || ticket.slaStatus === filter
  )

  const getPriorityColor = (priority: string) => {
    if (priority.includes('Urgent')) return 'error'
    if (priority.includes('High')) return 'warning'
    if (priority.includes('Low')) return 'default'
    return 'primary'
  }

  const getSlaColor = (status: string) => {
    return status === 'Breached' ? 'error' : 'warning'
  }

  const handleFilter = (value: string) => {
    setFilter(value)
    setPage(0)
  }

  const paginatedTickets = filteredTickets.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  )

  return (
    <Box
      component='main'
      sx={{
        minHeight: '100vh',
        backgroundColor: '#f5f7fb',
        padding: { xs: 2, md: 3 },
        fontFamily: 'Arial, sans-serif'
      }}
    >
      {/* Page Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 2
        }}
      >
        <Box>
          <Typography variant='h5' sx={{ fontWeight: 700, color: '#172033' }}>
            SLA monitor
          </Typography>

          <Typography sx={{ fontSize: 13, color: '#64748b', marginTop: 0.5 }}>
            Business-hours SLA clocks with automatic escalation
          </Typography>
        </Box>
      </Box>

      {/* Notice */}
      <Paper
        elevation={0}
        sx={{
          padding: 1.5,
          marginBottom: 2.5,
          backgroundColor: '#fff8e6',
          border: '1px solid #f5dfa0',
          borderRadius: 2
        }}
      >
        <Typography sx={{ fontSize: 13, color: '#8a6415' }}>
          This prototype counts calendar minutes. The real service counts only
          the team's business hours and pauses while a ticket is Pending
          (FR-SLA-02).
        </Typography>
      </Paper>

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ marginBottom: 3 }}>
        {[
          {
            title: 'On track',
            value: '50',
            subtitle: 'open tickets',
            color: '#16a36a',
            // icon: <CheckCircleOutlineIcon />,
            filter: 'All'
          },
          {
            title: 'At risk',
            value: '11',
            subtitle: 'under 25% of time left',
            color: '#d99416',
            // icon: <WarningAmberOutlinedIcon />,
            filter: 'At risk'
          },
          {
            title: 'Breached',
            value: '4',
            subtitle: 'escalated to team leads',
            color: '#dc4444',
            // icon: <ErrorOutlineOutlinedIcon />,
            filter: 'Breached'
          },
          {
            title: 'Paused',
            value: '20',
            subtitle: 'waiting on customer',
            color: '#64748b',
            // icon: <PauseCircleOutlineIcon />,
            filter: 'All'
          },
          {
            title: 'Compliance (14d)',
            value: '88%',
            subtitle: 'closed tickets that met SLA',
            color: '#4778c7',
            // icon: <TrendingUpIcon />,
            filter: 'All'
          }
        ].map(item => (
          <Grid size={{ sm: 12, md: 2.4, xs: 12 }} key={item.title}>
            <Paper
              elevation={0}
              onClick={() => handleFilter(item.filter)}
              sx={{
                padding: 1,
                height: '100%',
                border: '1px solid #e5e7eb',
                borderLeft: `4px solid ${item.color}`,
                borderRadius: 2,
                cursor:
                  item.title === 'At risk' || item.title === 'Breached'
                    ? 'pointer'
                    : 'default',
                transition: '0.2s',
                '&:hover': {
                  boxShadow: '0 3px 12px rgba(0,0,0,0.08)'
                }
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <Typography sx={{ fontSize: 13, color: '#64748b' }}>
                  {item.title}
                </Typography>

                {/* <Box sx={{ color: item.color, display: 'flex' }}>
                  {item.icon}
                </Box> */}
              </Box>

              <Typography
                sx={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: item.color,
                  marginTop: 1
                }}
              >
                {item.value}
              </Typography>

              <Typography sx={{ fontSize: 12, color: '#64748b' }}>
                {item.subtitle}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Needs Action Now */}
      <Paper
        elevation={0}
        sx={{
          border: '1px solid #e5e7eb',
          borderRadius: 2,
          overflow: 'hidden',
          marginBottom: 2,
          marginTop: 6
        }}
      >
        <Box
          sx={{
            padding: 2,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid #edf0f4'
          }}
        >
          <Typography sx={{ fontSize: 16, fontWeight: 700 }}>
            Needs action now
          </Typography>

          <Chip
            label={filter === 'All' ? 'All tickets' : filter}
            size='small'
            onDelete={filter !== 'All' ? () => handleFilter('All') : undefined}
            color={filter === 'Breached' ? 'error' : 'warning'}
            variant='outlined'
          />
        </Box>

        <TableContainer sx={{ overflowX: 'auto' }}>
          <Table size='small' sx={{ minWidth: 1050 }}>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                {[
                  'Ticket',
                  'Priority',
                  'Status',
                  'Category (AI)',
                  'Team',
                  'Assignee',
                  'SLA',
                  'Updated'
                ].map(heading => (
                  <TableCell
                    key={heading}
                    align={heading === 'Updated' ? 'right' : 'left'}
                    sx={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#64748b',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {paginatedTickets.map(ticket => (
                <TableRow
                  key={ticket.id}
                  hover
                  onClick={() => setSelectedTicket(ticket)}
                  sx={{
                    cursor: 'pointer',
                    '&:hover': { backgroundColor: '#f8fafc' }
                  }}
                >
                  <TableCell>
                    <Typography sx={{ fontSize: 11, color: '#64748b' }}>
                      {ticket.id}
                    </Typography>

                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                      {ticket.subject}
                    </Typography>

                    <Typography sx={{ fontSize: 11, color: '#64748b' }}>
                      {ticket.customer} · {ticket.channel}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={ticket.priority}
                      size='small'
                      color={getPriorityColor(ticket.priority)}
                      variant='outlined'
                    />
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={ticket.status}
                      size='small'
                      variant='outlined'
                    />
                  </TableCell>

                  <TableCell>
                    <Typography sx={{ fontSize: 12 }}>
                      {ticket.category}
                    </Typography>
                    <Typography sx={{ fontSize: 11, color: '#64748b' }}>
                      confidence {ticket.confidence}
                    </Typography>
                  </TableCell>

                  <TableCell sx={{ fontSize: 13 }}>{ticket.team}</TableCell>

                  <TableCell sx={{ fontSize: 13 }}>{ticket.assignee}</TableCell>

                  <TableCell>
                    <Chip
                      label={ticket.slaStatus}
                      size='small'
                      color={getSlaColor(ticket.slaStatus)}
                    />
                    <Typography
                      sx={{ fontSize: 11, color: '#64748b', mt: 0.5 }}
                    >
                      {ticket.slaTime}
                    </Typography>
                  </TableCell>

                  <TableCell align='right' sx={{ fontSize: 12 }}>
                    {ticket.updated}
                  </TableCell>
                </TableRow>
              ))}

              {paginatedTickets.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align='center'>
                    No tickets found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component='div'
          count={filteredTickets.length}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50]}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={event => {
            setRowsPerPage(Number(event.target.value))
            setPage(0)
          }}
        />
      </Paper>

      {/* Ticket Details */}
      {selectedTicket && (
        <Paper
          elevation={0}
          sx={{
            padding: 2,
            border: '1px solid #e5e7eb',
            borderRadius: 2,
            marginBottom: 2
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <Typography sx={{ fontWeight: 700 }}>
              Ticket details - {selectedTicket.id}
            </Typography>

            <Chip
              label='Close'
              clickable
              onClick={() => setSelectedTicket(null)}
              variant='outlined'
            />
          </Box>

          <Typography sx={{ mt: 2, fontWeight: 600 }}>
            {selectedTicket.subject}
          </Typography>

          <Typography sx={{ mt: 1, fontSize: 13, color: '#64748b' }}>
            Customer: {selectedTicket.customer}
          </Typography>

          <Typography sx={{ fontSize: 13, color: '#64748b' }}>
            Team: {selectedTicket.team}
          </Typography>

          <Typography sx={{ fontSize: 13, color: '#64748b' }}>
            Assignee: {selectedTicket.assignee}
          </Typography>
        </Paper>
      )}

      {/* SLA Policy and Business Hours */}
      <Grid container spacing={2} sx={{ marginTop: 1 }}>
        {/* SLA Policy */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper
            elevation={0}
            sx={{
              border: '1px solid #e5e7eb',
              borderRadius: 2,
              overflow: 'hidden',
              height: '100%'
            }}
          >
            <Box sx={{ padding: 2, borderBottom: '1px solid #edf0f4' }}>
              <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
                SLA policy · Standard
              </Typography>
            </Box>

            <TableContainer>
              <Table size='small'>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                    <TableCell>Priority</TableCell>
                    <TableCell align='right'>First response</TableCell>
                    <TableCell align='right'>Resolution</TableCell>
                    <TableCell align='right'>Open now</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {policies.map(policy => (
                    <TableRow key={policy.priority}>
                      <TableCell>
                        <Chip
                          label={policy.priority}
                          size='small'
                          color={getPriorityColor(policy.priority)}
                          variant='outlined'
                        />
                      </TableCell>
                      <TableCell align='right'>{policy.response}</TableCell>
                      <TableCell align='right'>{policy.resolution}</TableCell>
                      <TableCell align='right'>{policy.open}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography sx={{ padding: 2, fontSize: 12, color: '#64748b' }}>
              Business-plan customers get half these targets.
            </Typography>
          </Paper>
        </Grid>

        {/* Business Hours */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper
            elevation={0}
            sx={{
              border: '1px solid #e5e7eb',
              borderRadius: 2,
              overflow: 'hidden',
              height: '100%'
            }}
          >
            <Box sx={{ padding: 2, borderBottom: '1px solid #edf0f4' }}>
              <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
                Business hours
              </Typography>
            </Box>

            <Box sx={{ padding: 2 }}>
              {[
                ['Customer care, Billing', 'Mon–Sat, 09:00–19:00 IST'],
                ['Logistics', 'Mon–Sun, 08:00–20:00 IST'],
                ['Tech support', '24×7 for P1, else Mon–Fri 09:00–18:00 IST'],
                ['Holidays', '25 Dec, 26 Jan, 15 Aug, 2 Oct']
              ].map(([label, value]) => (
                <Box
                  key={label}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1,
                    py: 1.5,
                    borderBottom: '1px solid #edf0f4'
                  }}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {label}
                  </Typography>

                  <Typography sx={{ fontSize: 13, color: '#64748b' }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Escalation Rules */}
      <Paper
        elevation={0}
        sx={{
          marginTop: 2,
          border: '1px solid #e5e7eb',
          borderRadius: 2,
          overflow: 'hidden'
        }}
      >
        <Box sx={{ padding: 2, borderBottom: '1px solid #edf0f4' }}>
          <Typography sx={{ fontSize: 15, fontWeight: 700 }}>
            Escalation rules
          </Typography>
        </Box>

        <TableContainer>
          <Table size='small'>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f8fafc' }}>
                <TableCell sx={{ fontWeight: 700 }}>When</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Then</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {escalationRules.map((rule, index) => (
                <TableRow key={index}>
                  <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>
                    {rule.when}
                  </TableCell>
                  <TableCell sx={{ fontSize: 13 }}>{rule.then}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  )
}

export default SLAMonitor

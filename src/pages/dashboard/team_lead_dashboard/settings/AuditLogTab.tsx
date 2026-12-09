import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Typography
} from '@mui/material'
import { useState } from 'react'

interface AuditLogItem {
  id: number
  when: string
  who: string
  action: string
  details: string
  createdAt: string
}

const auditEntries: AuditLogItem[] = [
  {
    id: 1,
    when: '12m ago',
    who: 'Priya Nair',
    action: 'Changed AI confidence threshold',
    details: '0.70 → 0.75',
    createdAt: '2026-12-07T17:05:00'
  },
  {
    id: 2,
    when: '1h ago',
    who: 'Ananya Iyer',
    action: 'Published article',
    details: 'Duplicate or double charges',
    createdAt: '2026-12-07T16:17:00'
  },
  {
    id: 3,
    when: '5h ago',
    who: 'Priya Nair',
    action: 'Created API key',
    details: 'Website widget',
    createdAt: '2026-12-07T12:17:00'
  },
  {
    id: 4,
    when: '1d ago',
    who: 'Rahul Menon',
    action: 'Updated escalation rule',
    details: 'SLA breached → Slack',
    createdAt: '2026-12-06T17:17:00'
  },
  {
    id: 5,
    when: '2d ago',
    who: 'Platform admin',
    action: 'Break-glass access',
    details: 'SIQ-10322 (support request #771)',
    createdAt: '2026-12-05T17:17:00'
  },
  {
    id: 6,
    when: '2d ago',
    who: 'Priya Nair',
    action: 'Invited user',
    details: 'Arjun Das (Agent)',
    createdAt: '2026-12-05T15:17:00'
  }
]

const AuditLogTab = () => {
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const [order, setOrder] = useState<'asc' | 'desc'>('asc')

  const handleSort = () => {
    setOrder(previous => (previous === 'asc' ? 'desc' : 'asc'))
  }

  const sortedData = [...auditEntries].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime()
    const timeB = new Date(b.createdAt).getTime()

    return order === 'asc' ? timeA - timeB : timeB - timeA
  })

  const displayedRows = sortedData.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  )

  const handleChangePage = (
    _event: React.MouseEvent<HTMLButtonElement> | null,
    newPage: number
  ) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10))
    setPage(0)
  }

  return (
    <Paper
      elevation={0}
      sx={{
        width: '100%',
        border: '1px solid #dfe3eb',
        borderRadius: 2,
        p: 2,
        backgroundColor: '#ffffff'
      }}
    >
      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 700,
          color: '#202b3d',
          mb: 1.5
        }}
      >
        Audit log
      </Typography>

      <TableContainer
        sx={{
          border: '1px solid #dfe3eb',
          borderRadius: 2,
          overflowX: 'auto'
        }}
      >
        <Table
          size='small'
          sx={{
            minWidth: 650,
            borderCollapse: 'collapse'
          }}
        >
          {/* Table Header */}
          <TableHead>
            <TableRow
              sx={{
                backgroundColor: '#202c3c'
              }}
            >
              <TableCell sx={headerCellStyle}>
                <TableSortLabel
                  active
                  direction={order}
                  onClick={handleSort}
                  sx={{
                    color: '#ffffff !important',
                    '& .MuiTableSortLabel-icon': {
                      color: '#ffffff !important'
                    }
                  }}
                >
                  WHEN
                </TableSortLabel>
              </TableCell>

              <TableCell sx={headerCellStyle}>WHO</TableCell>

              <TableCell sx={headerCellStyle}>ACTION</TableCell>

              <TableCell sx={headerCellStyle}>DETAILS</TableCell>
            </TableRow>
          </TableHead>

          {/* Table Body */}
          <TableBody>
            {displayedRows.map((row, index) => (
              <TableRow
                key={row.id}
                sx={{
                  backgroundColor: index % 2 === 0 ? '#ffffff' : '#f5f7fa',
                  '&:hover': {
                    backgroundColor: '#edf3fa'
                  }
                }}
              >
                <TableCell sx={bodyCellStyle}>{row.when}</TableCell>

                <TableCell
                  sx={{
                    ...bodyCellStyle,
                    fontWeight: 700
                  }}
                >
                  {row.who}
                </TableCell>

                <TableCell sx={bodyCellStyle}>{row.action}</TableCell>

                <TableCell sx={bodyCellStyle}>{row.details}</TableCell>
              </TableRow>
            ))}

            {displayedRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} align='center' sx={{ py: 4 }}>
                  No audit records found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        <TablePagination
          component='div'
          count={auditEntries.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25]}
          labelRowsPerPage='Rows per page:'
          sx={{
            borderTop: '1px solid #e1e4e9',
            '& .MuiTablePagination-toolbar': {
              minHeight: 48,
              fontSize: 12
            },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows':
              {
                fontSize: 12,
                color: '#697386'
              }
          }}
        />
      </TableContainer>

      <Typography
        sx={{
          fontSize: 12,
          color: '#929baa',
          mt: 1.5
        }}
      >
        Append-only; kept for one year.
      </Typography>
    </Paper>
  )
}

const headerCellStyle = {
  color: '#ffffff',
  fontSize: 11,
  fontWeight: 700,
  py: 1.2,
  whiteSpace: 'nowrap'
}

const bodyCellStyle = {
  color: '#263244',
  fontSize: 13,
  py: 1.1,
  borderBottom: '1px solid #e1e4e9'
}

export default AuditLogTab

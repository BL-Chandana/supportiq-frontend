import { useState } from 'react'
import { Alert, Box, Snackbar, Tab, Tabs } from '@mui/material'
import AISettingsTab from './AISettingsTab'
import TeamsRoutingTab from './TeamsRoutingTab'
import AuditLogTab from './AuditLogTab'
import ChannelsApiKeysTab from './ChannelsAPIKeysTab'

const tabs = [
  'AI settings',
  'Teams and routing',
  'Channels and API keys',
  'Audit log'
]

export default function Settings () {
  const [activeTab, setActiveTab] = useState(0)
  const [snackbarOpen, setSnackbarOpen] = useState(false)

  const handleSave = (settings: unknown) => {
    console.log('Settings:', settings)
    // Replace with your backend API call.
    setSnackbarOpen(true)
  }

  return (
    <Box
      sx={{
        minHeight: '100%',
        width: '100%',
        backgroundColor: '#f4f5f9',
        p: { xs: 2, sm: 3 },
        boxSizing: 'border-box'
      }}
    >
      <div>
        <h2>Settings</h2>
        <p>ABC Retail.Tenant Admin</p>
      </div>

      <Box sx={{ borderBottom: '1px solid #dfe3eb', mb: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value: number) => setActiveTab(value)}
          variant='scrollable'
          scrollButtons='auto'
          sx={{
            minHeight: 42,
            '& .MuiTab-root': {
              minHeight: 42,
              textTransform: 'none',
              fontSize: 14,
              fontWeight: 600,
              color: '#596477',
              px: 2
            },
            '& .Mui-selected': { color: '#1769b2' },
            '& .MuiTabs-indicator': {
              backgroundColor: '#1769b2',
              height: 2
            }
          }}
        >
          {tabs.map(tab => (
            <Tab key={tab} label={tab} />
          ))}
        </Tabs>
      </Box>

      {activeTab === 0 && <AISettingsTab onSave={handleSave} />}
      {activeTab === 1 && <TeamsRoutingTab />}
      {activeTab === 2 && <ChannelsApiKeysTab />}
      {activeTab === 3 && <AuditLogTab />}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity='success' onClose={() => setSnackbarOpen(false)}>
          Settings saved successfully!
        </Alert>
      </Snackbar>
    </Box>
  )
}

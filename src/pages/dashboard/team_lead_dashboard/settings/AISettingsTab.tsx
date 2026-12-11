import { useState } from 'react'
import {
  Box,
  Button,
  FormControl,
  MenuItem,
  Paper,
  Select,
  Slider,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material'

type Props = {
  onSave: (settings: unknown) => void
}

const cardSx = {
  border: '1px solid #dfe3eb',
  borderRadius: 2,
  p: 2,
  backgroundColor: '#ffffff',
  textAlign: 'start'
}

export default function AISettingsTab ({ onSave }: Props) {
  const [aiTriage, setAiTriage] = useState(true)
  const [aiReplyDrafts, setAiReplyDrafts] = useState(true)
  const [portalAnswers, setPortalAnswers] = useState(true)
  const [autoRoute, setAutoRoute] = useState(0.75)
  const [articleRelevance, setArticleRelevance] = useState(0.5)
  const [provider, setProvider] = useState('azure')
  const [monthlyBudget, setMonthlyBudget] = useState('2000000')

  const featureItems = [
    {
      title: 'AI triage',
      description: 'Classify, prioritize and route new tickets.',
      checked: aiTriage,
      onChange: setAiTriage
    },
    {
      title: 'AI reply drafts',
      description: 'Agents can draft replies grounded in the knowledge base.',
      checked: aiReplyDrafts,
      onChange: setAiReplyDrafts
    },
    {
      title: 'Portal AI answers',
      description:
        'Customers get an AI answer with sources before raising a ticket.',
      checked: portalAnswers,
      onChange: setPortalAnswers
    }
  ]

  const handleSave = () =>
    onSave({
      aiTriage,
      aiReplyDrafts,
      portalAnswers,
      autoRoute,
      articleRelevance,
      provider,
      monthlyBudget
    })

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
            sx={{ fontSize: 15, fontWeight: 700, mb: 1.5, color: '#202b3d' }}
          >
            Features
          </Typography>
          {featureItems.map(item => (
            <Box
              key={item.title}
              sx={{
                py: 1.3,
                borderTop: '1px solid #e1e4e9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2
              }}
            >
              <Box>
                <Typography
                  sx={{ fontSize: 14, fontWeight: 700, color: '#202b3d' }}
                >
                  {item.title}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: '#697386', mt: 0.3 }}>
                  {item.description}
                </Typography>
              </Box>
              <Switch
                checked={item.checked}
                onChange={event => item.onChange(event.target.checked)}
              />
            </Box>
          ))}
        </Paper>

        <Paper elevation={0} sx={cardSx}>
          <Typography
            sx={{ fontSize: 15, fontWeight: 700, mb: 1.5, color: '#202b3d' }}
          >
            Thresholds
          </Typography>
          <Box sx={{ mb: 2 }}>
            <Typography sx={{ fontSize: 12.5, color: '#596477' }}>
              Auto-route when confidence is at least{' '}
              <b>{autoRoute.toFixed(2)}</b>
            </Typography>
            <Slider
              value={autoRoute}
              min={0}
              max={1}
              step={0.01}
              onChange={(_, value) => setAutoRoute(value as number)}
              sx={{ color: '#1769b2', py: 0.8 }}
            />
            <Typography sx={{ fontSize: 12, color: '#697386' }}>
              {Math.round(autoRoute * 68)}% of the last 14 days' tickets would
              have been routed automatically.
            </Typography>
          </Box>
          <Typography sx={{ fontSize: 12.5, color: '#596477' }}>
            Minimum article relevance for drafts{' '}
            <b>{articleRelevance.toFixed(2)}</b>
          </Typography>
          <Slider
            value={articleRelevance}
            min={0}
            max={1}
            step={0.01}
            onChange={(_, value) => setArticleRelevance(value as number)}
            sx={{ color: '#1769b2', py: 0.8 }}
          />
          <Typography sx={{ fontSize: 12, color: '#697386' }}>
            Below this, the AI answers "no grounded answer" instead of writing.
          </Typography>
        </Paper>
      </Box>

      <Paper elevation={0} sx={cardSx}>
        <Typography
          sx={{ fontSize: 15, fontWeight: 700, mb: 1.5, color: '#202b3d' }}
        >
          Provider and budget
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'minmax(200px, 292px) minmax(180px, 213px) auto'
            },
            gap: 1.5,
            alignItems: 'end'
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 12.5, color: '#596477', mb: 0.5 }}>
              Model provider
            </Typography>
            <FormControl fullWidth size='small'>
              <Select
                value={provider}
                onChange={event => setProvider(event.target.value)}
                sx={{ fontSize: 14 }}
              >
                <MenuItem value='azure' sx={{ fontSize: 14 }}>
                  Azure OpenAI (production)
                </MenuItem>
                <MenuItem value='openai' sx={{ fontSize: 14 }}>
                  OpenAI
                </MenuItem>
                <MenuItem value='other' sx={{ fontSize: 14 }}>
                  Ollama, local model(development)
                </MenuItem>
              </Select>
            </FormControl>
          </Box>
          <Box>
            <Typography sx={{ fontSize: 12.5, color: '#596477', mb: 0.5 }}>
              Monthly token budget
            </Typography>
            <TextField
              fullWidth
              size='small'
              type='number'
              value={monthlyBudget}
              onChange={event => setMonthlyBudget(event.target.value)}
              slotProps={{ htmlInput: { min: 0 } }}
            />
          </Box>
          <Button
            variant='contained'
            onClick={handleSave}
            disableElevation
            sx={{
              height: 37,
              textTransform: 'none',
              fontSize: 13,
              fontWeight: 600,
              justifyContent: 'start',
              width: 'fit-content'
            }}
          >
            Save settings
          </Button>
        </Box>
        <Typography sx={{ fontSize: 12, color: '#929baa', mt: 1.5 }}>
          Admins get an alert at 80% of the budget. Changes are written to the
          audit log.
        </Typography>
      </Paper>
    </Stack>
  )
}

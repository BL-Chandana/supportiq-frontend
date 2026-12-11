import { useEffect, useState, type FormEvent } from 'react'
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Stack,
  MenuItem,
  Chip,
  CircularProgress,
  Divider,
  Dialog,
  DialogActions,
  DialogContent
} from '@mui/material'
import { useAuth } from '../../../auth/AuthProvider'

import AttachFileIcon from '@mui/icons-material/AttachFile'
import {
  CreateTicketRequest,
  TicketMessageResponse,
  TicketPriority,
  TicketResponse,
  TicketSource,
  TicketStatus
} from '../../../types/ticket'
import {
  addTicketMessage,
  createTicket,
  getTicketMessages,
  getTicketsByCustomerEmail
} from '../../../services/ticket/ticketService'
import {
  getUserEmail,
  getUserId,
  getUserName
} from '../../../utils/userStorage'
import { getRelativeTime } from '../../../utils/dateUtils'
import { Article } from '../../../types/article'
import { getArticles } from '../../../services/articles/articleService'

function CustomerDashboard () {
  const { logout } = useAuth()

  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('Orders & delivery')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)

  const [tickets, setTickets] = useState<TicketResponse[]>([])
  const [loading, setLoading] = useState(true)

  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null)

  let selectedTicket = tickets.find(ticket => ticket.id === selectedTicketId)

  const [message, setMessage] = useState('')

  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null)

  useEffect(() => {
    fetchCustomerTickets()
  }, [])
  useEffect(() => {
    fetchArticles()
  }, [])

  const [articles, setArticles] = useState<Article[]>([])

  const fetchArticles = async () => {
    try {
      const response = await getArticles()
      setArticles(response.content)
    } catch (error) {
      console.error('Failed to fetch articles:', error)
    }
  }

  const [messages, setMessages] = useState<TicketMessageResponse[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)

  const [searchQuestion, setSearchQuestion] = useState('')
  const [answerArticle, setAnswerArticle] = useState<Article | null>(null)
  const [noArticleFound, setNoArticleFound] = useState(false)

  const [highlightDescription, setHighlightDescription] = useState(false)
  const fetchTicketMessages = async (ticketId: number) => {
    try {
      setMessagesLoading(true)

      const response = await getTicketMessages(ticketId)

      setMessages(response)
    } catch (error) {
      console.error('Failed to fetch ticket messages:', error)
    } finally {
      setMessagesLoading(false)
    }
  }

  const getStatusColor = (status: TicketResponse['status']) => {
    switch (status) {
      case TicketStatus.OPEN:
        return {
          backgroundColor: '#d8e7f9',
          color: '#0759b4'
        }

      case TicketStatus.PENDING:
        return {
          backgroundColor: '#f1e5d6',
          color: '#b45a00'
        }

      case TicketStatus.RESOLVED:
        return {
          backgroundColor: '#d5eae6',
          color: '#00866e'
        }

      case TicketStatus.CLOSED:
        return {
          backgroundColor: '#d5eae6',
          color: '#00866e'
        }
      case TicketStatus.IN_PROGRESS:
        return {
          backgroundColor: '#d5eae6',
          color: '#00866e'
        }
      default:
        return {}
    }
  }

  const customerName = getUserName()

  // Raise ticket form submission
  const handleSubmitTicket = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!subject.trim() || !description.trim()) {
      return
    }

    if (file && file.size > 10 * 1024 * 1024) {
      alert('File size should not exceed 10 MB')
      return
    }

    try {
      console.log('UserName : ', getUserName())
      console.log('UserEmail: ', getUserEmail())
      const ticketData: CreateTicketRequest = {
        subject: subject.trim(),
        description: description.trim(),
        priority: TicketPriority.HIGH,
        // customerEmail: getUserEmail(),
        // customerName: getUserName(),
        // source: TicketSource.EMAIL,
        category: topic,
        file: file
      }

      const response = await createTicket(ticketData)

      console.log('Ticket created successfully:', response)

      setTickets(prevTickets => [response, ...prevTickets])

      setSubject('')
      setTopic('Orders & delivery')
      setDescription('')
      setFile(null)
    } catch (error) {
      console.error('Error creating ticket:', error)
      alert('Unable to create ticket. Please try again.')
    }
  }

  const fetchCustomerTickets = async () => {
    try {
      setLoading(true)

      const response: TicketResponse[] = await getTicketsByCustomerEmail(
        getUserEmail()
      )

      setTickets(response)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching customer tickets:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    const searchText = searchQuestion.trim().toLowerCase()

    if (!searchText) {
      setAnswerArticle(null)
      setNoArticleFound(false)
      return
    }

    const matchedArticle = articles.find(article =>
      article.title.toLowerCase().includes(searchText)
    )

    if (matchedArticle) {
      setAnswerArticle(matchedArticle)
      setNoArticleFound(false)
    } else {
      setAnswerArticle(null)
      setNoArticleFound(true)
    }
  }

  const handleSendMessage = async () => {
    console.log('Calling addTicketMessage API...')

    // if (!message.trim() || !selectedTicket) return

    const senderId = getUserId()
    console.log('Sender ID:', senderId)

    console.log('Calling addTicketMessage API...')

    if (!selectedTicket) {
      console.log('Ticket not selected')
      return
    }

    try {
      const response = await addTicketMessage(selectedTicket.id, {
        senderType: 'CUSTOMER',
        senderId: getUserId(),
        messageBody: message,
        internal: false
      })

      console.log('API response:', response)

      setMessages(prev => [...prev, response])
      setMessage('')
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }

  const handleSelectTicket = (ticket: TicketResponse) => {
    setSelectedTicketId(selectedTicketId === ticket.id ? null : ticket.id)
    setMessages([])
    fetchTicketMessages(ticket.id)
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundColor: '#f5f7fb',
        fontFamily: 'Arial, sans-serif'
      }}
    >
      {/* Header */}
      <Box
        sx={{
          height: 60,
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1.5
        }}
      >
        {/* Logo and brand */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 30,
              height: 30,
              backgroundColor: '#1765c0',
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}
          >
            <svg
              width='18'
              height='18'
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth='2.2'
              strokeLinecap='round'
              strokeLinejoin='round'
            >
              <path d='M4 5h16v11H9l-5 4z'></path>
              <path d='M9 10.5h6'></path>
            </svg>
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: 700,
                color: '#111827',
                lineHeight: 1.3
              }}
            >
              SupportIQ
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: '#64748b'
              }}
            >
              ABC Retail · help centre
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography
            sx={{
              fontSize: 12,
              color: '#1d4ed8',
              whiteSpace: 'nowrap'
            }}
          >
            View as
          </Typography>
          <Button
            variant='contained'
            disableElevation
            sx={{
              height: 38,
              borderRadius: 1.5,
              border: '1px solid #000000',
              backgroundColor: '#ffffff'
            }}
          >
            <Typography
              sx={{
                color: '#000000',
                fontSize: 14
              }}
            >
              {customerName}
            </Typography>
          </Button>

          <button onClick={logout}>Logout</button>
        </Box>
      </Box>

      {/* Main content */}
      <Box
        sx={{
          width: '100%',
          maxWidth: '1080px',
          mx: 'auto',
          px: { xs: 2, sm: 3 },
          py: { xs: 2, sm: 4 },
          boxSizing: 'border-box'
        }}
      >
        <Paper
          elevation={0}
          sx={{
            backgroundColor: '#2167bd',
            color: '#ffffff',
            borderRadius: 3,
            px: { xs: 3, sm: 5 },
            py: 4
          }}
        >
          <Typography
            component='h1'
            sx={{
              fontSize: { xs: 26, sm: 34 },
              fontWeight: 700,
              letterSpacing: '-0.8px',
              lineHeight: 1.25,
              mb: 0.5
            }}
          >
            How can we help, {customerName.split(' ')[0]}?
          </Typography>

          <Typography
            sx={{
              fontSize: 14,
              mb: 2
            }}
          >
            Search our help articles. If they don't answer it, our team will.
          </Typography>

          {/* Search form */}
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              maxWidth: 680,
              flexDirection: { xs: 'column', sm: 'row' }
            }}
          >
            <TextField
              fullWidth
              value={searchQuestion}
              onChange={e => setSearchQuestion(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSearch()
                }
              }}
              placeholder='For example: my refund has not arrived'
              variant='outlined'
              sx={{
                backgroundColor: '#ffffff',
                borderRadius: 1.5,
                '& .MuiOutlinedInput-root': {
                  height: 49,
                  borderRadius: 1.5,
                  fontSize: 16,
                  '& fieldset': {
                    border: 'none'
                  }
                }
              }}
            />

            <Button
              type='button'
              variant='contained'
              disableElevation
              onClick={handleSearch}
              sx={{
                height: 49,
                minWidth: 120,
                backgroundColor: '#ffffff',
                color: '#1556a8',
                fontSize: 13,
                fontWeight: 600,
                textTransform: 'none',
                borderRadius: 1.5,
                whiteSpace: 'nowrap',
                '&:hover': {
                  backgroundColor: '#f1f5f9'
                }
              }}
            >
              Get an answer
            </Button>
          </Box>
        </Paper>
        {answerArticle && (
          <Paper
            elevation={0}
            sx={{
              mt: 2,
              p: 2,
              border: '1px solid #e0e0e0',
              borderRadius: 2,
              backgroundColor: '#fff'
            }}
          >
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 600,
                color: '#2167c5',
                mb: 1.5
              }}
            >
              ✨ AI-generated answer, based on our help articles
            </Typography>

            {/* {answerArticle.content.map((paragraph, index) => (
              <Typography
                key={index}
                sx={{
                  fontSize: 15,
                  lineHeight: 1.7,
                  color: '#303846',
                  mb: 1.2
                }}
              >
                {paragraph}
              </Typography>
            ))} */}
            {/* Read more */}

            <Typography
              sx={{
                fontSize: 15,
                lineHeight: 1.7,
                color: '#303846',
                mb: 1.2
              }}
            >
              {answerArticle.bodyMd}
            </Typography>
            <Stack
              direction='row'
              sx={{ mb: 2, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
            >
              <Typography
                sx={{
                  fontSize: 13,
                  color: '#687385'
                }}
              >
                Read more
              </Typography>

              <Button
                variant='outlined'
                size='small'
                onClick={() => setSelectedArticle(answerArticle)}
                sx={{
                  textTransform: 'none',
                  color: '#303846',
                  borderColor: '#d0d5dd',
                  borderRadius: 5,
                  fontSize: 12,
                  py: 0.3
                }}
              >
                {answerArticle.title}
              </Button>
            </Stack>

            {/* Feedback */}
            <Stack
              direction='row'
              sx={{
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap'
              }}
            >
              <Typography
                sx={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#303846',
                  mr: 1
                }}
              >
                Did this solve your problem?
              </Typography>

              <Button
                variant='outlined'
                size='small'
                onClick={() => console.log('Problem solved')}
                sx={{
                  textTransform: 'none',
                  fontSize: 12,
                  color: '#2167c5',
                  borderColor: '#2167c5'
                }}
              >
                Yes, thanks
              </Button>

              <Button
                variant='outlined'
                size='small'
                onClick={() => {
                  setSubject(searchQuestion)
                  setHighlightDescription(true)
                }}
                sx={{
                  textTransform: 'none',
                  fontSize: 12,
                  color: '#687385',
                  borderColor: '#d0d5dd'
                }}
              >
                No, I still need help
              </Button>
            </Stack>
          </Paper>
        )}

        {noArticleFound && (
          <Paper
            elevation={0}
            sx={{
              mt: 2,
              p: 2,
              border: '1px solid #e0e0e0',
              borderRadius: 2
            }}
          >
            <Typography color='text.secondary'>
              No matching help article found. Try searching with a different
              article title.
            </Typography>
          </Paper>
        )}
        <Box
          sx={{
            width: '100%',
            mt: 2,
            boxSizing: 'border-box'
          }}
        >
          {/* Main Container */}

          <Box
            sx={{
              mx: 'auto'
            }}
          >
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  md: '1fr 1fr'
                },
                gap: {
                  xs: 3,
                  sm: 3,
                  md: 2
                },
                alignItems: 'stretch'
              }}
            >
              {/* LEFT SIDE - RAISE TICKET */}

              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  border: '1px solid #dce2ec',
                  borderRadius: '11px',
                  height: '100%'
                }}
              >
                <Typography
                  variant='h6'
                  sx={{
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#111827',
                    mb: 2
                  }}
                >
                  Still need help? Raise a ticket
                </Typography>

                <Box
                  component='form'
                  onSubmit={handleSubmitTicket}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5
                  }}
                >
                  {/* Subject */}

                  <Box>
                    <Typography
                      sx={{
                        fontSize: '12px',
                        color: '#344b73',
                        mb: 0.5
                      }}
                    >
                      Subject
                    </Typography>

                    <TextField
                      fullWidth
                      size='small'
                      value={subject}
                      onChange={e => setSubject(e.target.value)}
                      required
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: '#fff'
                        }
                      }}
                    />
                  </Box>

                  {/* Topic */}

                  <Box>
                    <Typography
                      sx={{
                        fontSize: '12px',
                        color: '#344b73',
                        mb: 0.5
                      }}
                    >
                      Topic
                    </Typography>

                    <TextField
                      select
                      fullWidth
                      size='small'
                      value={topic}
                      onChange={e => setTopic(e.target.value)}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: '#fff'
                        }
                      }}
                    >
                      <MenuItem value='Billings & Payments'>
                        Billings & Payments
                      </MenuItem>

                      <MenuItem value='Orders & delivery'>
                        Orders & delivery
                      </MenuItem>

                      <MenuItem value='Returns & refunds'>
                        Returns & refunds
                      </MenuItem>

                      <MenuItem value='Account & login'>
                        Account & login
                      </MenuItem>

                      <MenuItem value='Website & App issues'>
                        Website & App issues
                      </MenuItem>

                      <MenuItem value='Product questions'>
                        Product questions
                      </MenuItem>
                    </TextField>
                  </Box>

                  {/* Description */}

                  <Box>
                    <Typography
                      sx={{
                        fontSize: '12px',
                        color: '#344b73',
                        mb: 0.5
                      }}
                    >
                      Describe the problem
                    </Typography>

                    <TextField
                      fullWidth
                      multiline
                      rows={4}
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      required
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          borderRadius: '6px',
                          fontSize: '14px',
                          backgroundColor: '#fff',

                          '& fieldset': {
                            borderColor: highlightDescription
                              ? '#1976d2'
                              : '#ccc',
                            borderWidth: highlightDescription ? 2 : 1
                          }
                        }
                      }}
                    />
                  </Box>

                  {/* Attachment */}

                  <Box>
                    <Typography
                      sx={{
                        fontSize: '12px',
                        color: '#344b73',
                        mb: 1
                      }}
                    >
                      Attachment (optional, up to 10 MB)
                    </Typography>

                    <Button
                      component='label'
                      variant='outlined'
                      size='small'
                      startIcon={<AttachFileIcon />}
                      sx={{
                        textTransform: 'none',
                        color: '#344b73',
                        borderColor: '#c7d2e3',
                        fontSize: '12px'
                      }}
                    >
                      {file ? file.name : 'Choose file'}

                      <input
                        hidden
                        type='file'
                        accept='image/*,.pdf,.doc,.docx'
                        onChange={e => setFile(e.target.files?.[0] ?? null)}
                      />
                    </Button>
                  </Box>

                  {/* Submit Button */}

                  <Box>
                    <Button
                      type='submit'
                      variant='contained'
                      sx={{
                        backgroundColor: '#1765c9',
                        textTransform: 'none',
                        fontSize: '13px',
                        fontWeight: 600,
                        borderRadius: '6px',
                        px: 2,
                        py: 1,
                        boxShadow: 'none',
                        '&:hover': {
                          backgroundColor: '#0e4fa5',
                          boxShadow: 'none'
                        }
                      }}
                    >
                      Submit ticket
                    </Button>
                  </Box>
                </Box>
              </Paper>

              {/* RIGHT SIDE - MY TICKETS */}

              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  border: '1px solid #dce2ec',
                  borderRadius: '11px',
                  height: '100%'
                }}
              >
                <Typography
                  variant='h6'
                  sx={{
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#111827',
                    mb: 2
                  }}
                >
                  My tickets
                </Typography>
                {loading ? (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: '200px'
                    }}
                  >
                    <CircularProgress size={32} />
                  </Box>
                ) : tickets.length === 0 ? (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      minHeight: '200px'
                    }}
                  >
                    <Typography
                      sx={{
                        color: 'text.secondary',
                        fontSize: '13px'
                      }}
                    >
                      No tickets found
                    </Typography>
                  </Box>
                ) : (
                  <Stack spacing={0.75}>
                    {tickets.map(ticket => (
                      <Box
                        key={ticket.id}
                        onClick={() => handleSelectTicket(ticket)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                          backgroundColor: '#f6f8fb',
                          border: '1px solid #dce2ec',
                          borderRadius: '6px',
                          p: 1,
                          minHeight: '50px'
                        }}
                      >
                        {/* Ticket Information */}

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontSize: '12px',
                              color: '#163b72',
                              lineHeight: 1.5
                            }}
                          >
                            <Box
                              component='span'
                              sx={{
                                fontSize: '11px',
                                color: '#344b73'
                              }}
                            >
                              {ticket.id}
                            </Box>{' '}
                            {ticket.subject}
                          </Typography>

                          <Typography
                            sx={{
                              fontSize: '12px',
                              color: '#64748b',
                              mt: 0.25
                            }}
                          >
                            Updated {getRelativeTime(ticket.updatedAt)}
                          </Typography>
                        </Box>

                        {/* Ticket Status */}

                        <Chip
                          label={ticket.status}
                          size='small'
                          sx={{
                            ...getStatusColor(ticket.status),
                            fontSize: '12px',
                            fontWeight: 600,
                            borderRadius: '13px',
                            height: '30px'
                          }}
                        />
                      </Box>
                    ))}
                  </Stack>
                )}
              </Paper>
            </Box>
          </Box>
        </Box>

        {/* TICKET CONVERSATION CARD */}
        {selectedTicket && (
          <Paper
            elevation={0}
            sx={{
              mt: 6,
              p: 2,
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #dce2ec',
              borderRadius: '11px',
              backgroundColor: '#ffffff'
            }}
          >
            {/* Ticket Header */}
            <Stack
              direction='row'
              sx={{
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2
              }}
            >
              <Typography
                sx={{
                  fontSize: '15px',
                  fontWeight: 600,
                  color: '#111827',
                  lineHeight: 1.5
                }}
              >
                {selectedTicket.id} . {selectedTicket.subject}
              </Typography>

              <Button
                variant='outlined'
                size='small'
                onClick={() => setSelectedTicketId(null)}
                sx={{
                  textTransform: 'none',
                  fontSize: '12px',
                  color: '#475569',
                  borderColor: '#cbd5e1',
                  borderRadius: '6px',
                  flexShrink: 0
                }}
              >
                Close
              </Button>
            </Stack>

            {/* Ticket Status */}
            <Stack
              direction='row'
              sx={{
                // justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2,
                mt: 1,
                mb: 2
              }}
            >
              <Chip
                label={selectedTicket.status}
                size='small'
                sx={{
                  ...getStatusColor(selectedTicket.status),
                  fontSize: '11px',
                  fontWeight: 600,
                  height: '25px',
                  borderRadius: '13px'
                }}
              />

              <Typography
                sx={{
                  fontSize: '12px',
                  color: '#64748b'
                }}
              >
                Created {getRelativeTime(selectedTicket.createdAt)}
              </Typography>
            </Stack>

            <Divider sx={{ mb: 2, borderColor: '#e2e8f0' }} />

            {messagesLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress size={25} />
              </Box>
            ) : messages.length === 0 ? (
              <Typography sx={{ fontSize: '13px', color: '#94a3b8', py: 2 }}>
                No messages yet
              </Typography>
            ) : (
              messages.map(message => (
                <Box
                  key={message.id}
                  sx={{
                    border: '1px solid #dce2ec',
                    borderRadius: '8px',
                    p: 1.5,
                    mb: 1.5,
                    backgroundColor:
                      message.senderType === 'CUSTOMER' ? '#ffffff' : '#f6f8fb',
                    ml: message.senderType === 'AGENT' ? { xs: 1, sm: 4 } : 0
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#163b72'
                    }}
                  >
                    {message.senderType === 'CUSTOMER'
                      ? 'You'
                      : message.senderType}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: '13px',
                      color: '#334155',
                      lineHeight: 1.7,
                      mt: 1
                    }}
                  >
                    {message.messageBody}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: '11px',
                      color: '#94a3b8',
                      textAlign: 'right',
                      mt: 1
                    }}
                  >
                    {getRelativeTime(message.createdAt)}
                  </Typography>
                </Box>
              ))
            )}

            <Divider sx={{ mb: 2, borderColor: '#e2e8f0' }} />

            {/* Reply Section */}
            <Typography
              sx={{
                fontSize: '13px',
                fontWeight: 600,
                color: '#344b73',
                mb: 1
              }}
            >
              Reply
            </Typography>

            <TextField
              fullWidth
              multiline
              minRows={3}
              value={message}
              onChange={event => setMessage(event.target.value)}
              placeholder='Type your reply...'
              size='small'
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '7px',
                  fontSize: '13px',
                  backgroundColor: '#ffffff',
                  '& fieldset': {
                    borderColor: '#dce2ec'
                  },
                  '&:hover fieldset': {
                    borderColor: '#94a3b8'
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#1765c9'
                  }
                }
              }}
            />

            {/* Send Button */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                mt: 1.5
              }}
            >
              <Button
                variant='contained'
                disableElevation
                onClick={() => handleSendMessage()}
                sx={{
                  backgroundColor: '#1765c9',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  textTransform: 'none',
                  borderRadius: '6px',
                  px: 3,
                  '&:hover': {
                    backgroundColor: '#0e4fa5'
                  }
                }}
              >
                Send
              </Button>
            </Box>
          </Paper>
        )}

        {/* Popular Articles Section */}

        <Paper
          elevation={0}
          sx={{
            p: 2,
            mt: 8,

            width: '100%',
            boxSizing: 'border-box',
            border: '1px solid #dce2ec',
            borderRadius: '11px'
          }}
        >
          <Typography
            sx={{
              fontSize: '15px',
              fontWeight: 600,
              color: '#111827',
              mb: 1.5
            }}
          >
            Popular articles
          </Typography>

          <Stack spacing={0.75}>
            {articles.map((article, index) => (
              <Box
                key={index}
                onClick={() => setSelectedArticle(article)}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 2,
                  p: 1,
                  border: '1px solid #dce2ec',
                  borderRadius: '6px',
                  backgroundColor: '#f6f8fb',
                  cursor: 'pointer',
                  '&:hover': {
                    backgroundColor: '#edf2f9'
                  }
                }}
              >
                <Typography
                  sx={{
                    fontSize: '12px',
                    color: '#163b72'
                  }}
                >
                  {article.title}
                </Typography>

                <Typography
                  sx={{
                    fontSize: '12px',
                    color: '#64748b',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {article.category}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Paper>
        <Dialog
          open={selectedArticle !== null}
          onClose={() => setSelectedArticle(null)}
          maxWidth='sm'
          slotProps={{
            paper: {
              sx: {
                borderRadius: 3,
                p: 1
              }
            }
          }}
        >
          {selectedArticle && (
            <>
              <DialogContent sx={{ p: 2 }}>
                <Typography
                  variant='h6'
                  sx={{
                    fontWeight: 700,
                    color: '#202938',
                    mb: 1.5
                  }}
                >
                  {selectedArticle.title}
                </Typography>

                <Stack direction='row' spacing={1} sx={{ mb: 1.5 }}>
                  <Chip
                    label={selectedArticle.category}
                    size='small'
                    sx={{
                      backgroundColor: '#e3f0ff',
                      color: '#2874b8',
                      fontWeight: 600
                    }}
                  />
                </Stack>

                {/* {selectedArticle.content.map((paragraph, index) => (
                  <Typography
                    key={index}
                    sx={{
                      fontSize: 15,
                      lineHeight: 1.7,
                      color: '#303846',
                      mb: 1.2
                    }}
                  >
                    {paragraph}
                  </Typography>
                ))} */}

                <Typography
                  sx={{
                    fontSize: 15,
                    lineHeight: 1.7,
                    color: '#303846',
                    mb: 1.2
                  }}
                >
                  {selectedArticle.bodyMd}
                </Typography>
              </DialogContent>

              <DialogActions
                sx={{ px: 2, pb: 2, justifyContent: 'flex-start' }}
              >
                <Button
                  variant='contained'
                  onClick={() => setSelectedArticle(null)}
                  sx={{
                    textTransform: 'none',
                    backgroundColor: '#2167c5'
                  }}
                >
                  Close
                </Button>
              </DialogActions>
            </>
          )}
        </Dialog>

        {/* Footer Text */}

        <Typography
          sx={{
            mt: 1.5,
            fontSize: '12px',
            color: '#8492a6'
          }}
        >
          Sample help centre for a fictional company. Answers come only from
          published public articles.
        </Typography>
      </Box>
    </Box>
  )
}

export default CustomerDashboard

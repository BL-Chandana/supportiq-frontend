import { getAccessToken } from '../../auth/keycloak'
import {
  CreateTicketMessageRequest,
  CreateTicketRequest,
  TicketMessageResponse,
  TicketResponse
} from '../../types/ticket'
import { apiRequest } from '../api'

export const createTicket = async (
  ticketData: CreateTicketRequest
): Promise<TicketResponse> => {
  const params = new URLSearchParams()

  params.append('subject', ticketData.subject)
  params.append('description', ticketData.description)
  params.append('priority', ticketData.priority)
  params.append('category', ticketData.category)
  // params.append('customerEmail', ticketData.customerEmail)
  // params.append('customerName', ticketData.customerName)

  const formData = new FormData()

  if (ticketData.file) {
    formData.append('file', ticketData.file)
  }

  const response = await apiRequest<TicketResponse>(
    `/api/v1/tickets?${params.toString()}`,
    {
      method: 'POST',
      body: formData
    }
  )

  return response
}

export const getTicketsByCustomerEmail = async (
  email: string
): Promise<TicketResponse[]> => {
  const params = new URLSearchParams({
    email: email
  })

  return apiRequest(`/api/v1/tickets/customer?${params.toString()}`, {
    method: 'GET'
  })
}

export const addTicketMessage = async (
  ticketId: number,
  messageData: CreateTicketMessageRequest
): Promise<TicketMessageResponse> => {
  return apiRequest<TicketMessageResponse>(
    `/api/v1/tickets/${ticketId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify(messageData)
    }
  )
}

export const getTicketMessages = async (
  ticketId: number
): Promise<TicketMessageResponse[]> => {
  return apiRequest<TicketMessageResponse[]>(
    `/api/v1/tickets/${ticketId}/messages`,
    {
      method: 'GET'
    }
  )
}

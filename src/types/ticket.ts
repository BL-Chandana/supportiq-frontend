export enum TicketPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}
export enum TicketSource {
  EMAIL = 'EMAIL',
  WEB = 'WEB'
}

export enum TicketStatus{
  OPEN= "OPEN",
  PENDING= "PENDING",
  RESOLVED = "RESOLVED",
  IN_PROGRESS = "IN_PROGRESS",
  CLOSED = "CLOSED"
}

export interface CreateTicketRequest {
  subject: string
  description: string
  priority: TicketPriority
  // customerEmail: string
  // customerName: string
  // source: TicketSource
  file? : File | null,
  category: string
}

export interface TicketResponse {
  id: number
  ticketNumber: string
  subject: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  source: TicketSource
  customerEmail: string
  assignedAgentId: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateTicketMessageRequest {
  senderType: 'CUSTOMER' | 'AGENT'
  senderId: string
  messageBody: string
  internal: boolean
}

export interface TicketMessageResponse {
  id: number
  ticketId: number
  senderType: 'CUSTOMER' | 'AGENT'
  senderId: string
  messageBody: string
  internal: boolean
  createdAt: string
}

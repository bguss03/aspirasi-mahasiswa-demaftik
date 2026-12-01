import type {
  ApiErrorBody,
  Aspiration,
  CreateAspirationPayload,
  ListAspirationsResponse,
  ReviseAspirationPayload,
  UpdateStatusPayload,
  UpvoteResponse,
} from '../types/aspiration'

const VOTER_KEY = 'dpm_aspirasi_voter_token'
const MY_TICKETS_KEY = 'dpm_aspirasi_my_tickets'

export function getVoterToken(): string {
  let token = localStorage.getItem(VOTER_KEY)
  if (!token || token.length < 8) {
    token =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `voter-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    localStorage.setItem(VOTER_KEY, token)
  }
  return token
}

export function getSavedTickets(): string[] {
  try {
    const raw = localStorage.getItem(MY_TICKETS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function saveTicketCode(ticketCode: string): void {
  const normalized = ticketCode.trim().toUpperCase()
  if (!normalized) return
  const current = getSavedTickets().filter((c) => c !== normalized)
  localStorage.setItem(MY_TICKETS_KEY, JSON.stringify([normalized, ...current].slice(0, 8)))
}

export class ApiRequestError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(status: number, body: ApiErrorBody) {
    super(body.error || 'Terjadi kesalahan saat menghubungi server.')
    this.status = status
    this.fields = body.fields
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('X-Voter-Token', getVoterToken())
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`/api/v1${path}`, { ...init, headers })
  const text = await res.text()
  const parsed = text ? JSON.parse(text) : {}
  if (!res.ok) {
    throw new ApiRequestError(res.status, parsed as ApiErrorBody)
  }
  return parsed as T
}

export interface ListParams {
  category?: string
  q?: string
  sort?: 'newest' | 'popular'
  includeRejected?: boolean
}

export function fetchAspirations(params: ListParams = {}): Promise<ListAspirationsResponse> {
  const sp = new URLSearchParams()
  if (params.category && params.category !== 'Semua') sp.set('category', params.category)
  if (params.q && params.q.trim()) sp.set('q', params.q.trim())
  if (params.sort) sp.set('sort', params.sort)
  if (params.includeRejected) sp.set('include_rejected', 'true')
  const qs = sp.toString()
  return request<ListAspirationsResponse>(`/aspirations${qs ? `?${qs}` : ''}`)
}

export function fetchTicketByCode(ticketCode: string): Promise<Aspiration> {
  const clean = encodeURIComponent(ticketCode.trim().toUpperCase())
  return request<Aspiration>(`/aspirations/${clean}`)
}

export function createAspiration(payload: CreateAspirationPayload): Promise<Aspiration> {
  return request<Aspiration>('/aspirations', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function toggleUpvote(ticketCode: string): Promise<UpvoteResponse> {
  const clean = encodeURIComponent(ticketCode.trim().toUpperCase())
  return request<UpvoteResponse>(`/aspirations/${clean}/upvote`, {
    method: 'POST',
  })
}

export function reviseAspiration(
  ticketCode: string,
  payload: ReviseAspirationPayload,
): Promise<Aspiration> {
  const clean = encodeURIComponent(ticketCode.trim().toUpperCase())
  return request<Aspiration>(`/aspirations/${clean}/revise`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function updateAspirationStatus(
  ticketCode: string,
  passcode: string,
  payload: UpdateStatusPayload,
): Promise<Aspiration> {
  const clean = encodeURIComponent(ticketCode.trim().toUpperCase())
  return request<Aspiration>(`/aspirations/${clean}/status`, {
    method: 'PATCH',
    headers: { 'X-Admin-Passcode': passcode },
    body: JSON.stringify(payload),
  })
}

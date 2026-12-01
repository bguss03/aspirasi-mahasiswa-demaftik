export type AspirationStatus =
  | 'received'
  | 'verified'
  | 'escalated'
  | 'resolved'
  | 'rejected'

export type AspirationCategory =
  | 'Fasilitas'
  | 'Akademik'
  | 'UKT & Beasiswa'
  | 'Kemahasiswaan'
  | 'Kebijakan Kampus'

export type PrivacyMode = 'anonymous' | 'faculty_initial'

export interface TimelineEvent {
  id: number
  aspiration_id: number
  stage: AspirationStatus
  title: string
  note: string
  actor: string
  created_at: string
}

export interface Aspiration {
  id: number
  ticket_code: string
  title: string
  category: AspirationCategory
  location: string
  description: string
  privacy_mode: PrivacyMode
  sender_faculty: string
  attachment_name: string
  current_status: AspirationStatus
  official_response: string
  official_doc_ref: string
  moderation_note: string
  upvote_count: number
  viewer_has_upvoted: boolean
  created_at: string
  updated_at: string
  timeline?: TimelineEvent[]
}

export interface FeedMeta {
  total_public: number
  escalated_count: number
  resolved_count: number
}

export interface ListAspirationsResponse {
  data: Aspiration[]
  meta: FeedMeta
}

export interface CreateAspirationPayload {
  title: string
  category: AspirationCategory
  location: string
  description: string
  privacy_mode: PrivacyMode
  sender_faculty: string
  student_id: string
  attachment_name: string
}

export interface ReviseAspirationPayload {
  title: string
  location: string
  description: string
}

export interface UpdateStatusPayload {
  status: AspirationStatus
  title: string
  note: string
  actor: string
  official_response: string
  official_doc_ref: string
  moderation_note: string
}

export interface UpvoteResponse {
  upvoted: boolean
  upvote_count: number
}

export interface ApiErrorBody {
  error: string
  fields?: Record<string, string>
}

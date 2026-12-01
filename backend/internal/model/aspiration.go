package model

import "time"

var ValidCategories = map[string]bool{
	"Fasilitas":        true,
	"Akademik":         true,
	"UKT & Beasiswa":   true,
	"Kemahasiswaan":    true,
	"Kebijakan Kampus": true,
}

var ValidPrivacyModes = map[string]bool{
	"anonymous":       true,
	"faculty_initial": true,
}

var ValidStatuses = map[string]bool{
	"received":  true,
	"verified":  true,
	"escalated": true,
	"resolved":  true,
	"rejected":  true,
}

type TimelineEvent struct {
	ID           int64     `json:"id"`
	AspirationID int64     `json:"aspiration_id"`
	Stage        string    `json:"stage"`
	Title        string    `json:"title"`
	Note         string    `json:"note"`
	Actor        string    `json:"actor"`
	CreatedAt    time.Time `json:"created_at"`
}

type Aspiration struct {
	ID                int64           `json:"id"`
	TicketCode        string          `json:"ticket_code"`
	Title             string          `json:"title"`
	Category          string          `json:"category"`
	Location          string          `json:"location"`
	Description       string          `json:"description"`
	PrivacyMode       string          `json:"privacy_mode"`
	SenderFaculty     string          `json:"sender_faculty"`
	AttachmentName    string          `json:"attachment_name"`
	CurrentStatus     string          `json:"current_status"`
	OfficialResponse  string          `json:"official_response"`
	OfficialDocRef    string          `json:"official_doc_ref"`
	ModerationNote    string          `json:"moderation_note"`
	UpvoteCount       int             `json:"upvote_count"`
	ViewerHasUpvoted  bool            `json:"viewer_has_upvoted"`
	CreatedAt         time.Time       `json:"created_at"`
	UpdatedAt         time.Time       `json:"updated_at"`
	Timeline          []TimelineEvent `json:"timeline,omitempty"`
}

type FeedMeta struct {
	TotalPublic    int `json:"total_public"`
	EscalatedCount int `json:"escalated_count"`
	ResolvedCount  int `json:"resolved_count"`
}

type ListAspirationsResponse struct {
	Data []Aspiration `json:"data"`
	Meta FeedMeta     `json:"meta"`
}

type CreateAspirationRequest struct {
	Title          string `json:"title"`
	Category       string `json:"category"`
	Location       string `json:"location"`
	Description    string `json:"description"`
	PrivacyMode    string `json:"privacy_mode"`
	SenderFaculty  string `json:"sender_faculty"`
	StudentID      string `json:"student_id"`
	AttachmentName string `json:"attachment_name"`
}

type ReviseAspirationRequest struct {
	Title       string `json:"title"`
	Location    string `json:"location"`
	Description string `json:"description"`
}

type UpdateStatusRequest struct {
	Status           string `json:"status"`
	Title            string `json:"title"`
	Note             string `json:"note"`
	Actor            string `json:"actor"`
	OfficialResponse string `json:"official_response"`
	OfficialDocRef   string `json:"official_doc_ref"`
	ModerationNote   string `json:"moderation_note"`
}

type UpvoteResponse struct {
	Upvoted     bool `json:"upvoted"`
	UpvoteCount int  `json:"upvote_count"`
}

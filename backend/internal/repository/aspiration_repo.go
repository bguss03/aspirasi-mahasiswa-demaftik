package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/dpm-bem/aspirasi-backend/internal/model"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrNotFound     = errors.New("tiket aspirasi tidak ditemukan")
	ErrInvalidState = errors.New("status tiket tidak mengizinkan tindakan ini")
)

type AspirationRepository struct {
	pool *pgxpool.Pool
}

func NewAspirationRepository(pool *pgxpool.Pool) *AspirationRepository {
	return &AspirationRepository{pool: pool}
}

type ListFilter struct {
	Category        string
	Query           string
	Sort            string
	Status          string
	IncludeRejected bool
	VoterToken      string
}

func (r *AspirationRepository) List(ctx context.Context, f ListFilter) (model.ListAspirationsResponse, error) {
	var resp model.ListAspirationsResponse

	err := r.pool.QueryRow(ctx, `
		SELECT
			COUNT(*) FILTER (WHERE current_status <> 'rejected'),
			COUNT(*) FILTER (WHERE current_status = 'escalated'),
			COUNT(*) FILTER (WHERE current_status = 'resolved')
		FROM aspirations
	`).Scan(&resp.Meta.TotalPublic, &resp.Meta.EscalatedCount, &resp.Meta.ResolvedCount)
	if err != nil {
		return resp, fmt.Errorf("query feed meta: %w", err)
	}

	conditions := []string{"1=1"}
	args := []any{f.VoterToken}
	argIdx := 2

	if !f.IncludeRejected && f.Status != "rejected" {
		conditions = append(conditions, "a.current_status <> 'rejected'")
	}
	if f.Category != "" && f.Category != "Semua" {
		conditions = append(conditions, fmt.Sprintf("a.category = $%d", argIdx))
		args = append(args, f.Category)
		argIdx++
	}
	if f.Status != "" {
		conditions = append(conditions, fmt.Sprintf("a.current_status = $%d", argIdx))
		args = append(args, f.Status)
		argIdx++
	}
	if q := strings.TrimSpace(f.Query); q != "" {
		like := "%" + q + "%"
		conditions = append(conditions, fmt.Sprintf(
			"(a.ticket_code ILIKE $%d OR a.title ILIKE $%d OR a.description ILIKE $%d OR a.location ILIKE $%d)",
			argIdx, argIdx, argIdx, argIdx,
		))
		args = append(args, like)
		argIdx++
	}

	orderBy := "a.created_at DESC, a.id DESC"
	if f.Sort == "popular" {
		orderBy = "a.upvote_count DESC, a.created_at DESC"
	}

	sqlQuery := fmt.Sprintf(`
		SELECT
			a.id, a.ticket_code, a.title, a.category, a.location, a.description,
			a.privacy_mode, a.sender_faculty, a.attachment_name,
			a.current_status, a.official_response, a.official_doc_ref, a.moderation_note,
			a.upvote_count,
			EXISTS (
				SELECT 1 FROM aspiration_upvotes u
				WHERE u.aspiration_id = a.id AND u.voter_token = $1 AND $1 <> ''
			) AS viewer_has_upvoted,
			a.created_at, a.updated_at
		FROM aspirations a
		WHERE %s
		ORDER BY %s
	`, strings.Join(conditions, " AND "), orderBy)

	rows, err := r.pool.Query(ctx, sqlQuery, args...)
	if err != nil {
		return resp, fmt.Errorf("query aspirations: %w", err)
	}
	defer rows.Close()

	resp.Data = []model.Aspiration{}
	for rows.Next() {
		var item model.Aspiration
		if err := rows.Scan(
			&item.ID, &item.TicketCode, &item.Title, &item.Category, &item.Location, &item.Description,
			&item.PrivacyMode, &item.SenderFaculty, &item.AttachmentName,
			&item.CurrentStatus, &item.OfficialResponse, &item.OfficialDocRef, &item.ModerationNote,
			&item.UpvoteCount, &item.ViewerHasUpvoted, &item.CreatedAt, &item.UpdatedAt,
		); err != nil {
			return resp, fmt.Errorf("scan aspiration: %w", err)
		}
		resp.Data = append(resp.Data, item)
	}
	return resp, rows.Err()
}

func (r *AspirationRepository) GetByTicketCode(ctx context.Context, ticketCode, voterToken string) (model.Aspiration, error) {
	code := strings.ToUpper(strings.TrimSpace(ticketCode))
	var item model.Aspiration

	err := r.pool.QueryRow(ctx, `
		SELECT
			a.id, a.ticket_code, a.title, a.category, a.location, a.description,
			a.privacy_mode, a.sender_faculty, a.attachment_name,
			a.current_status, a.official_response, a.official_doc_ref, a.moderation_note,
			a.upvote_count,
			EXISTS (
				SELECT 1 FROM aspiration_upvotes u
				WHERE u.aspiration_id = a.id AND u.voter_token = $2 AND $2 <> ''
			) AS viewer_has_upvoted,
			a.created_at, a.updated_at
		FROM aspirations a
		WHERE UPPER(a.ticket_code) = $1
	`, code, voterToken).Scan(
		&item.ID, &item.TicketCode, &item.Title, &item.Category, &item.Location, &item.Description,
		&item.PrivacyMode, &item.SenderFaculty, &item.AttachmentName,
		&item.CurrentStatus, &item.OfficialResponse, &item.OfficialDocRef, &item.ModerationNote,
		&item.UpvoteCount, &item.ViewerHasUpvoted, &item.CreatedAt, &item.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return item, ErrNotFound
	}
	if err != nil {
		return item, fmt.Errorf("get aspiration by code: %w", err)
	}

	timeline, err := r.getTimeline(ctx, item.ID)
	if err != nil {
		return item, err
	}
	item.Timeline = timeline
	return item, nil
}

func (r *AspirationRepository) getTimeline(ctx context.Context, aspirationID int64) ([]model.TimelineEvent, error) {
	rows, err := r.pool.Query(ctx, `
		SELECT id, aspiration_id, stage, title, note, actor, created_at
		FROM aspiration_timeline_events
		WHERE aspiration_id = $1
		ORDER BY created_at ASC, id ASC
	`, aspirationID)
	if err != nil {
		return nil, fmt.Errorf("query timeline: %w", err)
	}
	defer rows.Close()

	events := []model.TimelineEvent{}
	for rows.Next() {
		var ev model.TimelineEvent
		if err := rows.Scan(&ev.ID, &ev.AspirationID, &ev.Stage, &ev.Title, &ev.Note, &ev.Actor, &ev.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan timeline event: %w", err)
		}
		events = append(events, ev)
	}
	return events, rows.Err()
}

func (r *AspirationRepository) Create(ctx context.Context, req model.CreateAspirationRequest, npmHash string) (model.Aspiration, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Aspiration{}, err
	}
	defer tx.Rollback(ctx)

	var seqNum int64
	if err := tx.QueryRow(ctx, "SELECT nextval('aspiration_ticket_seq')").Scan(&seqNum); err != nil {
		return model.Aspiration{}, fmt.Errorf("nextval ticket seq: %w", err)
	}
	ticketCode := fmt.Sprintf("ASP-2026-%04d", seqNum)

	var item model.Aspiration
	err = tx.QueryRow(ctx, `
		INSERT INTO aspirations (
			ticket_code, title, category, location, description,
			privacy_mode, sender_faculty, sender_npm_hash, attachment_name, current_status
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'received')
		RETURNING
			id, ticket_code, title, category, location, description,
			privacy_mode, sender_faculty, attachment_name,
			current_status, official_response, official_doc_ref, moderation_note,
			upvote_count, created_at, updated_at
	`,
		ticketCode,
		strings.TrimSpace(req.Title),
		req.Category,
		strings.TrimSpace(req.Location),
		strings.TrimSpace(req.Description),
		req.PrivacyMode,
		strings.TrimSpace(req.SenderFaculty),
		npmHash,
		strings.TrimSpace(req.AttachmentName),
	).Scan(
		&item.ID, &item.TicketCode, &item.Title, &item.Category, &item.Location, &item.Description,
		&item.PrivacyMode, &item.SenderFaculty, &item.AttachmentName,
		&item.CurrentStatus, &item.OfficialResponse, &item.OfficialDocRef, &item.ModerationNote,
		&item.UpvoteCount, &item.CreatedAt, &item.UpdatedAt,
	)
	if err != nil {
		return item, fmt.Errorf("insert aspiration: %w", err)
	}

	var ev model.TimelineEvent
	err = tx.QueryRow(ctx, `
		INSERT INTO aspiration_timeline_events (aspiration_id, stage, title, note, actor)
		VALUES ($1, 'received', 'Diterima', 'Laporan teregistrasi di sistem Komisi Advokasi DPM.', 'Sistem Tiket DPM')
		RETURNING id, aspiration_id, stage, title, note, actor, created_at
	`, item.ID).Scan(&ev.ID, &ev.AspirationID, &ev.Stage, &ev.Title, &ev.Note, &ev.Actor, &ev.CreatedAt)
	if err != nil {
		return item, fmt.Errorf("insert initial timeline: %w", err)
	}

	if err := tx.Commit(ctx); err != nil {
		return item, err
	}
	item.Timeline = []model.TimelineEvent{ev}
	return item, nil
}

func (r *AspirationRepository) ToggleUpvote(ctx context.Context, ticketCode, voterToken string) (model.UpvoteResponse, error) {
	code := strings.ToUpper(strings.TrimSpace(ticketCode))
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.UpvoteResponse{}, err
	}
	defer tx.Rollback(ctx)

	var aspirationID int64
	if err := tx.QueryRow(ctx, "SELECT id FROM aspirations WHERE UPPER(ticket_code) = $1 FOR UPDATE", code).Scan(&aspirationID); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.UpvoteResponse{}, ErrNotFound
		}
		return model.UpvoteResponse{}, err
	}

	tag, err := tx.Exec(ctx, "DELETE FROM aspiration_upvotes WHERE aspiration_id = $1 AND voter_token = $2", aspirationID, voterToken)
	if err != nil {
		return model.UpvoteResponse{}, err
	}

	var upvoted bool
	var delta int
	if tag.RowsAffected() > 0 {
		upvoted = false
		delta = -1
	} else {
		if _, err := tx.Exec(ctx, "INSERT INTO aspiration_upvotes (aspiration_id, voter_token) VALUES ($1, $2)", aspirationID, voterToken); err != nil {
			return model.UpvoteResponse{}, err
		}
		upvoted = true
		delta = 1
	}

	var newCount int
	if err := tx.QueryRow(ctx, `
		UPDATE aspirations
		SET upvote_count = GREATEST(0, upvote_count + $2), updated_at = NOW()
		WHERE id = $1
		RETURNING upvote_count
	`, aspirationID, delta).Scan(&newCount); err != nil {
		return model.UpvoteResponse{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.UpvoteResponse{}, err
	}
	return model.UpvoteResponse{Upvoted: upvoted, UpvoteCount: newCount}, nil
}

func (r *AspirationRepository) ReviseRejected(ctx context.Context, ticketCode string, req model.ReviseAspirationRequest) (model.Aspiration, error) {
	code := strings.ToUpper(strings.TrimSpace(ticketCode))
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Aspiration{}, err
	}
	defer tx.Rollback(ctx)

	var aspirationID int64
	var status string
	if err := tx.QueryRow(ctx, "SELECT id, current_status FROM aspirations WHERE UPPER(ticket_code) = $1 FOR UPDATE", code).Scan(&aspirationID, &status); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Aspiration{}, ErrNotFound
		}
		return model.Aspiration{}, err
	}
	if status != "rejected" {
		return model.Aspiration{}, ErrInvalidState
	}

	if _, err := tx.Exec(ctx, `
		UPDATE aspirations
		SET title = $2, location = $3, description = $4,
		    current_status = 'received', moderation_note = '', updated_at = NOW()
		WHERE id = $1
	`, aspirationID, strings.TrimSpace(req.Title), strings.TrimSpace(req.Location), strings.TrimSpace(req.Description)); err != nil {
		return model.Aspiration{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO aspiration_timeline_events (aspiration_id, stage, title, note, actor)
		VALUES ($1, 'received', 'Laporan Diperbarui & Dikirim Ulang', 'Pelapor memperbarui detail laporan sesuai catatan moderasi.', 'Pelapor Terverifikasi')
	`, aspirationID); err != nil {
		return model.Aspiration{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Aspiration{}, err
	}
	return r.GetByTicketCode(ctx, code, "")
}

func (r *AspirationRepository) UpdateStatus(ctx context.Context, ticketCode string, req model.UpdateStatusRequest) (model.Aspiration, error) {
	code := strings.ToUpper(strings.TrimSpace(ticketCode))
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Aspiration{}, err
	}
	defer tx.Rollback(ctx)

	var aspirationID int64
	if err := tx.QueryRow(ctx, "SELECT id FROM aspirations WHERE UPPER(ticket_code) = $1 FOR UPDATE", code).Scan(&aspirationID); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Aspiration{}, ErrNotFound
		}
		return model.Aspiration{}, err
	}

	modNote := strings.TrimSpace(req.ModerationNote)
	if req.Status != "rejected" {
		modNote = ""
	}

	if _, err := tx.Exec(ctx, `
		UPDATE aspirations
		SET current_status = $2,
		    official_response = CASE WHEN $3 <> '' THEN $3 ELSE official_response END,
		    official_doc_ref = CASE WHEN $4 <> '' THEN $4 ELSE official_doc_ref END,
		    moderation_note = $5,
		    updated_at = NOW()
		WHERE id = $1
	`, aspirationID, req.Status, strings.TrimSpace(req.OfficialResponse), strings.TrimSpace(req.OfficialDocRef), modNote); err != nil {
		return model.Aspiration{}, err
	}

	stageTitle := strings.TrimSpace(req.Title)
	if stageTitle == "" {
		stageTitle = defaultStageTitle(req.Status)
	}
	actor := strings.TrimSpace(req.Actor)
	if actor == "" {
		actor = "Komisi Advokasi DPM"
	}
	note := strings.TrimSpace(req.Note)
	if note == "" {
		note = "Status laporan diperbarui oleh Komisi Advokasi."
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO aspiration_timeline_events (aspiration_id, stage, title, note, actor)
		VALUES ($1, $2, $3, $4, $5)
	`, aspirationID, req.Status, stageTitle, note, actor); err != nil {
		return model.Aspiration{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Aspiration{}, err
	}
	return r.GetByTicketCode(ctx, code, "")
}

func defaultStageTitle(status string) string {
	switch status {
	case "received":
		return "Diterima"
	case "verified":
		return "Diverifikasi"
	case "escalated":
		return "Diteruskan ke Kampus"
	case "resolved":
		return "Selesai / Ada Tanggapan"
	case "rejected":
		return "Perlu Revisi Moderasi"
	default:
		return status
	}
}

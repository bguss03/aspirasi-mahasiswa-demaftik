package handler

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/dpm-bem/aspirasi-backend/internal/model"
	"github.com/dpm-bem/aspirasi-backend/internal/repository"
)

type Store interface {
	List(ctx context.Context, f repository.ListFilter) (model.ListAspirationsResponse, error)
	GetByTicketCode(ctx context.Context, ticketCode, voterToken string) (model.Aspiration, error)
	Create(ctx context.Context, req model.CreateAspirationRequest, npmHash string) (model.Aspiration, error)
	ToggleUpvote(ctx context.Context, ticketCode, voterToken string) (model.UpvoteResponse, error)
	ReviseRejected(ctx context.Context, ticketCode string, req model.ReviseAspirationRequest) (model.Aspiration, error)
	UpdateStatus(ctx context.Context, ticketCode string, req model.UpdateStatusRequest) (model.Aspiration, error)
}

type AspirationHandler struct {
	store         Store
	pingDB        func(context.Context) error
	adminPasscode string
	npmSalt       string
}

func NewAspirationHandler(store Store, pingDB func(context.Context) error, adminPasscode, npmSalt string) *AspirationHandler {
	return &AspirationHandler{
		store:         store,
		pingDB:        pingDB,
		adminPasscode: adminPasscode,
		npmSalt:       npmSalt,
	}
}

func (h *AspirationHandler) RegisterRoutes(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/v1/health", h.Health)
	mux.HandleFunc("GET /api/v1/aspirations", h.List)
	mux.HandleFunc("POST /api/v1/aspirations", h.Create)
	mux.HandleFunc("GET /api/v1/aspirations/{ticketCode}", h.GetByCode)
	mux.HandleFunc("POST /api/v1/aspirations/{ticketCode}/upvote", h.ToggleUpvote)
	mux.HandleFunc("PUT /api/v1/aspirations/{ticketCode}/revise", h.ReviseRejected)
	mux.HandleFunc("PATCH /api/v1/aspirations/{ticketCode}/status", h.UpdateStatus)
}

func (h *AspirationHandler) Health(w http.ResponseWriter, r *http.Request) {
	if h.pingDB != nil {
		if err := h.pingDB(r.Context()); err != nil {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{
				"status":   "degraded",
				"database": "disconnected",
			})
			return
		}
	}
	writeJSON(w, http.StatusOK, map[string]string{
		"status":   "ok",
		"database": "connected",
	})
}

func (h *AspirationHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	filter := repository.ListFilter{
		Category:        strings.TrimSpace(q.Get("category")),
		Query:           strings.TrimSpace(q.Get("q")),
		Sort:            strings.TrimSpace(q.Get("sort")),
		Status:          strings.TrimSpace(q.Get("status")),
		IncludeRejected: q.Get("include_rejected") == "true",
		VoterToken:      strings.TrimSpace(r.Header.Get("X-Voter-Token")),
	}
	resp, err := h.store.List(r.Context(), filter)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal memuat daftar aspirasi dari basis data.", nil)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (h *AspirationHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req model.CreateAspirationRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "Format JSON tidak valid.", nil)
		return
	}

	if fieldErrs := validateCreateRequest(req); len(fieldErrs) > 0 {
		writeError(w, http.StatusBadRequest, "Periksa kembali isian formulir aspirasi.", fieldErrs)
		return
	}

	npmHash := HashStudentID(h.npmSalt, req.StudentID)
	created, err := h.store.Create(r.Context(), req, npmHash)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "Gagal menyimpan laporan aspirasi.", nil)
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *AspirationHandler) GetByCode(w http.ResponseWriter, r *http.Request) {
	ticketCode := r.PathValue("ticketCode")
	voterToken := strings.TrimSpace(r.Header.Get("X-Voter-Token"))

	item, err := h.store.GetByTicketCode(r.Context(), ticketCode, voterToken)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "Kode tiket tidak ditemukan. Pastikan format seperti ASP-2026-0418.", nil)
			return
		}
		writeError(w, http.StatusInternalServerError, "Gagal membaca data tiket aspirasi.", nil)
		return
	}
	writeJSON(w, http.StatusOK, item)
}

func (h *AspirationHandler) ToggleUpvote(w http.ResponseWriter, r *http.Request) {
	voterToken := strings.TrimSpace(r.Header.Get("X-Voter-Token"))
	tokenLen := utf8.RuneCountInString(voterToken)
	if tokenLen < 8 || tokenLen > 64 {
		writeError(w, http.StatusBadRequest, "Header X-Voter-Token wajib diisi (8-64 karakter).", nil)
		return
	}

	ticketCode := r.PathValue("ticketCode")
	res, err := h.store.ToggleUpvote(r.Context(), ticketCode, voterToken)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "Tiket aspirasi tidak ditemukan.", nil)
			return
		}
		writeError(w, http.StatusInternalServerError, "Gagal memperbarui dukungan aspirasi.", nil)
		return
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *AspirationHandler) ReviseRejected(w http.ResponseWriter, r *http.Request) {
	var req model.ReviseAspirationRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "Format JSON revisi tidak valid.", nil)
		return
	}

	fieldErrs := map[string]string{}
	validateLen(fieldErrs, "title", req.Title, 10, 180, "Judul aspirasi minimal 10 dan maksimal 180 karakter.")
	validateLen(fieldErrs, "location", req.Location, 3, 120, "Lokasi atau unit terkait minimal 3 karakter.")
	validateLen(fieldErrs, "description", req.Description, 20, 2000, "Kronologi dan usulan minimal 20 karakter.")
	if len(fieldErrs) > 0 {
		writeError(w, http.StatusBadRequest, "Periksa kembali perbaikan laporan Anda.", fieldErrs)
		return
	}

	ticketCode := r.PathValue("ticketCode")
	updated, err := h.store.ReviseRejected(r.Context(), ticketCode, req)
	if err != nil {
		switch {
		case errors.Is(err, repository.ErrNotFound):
			writeError(w, http.StatusNotFound, "Tiket aspirasi tidak ditemukan.", nil)
		case errors.Is(err, repository.ErrInvalidState):
			writeError(w, http.StatusConflict, "Hanya tiket dengan status revisi moderasi yang dapat diperbarui.", nil)
		default:
			writeError(w, http.StatusInternalServerError, "Gagal mengirim ulang revisi laporan.", nil)
		}
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *AspirationHandler) UpdateStatus(w http.ResponseWriter, r *http.Request) {
	passcode := strings.TrimSpace(r.Header.Get("X-Admin-Passcode"))
	if passcode == "" || passcode != h.adminPasscode {
		writeError(w, http.StatusUnauthorized, "Kode akses Komisi Advokasi DPM tidak valid.", nil)
		return
	}

	var req model.UpdateStatusRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "Format JSON pembaruan status tidak valid.", nil)
		return
	}

	if !model.ValidStatuses[req.Status] {
		writeError(w, http.StatusBadRequest, "Status advokasi tidak dikenali.", map[string]string{"status": "Pilih status yang valid."})
		return
	}
	if req.Status == "rejected" && strings.TrimSpace(req.ModerationNote) == "" {
		writeError(w, http.StatusBadRequest, "Catatan moderasi wajib diisi saat menolak atau meminta revisi.", map[string]string{
			"moderation_note": "Tuliskan alasan revisi yang spesifik.",
		})
		return
	}

	ticketCode := r.PathValue("ticketCode")
	updated, err := h.store.UpdateStatus(r.Context(), ticketCode, req)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "Tiket aspirasi tidak ditemukan.", nil)
			return
		}
		writeError(w, http.StatusInternalServerError, "Gagal memperbarui status advokasi.", nil)
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func HashStudentID(salt, studentID string) string {
	normalized := strings.ToUpper(strings.TrimSpace(studentID))
	sum := sha256.Sum256([]byte(salt + ":" + normalized))
	return hex.EncodeToString(sum[:])
}

func validateCreateRequest(req model.CreateAspirationRequest) map[string]string {
	errs := map[string]string{}
	validateLen(errs, "title", req.Title, 10, 180, "Judul aspirasi minimal 10 dan maksimal 180 karakter.")
	if !model.ValidCategories[req.Category] {
		errs["category"] = "Pilih salah satu kategori advokasi yang tersedia."
	}
	validateLen(errs, "location", req.Location, 3, 120, "Lokasi atau unit terkait minimal 3 karakter.")
	validateLen(errs, "description", req.Description, 20, 2000, "Kronologi dan usulan minimal 20 karakter.")
	if !model.ValidPrivacyModes[req.PrivacyMode] {
		errs["privacy_mode"] = "Pilih mode privasi laporan."
	}
	if strings.TrimSpace(req.SenderFaculty) == "" {
		errs["sender_faculty"] = "Pilih atau isi nama fakultas pelapor."
	}
	validateLen(errs, "student_id", req.StudentID, 4, 24, "NIM atau kode SSO harus terdiri dari 4-24 karakter.")
	return errs
}

func validateLen(errs map[string]string, field, val string, minLen, maxLen int, msg string) {
	n := utf8.RuneCountInString(strings.TrimSpace(val))
	if n < minLen || n > maxLen {
		errs[field] = msg
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string, fields map[string]string) {
	body := map[string]any{"error": message}
	if len(fields) > 0 {
		body["fields"] = fields
	}
	writeJSON(w, status, body)
}

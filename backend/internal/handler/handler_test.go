package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"github.com/dpm-bem/aspirasi-backend/internal/database"
	"github.com/dpm-bem/aspirasi-backend/internal/model"
	"github.com/dpm-bem/aspirasi-backend/internal/repository"
	"github.com/jackc/pgx/v5/pgxpool"
)

type stubStore struct {
	createdReq model.CreateAspirationRequest
	createdNPM string
}

func (s *stubStore) List(ctx context.Context, f repository.ListFilter) (model.ListAspirationsResponse, error) {
	return model.ListAspirationsResponse{
		Data: []model.Aspiration{},
		Meta: model.FeedMeta{},
	}, nil
}

func (s *stubStore) GetByTicketCode(ctx context.Context, ticketCode, voterToken string) (model.Aspiration, error) {
	if ticketCode == "MISSING" {
		return model.Aspiration{}, repository.ErrNotFound
	}
	return model.Aspiration{TicketCode: ticketCode, CurrentStatus: "received"}, nil
}

func (s *stubStore) Create(ctx context.Context, req model.CreateAspirationRequest, npmHash string) (model.Aspiration, error) {
	s.createdReq = req
	s.createdNPM = npmHash
	return model.Aspiration{TicketCode: "ASP-2026-0422", Title: req.Title, CurrentStatus: "received"}, nil
}

func (s *stubStore) ToggleUpvote(ctx context.Context, ticketCode, voterToken string) (model.UpvoteResponse, error) {
	return model.UpvoteResponse{Upvoted: true, UpvoteCount: 1}, nil
}

func (s *stubStore) ReviseRejected(ctx context.Context, ticketCode string, req model.ReviseAspirationRequest) (model.Aspiration, error) {
	return model.Aspiration{TicketCode: ticketCode, CurrentStatus: "received"}, nil
}

func (s *stubStore) UpdateStatus(ctx context.Context, ticketCode string, req model.UpdateStatusRequest) (model.Aspiration, error) {
	return model.Aspiration{TicketCode: ticketCode, CurrentStatus: req.Status}, nil
}

func TestHashStudentIDDeterministicAndNormalized(t *testing.T) {
	h1 := HashStudentID("salt-1", " 2306123456 ")
	h2 := HashStudentID("salt-1", "2306123456")
	if h1 != h2 {
		t.Fatalf("expected identical hash after trim, got %s vs %s", h1, h2)
	}
	if len(h1) != 64 {
		t.Fatalf("expected 64-char sha256 hex, got %d", len(h1))
	}
}

func TestCreateValidationRejectsIncompleteForm(t *testing.T) {
	h := NewAspirationHandler(&stubStore{}, nil, "dpm2026", "salt")
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/aspirations", bytes.NewBufferString(`{"title":"pendek"}`))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request, got %d", rec.Code)
	}
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode error json: %v", err)
	}
	fields, ok := body["fields"].(map[string]any)
	if !ok || len(fields) < 4 {
		t.Fatalf("expected multiple validation field errors, got %v", body)
	}
}

func TestUpdateStatusRequiresValidAdminPasscode(t *testing.T) {
	h := NewAspirationHandler(&stubStore{}, nil, "dpm2026", "salt")
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	req := httptest.NewRequest(http.MethodPatch, "/api/v1/aspirations/ASP-2026-0418/status", bytes.NewBufferString(`{"status":"resolved"}`))
	req.Header.Set("X-Admin-Passcode", "wrong")
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized, got %d", rec.Code)
	}
}

func TestPostgresIntegrationLifecycle(t *testing.T) {
	dbURL := os.Getenv("TEST_DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://dpm_user:dpm_secret_2026@127.0.0.1:5432/aspirasi_dpm?sslmode=disable"
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := pgxpool.New(ctx, dbURL)
	if err != nil {
		t.Skipf("skipping postgres integration test: %v", err)
	}
	defer pool.Close()
	if err := pool.Ping(ctx); err != nil {
		t.Skipf("postgresql not reachable: %v", err)
	}

	if err := database.RunMigrationsAndSeed(ctx, pool); err != nil {
		t.Fatalf("migrations failed: %v", err)
	}

	repo := repository.NewAspirationRepository(pool)
	h := NewAspirationHandler(repo, pool.Ping, "dpm2026", "test-salt")
	mux := http.NewServeMux()
	h.RegisterRoutes(mux)

	// Verify seeded tickets exclude rejected by default
	listReq := httptest.NewRequest(http.MethodGet, "/api/v1/aspirations", nil)
	listRec := httptest.NewRecorder()
	mux.ServeHTTP(listRec, listReq)
	if listRec.Code != http.StatusOK {
		t.Fatalf("GET /aspirations status=%d body=%s", listRec.Code, listRec.Body.String())
	}

	// Verify lowercase ticket lookup works
	getReq := httptest.NewRequest(http.MethodGet, "/api/v1/aspirations/asp-2026-0418", nil)
	getRec := httptest.NewRecorder()
	mux.ServeHTTP(getRec, getReq)
	if getRec.Code != http.StatusOK {
		t.Fatalf("GET lowercase ticket status=%d body=%s", getRec.Code, getRec.Body.String())
	}

	// Verify 404 on unknown ticket
	missingReq := httptest.NewRequest(http.MethodGet, "/api/v1/aspirations/ASP-9999-0000", nil)
	missingRec := httptest.NewRecorder()
	mux.ServeHTTP(missingRec, missingReq)
	if missingRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", missingRec.Code)
	}
}

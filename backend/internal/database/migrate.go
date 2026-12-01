package database

import (
	"context"
	"embed"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed migrations/*.sql
var migrationFiles embed.FS

func RunMigrationsAndSeed(ctx context.Context, pool *pgxpool.Pool) error {
	sqlBytes, err := migrationFiles.ReadFile("migrations/001_init.sql")
	if err != nil {
		return fmt.Errorf("read migration 001_init.sql: %w", err)
	}

	if _, err := pool.Exec(ctx, string(sqlBytes)); err != nil {
		return fmt.Errorf("execute migration 001_init.sql: %w", err)
	}

	var count int
	if err := pool.QueryRow(ctx, "SELECT COUNT(*) FROM aspirations").Scan(&count); err != nil {
		return fmt.Errorf("count aspirations: %w", err)
	}
	if count > 0 {
		return nil
	}

	return seedReferenceTickets(ctx, pool)
}

func seedReferenceTickets(ctx context.Context, pool *pgxpool.Pool) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	baseTime := time.Date(2026, 11, 24, 9, 15, 0, 0, time.FixedZone("WIB", 7*3600))

	type seedEvent struct {
		stage string
		title string
		note  string
		actor string
		at    time.Time
	}
	type seedTicket struct {
		code             string
		title            string
		category         string
		location         string
		description      string
		privacyMode      string
		faculty          string
		npmHash          string
		attachmentName   string
		status           string
		officialResponse string
		officialDocRef   string
		moderationNote   string
		upvotes          int
		createdAt        time.Time
		updatedAt        time.Time
		events           []seedEvent
	}

	seeds := []seedTicket{
		{
			code:           "ASP-2026-0418",
			title:          "Perbaikan Ventilasi dan Proyektor Ruang Kuliah Gedung C Lantai 3",
			category:       "Fasilitas",
			location:       "Gedung Kuliah C Lantai 3 (R. C-301, C-304, C-305)",
			description:    "Tiga ruang kelas di lantai 3 Gedung C mengalami kerusakan proyektor dan pendingin udara sejak awal semester ganjil, sehingga perkuliahan siang hari tidak kondusif.",
			privacyMode:    "anonymous",
			faculty:        "Fakultas Teknik",
			npmHash:        "seed_hash_0418",
			attachmentName: "foto-kondisi-c304.jpg",
			status:         "escalated",
			upvotes:        142,
			createdAt:      baseTime,
			updatedAt:      baseTime.Add(72 * time.Hour),
			events: []seedEvent{
				{
					stage: "received",
					title: "Diterima",
					note:  "Laporan teregistrasi di sistem Komisi Advokasi DPM.",
					actor: "Sistem Tiket DPM",
					at:    baseTime,
				},
				{
					stage: "verified",
					title: "Diverifikasi",
					note:  "Bukti foto ruang C-304 tervalidasi dan masuk kajian berkas.",
					actor: "Komisi III DPM",
					at:    baseTime.Add(29*time.Hour + 5*time.Minute),
				},
				{
					stage: "escalated",
					title: "Diteruskan ke Kampus",
					note:  "Nota advokasi resmi diserahkan ke Direktorat Sarpras. Target tanggapan: 4 Des 2026.",
					actor: "Kementerian Advokasi BEM",
					at:    baseTime.Add(72*time.Hour + 45*time.Minute),
				},
			},
		},
		{
			code:             "ASP-2026-0392",
			title:            "Perpanjangan Jam Operasional Perpustakaan Pusat Saat Pekan UAS",
			category:         "Akademik",
			location:         "Perpustakaan Pusat Lantai 1 & 2",
			description:      "Mahasiswa membutuhkan akses ruang baca dan referensi cetak hingga malam hari selama masa persiapan ujian akhir semester.",
			privacyMode:      "faculty_initial",
			faculty:          "Lintas Fakultas",
			npmHash:          "seed_hash_0392",
			attachmentName:   "petisi-jam-perpustakaan.pdf",
			status:           "resolved",
			officialResponse: "Mulai 2 Desember 2026 selama dua pekan UAS, ruang baca lantai 1 dan 2 Perpustakaan Pusat beroperasi pukul 07.30 - 21.00 WIB dengan dukungan petugas piket malam.",
			officialDocRef:   "#WR1-118/XI/2026",
			upvotes:          89,
			createdAt:        baseTime.Add(-120 * time.Hour),
			updatedAt:        baseTime.Add(24 * time.Hour),
			events: []seedEvent{
				{
					stage: "received",
					title: "Diterima",
					note:  "Laporan masuk melalui kanal aspirasi akademik mahasiswa.",
					actor: "Sistem Tiket DPM",
					at:    baseTime.Add(-120 * time.Hour),
				},
				{
					stage: "verified",
					title: "Diverifikasi",
					note:  "Data kebutuhan jam baca mahasiswa lintas fakultas terverifikasi.",
					actor: "Komisi II DPM",
					at:    baseTime.Add(-96 * time.Hour),
				},
				{
					stage: "escalated",
					title: "Diteruskan ke Kampus",
					note:  "Usulan jadwal piket malam diajukan ke Wakil Rektor Bidang Akademik.",
					actor: "BEM & Komisi II DPM",
					at:    baseTime.Add(-48 * time.Hour),
				},
				{
					stage: "resolved",
					title: "Selesai / Ada Tanggapan",
					note:  "Surat edaran perpanjangan jam operasional perpustakaan resmi diterbitkan.",
					actor: "Wakil Rektor Bidang Akademik",
					at:    baseTime.Add(24 * time.Hour),
				},
			},
		},
		{
			code:           "ASP-2026-0421",
			title:          "Laporan Kendala Ruang Laboratorium Komputer Terpadu",
			category:       "Fasilitas",
			location:       "Gedung Laboratorium Terpadu",
			description:    "Beberapa unit komputer tidak dapat menyala dan pendingin ruangan bocor saat praktikum siang berlangsung.",
			privacyMode:    "anonymous",
			faculty:        "Fakultas Ilmu Komputer",
			npmHash:        "seed_hash_0421",
			status:         "rejected",
			moderationNote: "Data lokasi ruang laboratorium belum spesifik dan terdapat penyebutan nama pribadi pihak ketiga.",
			upvotes:        0,
			createdAt:      baseTime.Add(48 * time.Hour),
			updatedAt:      baseTime.Add(52 * time.Hour),
			events: []seedEvent{
				{
					stage: "received",
					title: "Diterima",
					note:  "Laporan masuk antrean verifikasi Komisi Advokasi.",
					actor: "Sistem Tiket DPM",
					at:    baseTime.Add(48 * time.Hour),
				},
				{
					stage: "rejected",
					title: "Perlu Revisi Moderasi",
					note:  "Data lokasi ruang laboratorium belum spesifik dan terdapat penyebutan nama pribadi pihak ketiga.",
					actor: "Tim Moderasi DPM",
					at:    baseTime.Add(52 * time.Hour),
				},
			},
		},
	}

	for _, s := range seeds {
		var aspirationID int64
		err := tx.QueryRow(ctx, `
			INSERT INTO aspirations (
				ticket_code, title, category, location, description,
				privacy_mode, sender_faculty, sender_npm_hash, attachment_name,
				current_status, official_response, official_doc_ref, moderation_note,
				upvote_count, created_at, updated_at
			) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
			RETURNING id
		`,
			s.code, s.title, s.category, s.location, s.description,
			s.privacyMode, s.faculty, s.npmHash, s.attachmentName,
			s.status, s.officialResponse, s.officialDocRef, s.moderationNote,
			s.upvotes, s.createdAt, s.updatedAt,
		).Scan(&aspirationID)
		if err != nil {
			return fmt.Errorf("insert seed %s: %w", s.code, err)
		}

		for _, ev := range s.events {
			_, err := tx.Exec(ctx, `
				INSERT INTO aspiration_timeline_events (aspiration_id, stage, title, note, actor, created_at)
				VALUES ($1, $2, $3, $4, $5, $6)
			`, aspirationID, ev.stage, ev.title, ev.note, ev.actor, ev.at)
			if err != nil {
				return fmt.Errorf("insert seed timeline %s: %w", s.code, err)
			}
		}
	}

	return tx.Commit(ctx)
}

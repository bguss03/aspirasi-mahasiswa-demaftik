CREATE SEQUENCE IF NOT EXISTS aspiration_ticket_seq START WITH 422;

CREATE TABLE IF NOT EXISTS aspirations (
    id BIGSERIAL PRIMARY KEY,
    ticket_code VARCHAR(24) NOT NULL UNIQUE,
    title VARCHAR(180) NOT NULL,
    category VARCHAR(40) NOT NULL CHECK (category IN ('Fasilitas', 'Akademik', 'UKT & Beasiswa', 'Kemahasiswaan', 'Kebijakan Kampus')),
    location VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    privacy_mode VARCHAR(24) NOT NULL CHECK (privacy_mode IN ('anonymous', 'faculty_initial')),
    sender_faculty VARCHAR(80) NOT NULL,
    sender_npm_hash VARCHAR(64) NOT NULL,
    attachment_name VARCHAR(255) NOT NULL DEFAULT '',
    current_status VARCHAR(24) NOT NULL CHECK (current_status IN ('received', 'verified', 'escalated', 'resolved', 'rejected')) DEFAULT 'received',
    official_response TEXT NOT NULL DEFAULT '',
    official_doc_ref VARCHAR(80) NOT NULL DEFAULT '',
    moderation_note TEXT NOT NULL DEFAULT '',
    upvote_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS aspiration_timeline_events (
    id BIGSERIAL PRIMARY KEY,
    aspiration_id BIGINT NOT NULL REFERENCES aspirations(id) ON DELETE CASCADE,
    stage VARCHAR(24) NOT NULL CHECK (stage IN ('received', 'verified', 'escalated', 'resolved', 'rejected')),
    title VARCHAR(120) NOT NULL,
    note TEXT NOT NULL,
    actor VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS aspiration_upvotes (
    aspiration_id BIGINT NOT NULL REFERENCES aspirations(id) ON DELETE CASCADE,
    voter_token VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (aspiration_id, voter_token)
);

CREATE INDEX IF NOT EXISTS idx_aspirations_status ON aspirations(current_status);
CREATE INDEX IF NOT EXISTS idx_aspirations_category ON aspirations(category);
CREATE INDEX IF NOT EXISTS idx_timeline_aspiration_id ON aspiration_timeline_events(aspiration_id, created_at ASC);

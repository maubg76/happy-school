-- Happy School — Schema Supabase
-- Esegui questo script nel SQL Editor di Supabase

CREATE TABLE scuole (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome                  TEXT NOT NULL,
  tipo                  TEXT NOT NULL CHECK (tipo IN ('media','liceo','tecnico','professionale','altro')),
  citta                 TEXT NOT NULL,
  provincia             TEXT NOT NULL,
  indirizzo             TEXT,
  codice_meccanografico TEXT UNIQUE,
  stato                 TEXT NOT NULL DEFAULT 'in_attesa' CHECK (stato IN ('in_attesa','approvata','rifiutata','sospesa')),
  richiedente_nome      TEXT NOT NULL,
  richiedente_email     TEXT NOT NULL,
  richiedente_ruolo     TEXT NOT NULL,
  motivazione           TEXT,
  setup_token           TEXT UNIQUE,
  setup_token_scadenza  TIMESTAMPTZ,
  note_admin            TEXT,
  approvata_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE utenti (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scuola_id       UUID REFERENCES scuole(id) ON DELETE SET NULL,
  ruolo           TEXT NOT NULL CHECK (ruolo IN ('admin','referente','docente','studente')),
  nome            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  mostra_nome     BOOLEAN NOT NULL DEFAULT true,
  pseudonimo      TEXT,
  verificato      BOOLEAN NOT NULL DEFAULT false,
  bloccato        BOOLEAN NOT NULL DEFAULT false,
  token_verifica  TEXT UNIQUE,
  data_iscrizione TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE argomenti (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scuola_id UUID NOT NULL REFERENCES scuole(id) ON DELETE CASCADE,
  nome      TEXT NOT NULL,
  emoji     TEXT NOT NULL DEFAULT '📝',
  colore    TEXT NOT NULL DEFAULT '#3b82f6',
  attivo    BOOLEAN NOT NULL DEFAULT true,
  ordine    INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(scuola_id, nome)
);

CREATE TABLE post (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scuola_id    UUID NOT NULL REFERENCES scuole(id) ON DELETE CASCADE,
  argomento_id UUID NOT NULL REFERENCES argomenti(id) ON DELETE CASCADE,
  autore_id    UUID NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  autore_nome  TEXT NOT NULL,
  titolo       TEXT NOT NULL,
  testo        TEXT NOT NULL,
  stato        TEXT NOT NULL DEFAULT 'approvato' CHECK (stato IN ('approvato','rimosso')),
  bloccato     BOOLEAN NOT NULL DEFAULT false,
  voti         INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE voti_post (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utente_id  UUID NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  post_id    UUID NOT NULL REFERENCES post(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(utente_id, post_id)
);

CREATE TABLE commenti (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     UUID NOT NULL REFERENCES post(id) ON DELETE CASCADE,
  autore_id   UUID NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  autore_nome TEXT NOT NULL,
  testo       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE password_reset_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utente_id  UUID NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  token      TEXT NOT NULL UNIQUE,
  scadenza   TIMESTAMPTZ NOT NULL,
  usato      BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE otp_contatti (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email      TEXT NOT NULL,
  otp        TEXT NOT NULL,
  scadenza   TIMESTAMPTZ NOT NULL,
  usato      BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE visite_home (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indici
CREATE INDEX ON scuole(stato);
CREATE INDEX ON utenti(scuola_id);
CREATE INDEX ON utenti(email);
CREATE INDEX ON argomenti(scuola_id);
CREATE INDEX ON post(scuola_id);
CREATE INDEX ON post(argomento_id);
CREATE INDEX ON post(created_at DESC);
CREATE INDEX ON commenti(post_id);

-- Migration : ajout de la table des sessions Express
-- Stockage des sessions avec connect-pg-simple

CREATE TABLE "session" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- Index permettant de retrouver les sessions expirees
CREATE INDEX "IDX_session_expire"
ON "session" ("expire");

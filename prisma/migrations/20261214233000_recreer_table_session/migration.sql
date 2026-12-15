-- Migration corrective : recréer la table des sessions Express
-- La migration initiale est enregistrée comme appliquée,
-- mais la table est absente de la base de données.

CREATE TABLE IF NOT EXISTS "session" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

CREATE INDEX IF NOT EXISTS "IDX_session_expire"
ON "session" ("expire");

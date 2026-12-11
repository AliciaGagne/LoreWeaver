-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "evenement" (
    "id_even" SERIAL NOT NULL,
    "id_univers" INTEGER NOT NULL,
    "id_lieu" INTEGER,
    "nom_even" VARCHAR(150) NOT NULL,
    "desc_even" TEXT,
    "hist_even" TEXT,
    "date_fictive" VARCHAR(100),
    "ordre_chrono" INTEGER,

    CONSTRAINT "evenement_pkey" PRIMARY KEY ("id_even")
);

-- CreateTable
CREATE TABLE "faction" (
    "id_faction" SERIAL NOT NULL,
    "id_univers" INTEGER NOT NULL,
    "nom_faction" VARCHAR(150) NOT NULL,
    "desc_faction" TEXT,
    "hist_faction" TEXT,

    CONSTRAINT "faction_pkey" PRIMARY KEY ("id_faction")
);

-- CreateTable
CREATE TABLE "lieu" (
    "id_lieu" SERIAL NOT NULL,
    "id_univers" INTEGER NOT NULL,
    "nom_lieu" VARCHAR(150) NOT NULL,
    "desc_lieu" TEXT,
    "hist_lieu" TEXT,

    CONSTRAINT "lieu_pkey" PRIMARY KEY ("id_lieu")
);

-- CreateTable
CREATE TABLE "pers_evenement" (
    "id_pers" INTEGER NOT NULL,
    "id_even" INTEGER NOT NULL,
    "role_even" VARCHAR(100),

    CONSTRAINT "pers_evenement_pkey" PRIMARY KEY ("id_pers","id_even")
);

-- CreateTable
CREATE TABLE "pers_faction" (
    "id_pers" INTEGER NOT NULL,
    "id_faction" INTEGER NOT NULL,
    "role_faction" VARCHAR(100),

    CONSTRAINT "pers_faction_pkey" PRIMARY KEY ("id_pers","id_faction")
);

-- CreateTable
CREATE TABLE "personnage" (
    "id_pers" SERIAL NOT NULL,
    "id_univers" INTEGER NOT NULL,
    "nom_pers" VARCHAR(150) NOT NULL,
    "desc_pers" TEXT,
    "hist_pers" TEXT,

    CONSTRAINT "personnage_pkey" PRIMARY KEY ("id_pers")
);

-- CreateTable
CREATE TABLE "relation" (
    "id_relation" SERIAL NOT NULL,
    "id_pers_source" INTEGER NOT NULL,
    "id_pers_cible" INTEGER NOT NULL,
    "type_relation" VARCHAR(100) NOT NULL,
    "descr_relation" TEXT,

    CONSTRAINT "relation_pkey" PRIMARY KEY ("id_relation")
);

-- CreateTable
CREATE TABLE "univers" (
    "id_univers" SERIAL NOT NULL,
    "nom_univers" VARCHAR(150) NOT NULL,
    "desc_univers" TEXT,
    "histoire_univers" TEXT,
    "est_public" BOOLEAN NOT NULL DEFAULT false,
    "date_creation" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_user" INTEGER NOT NULL,

    CONSTRAINT "univers_pkey" PRIMARY KEY ("id_univers")
);

-- CreateTable
CREATE TABLE "utilisateur" (
    "id_user" SERIAL NOT NULL,
    "nom_user" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "mdp_hash" VARCHAR(255) NOT NULL,
    "date_creation" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "utilisateur_pkey" PRIMARY KEY ("id_user")
);

-- CreateIndex
CREATE UNIQUE INDEX "relation_unique" ON "relation"("id_pers_source", "id_pers_cible", "type_relation");

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_id_lieu_fkey" FOREIGN KEY ("id_lieu") REFERENCES "lieu"("id_lieu") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "faction" ADD CONSTRAINT "faction_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lieu" ADD CONSTRAINT "lieu_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pers_evenement" ADD CONSTRAINT "pers_evenement_id_even_fkey" FOREIGN KEY ("id_even") REFERENCES "evenement"("id_even") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pers_evenement" ADD CONSTRAINT "pers_evenement_id_pers_fkey" FOREIGN KEY ("id_pers") REFERENCES "personnage"("id_pers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pers_faction" ADD CONSTRAINT "pers_faction_id_faction_fkey" FOREIGN KEY ("id_faction") REFERENCES "faction"("id_faction") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pers_faction" ADD CONSTRAINT "pers_faction_id_pers_fkey" FOREIGN KEY ("id_pers") REFERENCES "personnage"("id_pers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "personnage" ADD CONSTRAINT "personnage_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "relation" ADD CONSTRAINT "relation_id_pers_cible_fkey" FOREIGN KEY ("id_pers_cible") REFERENCES "personnage"("id_pers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "relation" ADD CONSTRAINT "relation_id_pers_source_fkey" FOREIGN KEY ("id_pers_source") REFERENCES "personnage"("id_pers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "univers" ADD CONSTRAINT "univers_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "utilisateur"("id_user") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Contraintes PostgreSQL propres a Lore Weaver
-- Non representees completement dans schema.prisma.

-- Un personnage ne peut pas avoir une relation avec lui-meme.
ALTER TABLE "relation"
ADD CONSTRAINT "relation_personnages_distincts"
CHECK ("id_pers_source" <> "id_pers_cible");

-- Un courriel doit etre unique independamment de la casse.
CREATE UNIQUE INDEX "utilisateur_email_unique"
ON "utilisateur" (LOWER("email"));

-- Un pseudonyme doit etre unique independamment de la casse.
CREATE UNIQUE INDEX "utilisateur_nom_user_unique"
ON "utilisateur" (LOWER("nom_user"));
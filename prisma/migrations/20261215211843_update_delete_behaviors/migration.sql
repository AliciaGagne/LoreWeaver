-- DropForeignKey
ALTER TABLE "evenement" DROP CONSTRAINT "evenement_id_lieu_fkey";

-- DropForeignKey
ALTER TABLE "evenement" DROP CONSTRAINT "evenement_id_univers_fkey";

-- DropForeignKey
ALTER TABLE "faction" DROP CONSTRAINT "faction_id_univers_fkey";

-- DropForeignKey
ALTER TABLE "lieu" DROP CONSTRAINT "lieu_id_univers_fkey";

-- DropForeignKey
ALTER TABLE "personnage" DROP CONSTRAINT "personnage_id_univers_fkey";

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_id_lieu_fkey" FOREIGN KEY ("id_lieu") REFERENCES "lieu"("id_lieu") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "evenement" ADD CONSTRAINT "evenement_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "faction" ADD CONSTRAINT "faction_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lieu" ADD CONSTRAINT "lieu_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "personnage" ADD CONSTRAINT "personnage_id_univers_fkey" FOREIGN KEY ("id_univers") REFERENCES "univers"("id_univers") ON DELETE CASCADE ON UPDATE NO ACTION;

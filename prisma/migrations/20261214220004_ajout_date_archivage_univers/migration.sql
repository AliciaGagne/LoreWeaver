/*
  Warnings:

  - You are about to drop the `session` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "univers" ADD COLUMN     "date_archivage" TIMESTAMPTZ(6);

-- DropTable
DROP TABLE "session";

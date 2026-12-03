
import { test } from "node:test";
import assert from "node:assert/strict";
import "dotenv/config";

test(
  "La connexion de Prisma à PostgreSQL fonctionne",
  {
    skip: process.env.TEST_DATABASE !== "true"
  },
  async () => {
    // Importer Prisma uniquement lorsque le test est execute.
    const { default: prisma } = await import(
      "../src/config/prisma.js"
    );

    try {
      // Verifier que Prisma peut interroger la base.
      const nombreUtilisateurs =
        await prisma.utilisateur.count();

      assert.equal(typeof nombreUtilisateurs, "number");

    } finally {
      // Fermer la connexion, meme si le test echoue.
      await prisma.$disconnect();
    }
  }
);
import { test } from "node:test";
import assert from "node:assert/strict";
import "dotenv/config";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { PrismaPg } from "@prisma/adapter-pg";

// ==========================================
// CONFIGURATION DES TESTS
// ==========================================

const databaseEnabled = process.env.TEST_DATABASE === "true";

function creerPrismaTest() {
  const connectionString = process.env.TEST_DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "TEST_DATABASE_URL est manquante."
    );
  }

  const adapter = new PrismaPg({
    connectionString
  });

  return new PrismaClient({ adapter });
}

// ==========================================
// TEST : CONNEXION PRISMA
// ==========================================

test(
  "La connexion de Prisma à PostgreSQL fonctionne",
  {
    skip: !databaseEnabled
  },
  async () => {
    const prisma = creerPrismaTest();

    try {
      const nombreUtilisateurs =
        await prisma.utilisateur.count();

      assert.equal(
        typeof nombreUtilisateurs,
        "number"
      );

    } finally {
      await prisma.$disconnect();
    }
  }
);

// ==========================================
// TEST : SUPPRESSION D'UN LIEU
// ==========================================

test(
  "Supprimer un lieu conserve ses événements associés",
  {
    skip: !databaseEnabled,
    timeout: 15000
  },
  async () => {
    const prisma = creerPrismaTest();

    // Cette erreur sert uniquement à annuler
    // la transaction après les vérifications.
    const annulationTest = new Error(
      "Annulation volontaire du test."
    );

    let transactionAnnulee = false;

    try {
      try {
        await prisma.$transaction(async (tx) => {

          // 1. Trouver un utilisateur existant.
          const utilisateur =
            await tx.utilisateur.findFirst({
              select: {
                id_user: true
              }
            });

          assert.ok(
            utilisateur,
            "Un utilisateur doit exister dans la base de développement."
          );

          // 2. Créer un univers de test.
          const univers = await tx.univers.create({
            data: {
              nom_univers: "Univers de test suppression",
              id_user: utilisateur.id_user
            }
          });

          // 3. Créer un lieu.
          const lieu = await tx.lieu.create({
            data: {
              id_univers: univers.id_univers,
              nom_lieu: "Lieu de test suppression"
            }
          });

          // 4. Créer un événement associé au lieu.
          const evenement = await tx.evenement.create({
            data: {
              id_univers: univers.id_univers,
              id_lieu: lieu.id_lieu,
              nom_even: "Événement de test suppression"
            }
          });

          // Vérifier que l'événement est bien associé.
          assert.equal(
            evenement.id_lieu,
            lieu.id_lieu
          );

          // 5. Supprimer le lieu.
          await tx.lieu.delete({
            where: {
              id_lieu: lieu.id_lieu
            }
          });

          // 6. Vérifier que le lieu n'existe plus.
          const lieuApresSuppression =
            await tx.lieu.findUnique({
              where: {
                id_lieu: lieu.id_lieu
              }
            });

          assert.equal(
            lieuApresSuppression,
            null,
            "Le lieu devrait avoir été supprimé."
          );

          // 7. Vérifier que l'événement existe toujours.
          const evenementApresSuppression =
            await tx.evenement.findUnique({
              where: {
                id_even: evenement.id_even
              }
            });

          assert.ok(
            evenementApresSuppression,
            "L'événement devrait toujours exister."
          );

          // 8. Vérifier que son lieu est maintenant NULL.
          assert.equal(
            evenementApresSuppression.id_lieu,
            null,
            "L'événement ne devrait plus être associé au lieu supprimé."
          );

          // 9. Annuler toutes les modifications du test.
          throw annulationTest;
        });

      } catch (error) {
        if (error === annulationTest) {
          transactionAnnulee = true;
        } else {
          throw error;
        }
      }

      assert.equal(
        transactionAnnulee,
        true,
        "La transaction de test devrait avoir été annulée."
      );

    } finally {
      await prisma.$disconnect();
    }
  }
);
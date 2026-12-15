import test from "node:test";
import assert from "node:assert/strict";

import {
  listerUniversExpires
} from "../src/services/corbeilleExpiration.js";

test("Repérer les univers archivés depuis au moins 7 jours", async () => {
  let filtreUtilise;

  const prisma = {
    univers: {
      async findMany(options) {
        filtreUtilise = options.where;
        return [];
      }
    }
  };

  // Date fixe pour rendre le test reproductible.
  const maintenant = new Date("2026-12-21T15:00:00Z");

  const resultat = await listerUniversExpires(
    prisma,
    maintenant
  );

  assert.deepEqual(filtreUtilise, {
    date_archivage: {
      not: null,
      lte: new Date("2026-12-14T15:00:00Z")
    }
  });

  assert.deepEqual(resultat, []);
});
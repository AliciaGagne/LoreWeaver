import test from "node:test";
import assert from "node:assert/strict";

import {supprimerUniversArchive} from "../src/services/suppressionUnivers.js";

test("La suppression automatique exige une date limite", async () => {
  let transactionAppelee = false;

  const prisma = {
    async $transaction() {
      transactionAppelee = true;
    }
  };

  await assert.rejects(
    () => supprimerUniversArchive(prisma, {
      idUnivers: 3
    }),
    /condition de suppression/
  );

  assert.equal(transactionAppelee, false);
});

test("Un univers expire peut etre supprime automatiquement", async () => {
  let conditionsUtilisees;

  const tx = {
    univers: {
      async findFirst(options) {
        conditionsUtilisees = options.where;
        return { id_univers: 3 };
      },
      async deleteMany() {
        return { count: 1 };
      }
    },
    evenement: { async deleteMany() {} },
    faction: { async deleteMany() {} },
    lieu: { async deleteMany() {} },
    personnage: { async deleteMany() {} }
  };

  const prisma = {
    async $transaction(operation) {
      return operation(tx);
    }
  };

  const dateLimite = new Date("2026-12-14T15:00:00Z");

  const resultat = await supprimerUniversArchive(prisma, {
    idUnivers: 3,
    dateLimite
  });

  assert.equal(resultat, true);

  assert.deepEqual(conditionsUtilisees, {
    id_univers: 3,
    date_archivage: {
      not: null,
      lte: dateLimite
    }
  });
});

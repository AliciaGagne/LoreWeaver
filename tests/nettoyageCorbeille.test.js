import test from "node:test";
import assert from "node:assert/strict";

import {
  nettoyerUniversExpires
} from "../src/services/nettoyageCorbeille.js";

test("Le mode simulation ne supprime aucun univers", async () => {
  let transactionAppelee = false;

  const prisma = {
    univers: {
      async findMany() {
        return [{
          id_univers: 3,
          nom_univers: "Univers de test",
          date_archivage: new Date("2026-12-01")
        }];
      }
    },

    async $transaction() {
      transactionAppelee = true;
    }
  };

  const resultat = await nettoyerUniversExpires(prisma, {
    maintenant: new Date("2026-12-15"),
    supprimer: false
  });

  assert.deepEqual(resultat, {
    trouves: 1,
    supprimes: 0
  });

  assert.equal(transactionAppelee, false);
});


test("Le nettoyage supprime un univers expire", async () => {
  const operations = [];
  let filtreSuppression;

  const tx = {
    univers: {
      async findFirst() {
        operations.push("verification");
        return { id_univers: 3 };
      },

      async deleteMany(options) {
        operations.push("univers");
        filtreSuppression = options.where;
        return { count: 1 };
      }
    },

    evenement: {
      async deleteMany() {
        operations.push("evenement");
      }
    },

    faction: {
      async deleteMany() {
        operations.push("faction");
      }
    },

    lieu: {
      async deleteMany() {
        operations.push("lieu");
      }
    },

    personnage: {
      async deleteMany() {
        operations.push("personnage");
      }
    }
  };

  const prisma = {
    univers: {
      async findMany() {
        return [{
          id_univers: 3,
          date_archivage: new Date("2026-12-01T00:00:00Z")
        }];
      }
    },

    async $transaction(operation) {
      return operation(tx);
    }
  };

  const resultat = await nettoyerUniversExpires(prisma, {
    maintenant: new Date("2026-12-15T00:00:00Z"),
    supprimer: true
  });

  assert.deepEqual(resultat, {
    trouves: 1,
    supprimes: 1
  });

  assert.deepEqual(operations, [
    "verification",
    "evenement",
    "faction",
    "lieu",
    "personnage",
    "univers"
  ]);

  assert.deepEqual(filtreSuppression.date_archivage, {
    not: null,
    lte: new Date("2026-12-08T00:00:00Z")
  });
});


test("Le nettoyage ignore un univers restaure entre-temps", async () => {
  let suppressionAppelee = false;

  const tx = {
    univers: {
      async findFirst(options) {
        // Vérifier que la suppression exige
        // toujours une date d'archivage valide.
        assert.deepEqual(options.where.date_archivage, {
          not: null,
          lte: new Date("2026-12-08T00:00:00Z")
        });

        // L'univers a été restauré :
        // la recherche ne retourne plus de résultat.
        return null;
      },

      async deleteMany() {
        suppressionAppelee = true;
        return { count: 1 };
      }
    },

    evenement: {
      async deleteMany() {
        suppressionAppelee = true;
      }
    }
  };

  const prisma = {
    univers: {
      async findMany() {
        // L'univers avait été détecté avant
        // sa restauration.
        return [{
          id_univers: 3,
          date_archivage: new Date("2026-12-01T00:00:00Z")
        }];
      }
    },

    async $transaction(operation) {
      return operation(tx);
    }
  };

  const resultat = await nettoyerUniversExpires(prisma, {
    maintenant: new Date("2026-12-15T00:00:00Z"),
    supprimer: true
  });

  assert.deepEqual(resultat, {
    trouves: 1,
    supprimes: 0
  });

  assert.equal(suppressionAppelee, false);
});
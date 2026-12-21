import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import { createRelationsRoutes } from "../src/routes/relations.routes.js";

const champSource = "personnage_relation_id_pers_sourceTopersonnage";
const champCible = "personnage_relation_id_pers_cibleTopersonnage";

test("Routes HTTP des relations entre personnages", async (t) => {
  const app = express();

  app.use(express.json());

  // Simuler deux utilisateurs authentifiés dans cette
  // application de test uniquement.
  app.use((req, res, next) => {
    if (req.get("x-session-test") === "active") {
      req.session = { userId: 1 };
    }

    if (req.get("x-session-test") === "visiteur") {
      req.session = { userId: 2 };
    }

    next();
  });

  // Les personnages 1 et 2 appartiennent à un univers public
  // de l'utilisateur 1.
  const relation = {
    id_relation: 7,
    id_pers_source: 1,
    id_pers_cible: 2,
    type_relation: "Ennemi",
    descr_relation: null,

    [champSource]: {
      id_pers: 1,
      nom_pers: "Alice"
    },

    [champCible]: {
      id_pers: 2,
      nom_pers: "Thomas"
    }
  };

  let appelsPrisma = 0;
  let creations = 0;
  let consultations = 0;
  let idSupprime = null;

  let idUserAttendu = 1;
  let lectureAttendue = false;

  // Distinguer les permissions de lecture et d'écriture.
  function filtreUniversAttendu() {
    if (lectureAttendue) {
      return {
        date_archivage: null,

        OR: [
          { id_user: idUserAttendu },
          { est_public: true }
        ]
      };
    }

    return {
      id_user: idUserAttendu,
      date_archivage: null
    };
  }

  // Vérifier les filtres appliqués aux deux personnages.
  function verifierFiltreRelation(where) {
    assert.deepEqual(where.OR, [
      { id_pers_source: 2 },
      { id_pers_cible: 2 }
    ]);

    const filtre = {
      is: {
        id_univers: 10,

        univers: {
          is: filtreUniversAttendu()
        }
      }
    };

    assert.deepEqual(where[champSource], filtre);
    assert.deepEqual(where[champCible], filtre);
  }

  // Simuler Prisma.
  const prisma = {
    personnage: {
      findFirst: async ({ where }) => {
        assert.deepEqual(
          where.univers.is,
          filtreUniversAttendu()
        );

        // Personnages de l'univers public.
        if ([1, 2].includes(where.id_pers)) {
          return lectureAttendue || idUserAttendu === 1
            ? { id_univers: 10 }
            : null;
        }

        // Personnage d'un univers privé.
        if (where.id_pers === 3 && idUserAttendu === 1) {
          return { id_univers: 20 };
        }

        // Personnage inexistant, inaccessible ou archivé.
        return null;
      }
    },

    relation: {
      create: async ({ data }) => {
        assert.equal(lectureAttendue, false);
        assert.equal(idUserAttendu, 1);

        assert.deepEqual(data, {
          id_pers_source: 1,
          id_pers_cible: 2,
          type_relation: "Ennemi",
          descr_relation: null
        });

        creations++;

        return relation;
      },

      findMany: async ({ where }) => {
        assert.equal(lectureAttendue, true);

        verifierFiltreRelation(where);

        consultations++;

        return [relation];
      },

      deleteMany: async ({ where }) => {
        assert.equal(lectureAttendue, false);
        assert.equal(idUserAttendu, 1);

        verifierFiltreRelation(where);

        idSupprime = where.id_relation;

        return { count: 1 };
      }
    }
  };

  app.use("/api/personnages", createRelationsRoutes({
    getPrisma: async () => {
      appelsPrisma++;
      return prisma;
    }
  }));

  // Démarrer un serveur réservé aux tests.
  const serveur = app.listen(0, "127.0.0.1");

  await new Promise((resolve, reject) => {
    serveur.once("listening", resolve);
    serveur.once("error", reject);
  });

  t.after(() => new Promise((resolve, reject) => {
    serveur.close(error => error ? reject(error) : resolve());
  }));

  const adresse =
    `http://127.0.0.1:${serveur.address().port}/api/personnages`;

  // Préparer les requêtes HTTP des sous-tests.
  // Les sous-tests effectuent leurs requêtes successivement.
  async function requete(
    chemin,
    { method = "GET", userId = 1, body } = {}
  ) {
    idUserAttendu = userId;
    lectureAttendue = method === "GET";

    const headers = {
      "Content-Type": "application/json"
    };

    if (userId === 1) {
      headers["x-session-test"] = "active";

    } else if (userId === 2) {
      headers["x-session-test"] = "visiteur";
    }

    return fetch(adresse + chemin, {
      method,
      headers,

      body: body === undefined
        ? undefined
        : JSON.stringify(body)
    });
  }

  // ==========================================
  // AUTHENTIFICATION
  // ==========================================

  await t.test("Les trois routes exigent une session authentifiée", async () => {
    for (const [method, chemin] of [
      ["GET", "/1/relations"],
      ["POST", "/1/relations"],
      ["DELETE", "/2/relations/7"]
    ]) {
      const res = await requete(chemin, {
        method,
        userId: null
      });

      assert.equal(res.status, 401);

      await res.json();
    }

    assert.equal(appelsPrisma, 0);
  });

  // ==========================================
  // CRÉATION
  // ==========================================

  await t.test("POST crée une relation depuis le personnage source", async () => {
    const res = await requete("/1/relations", {
      method: "POST",

      body: {
        id_pers_cible: 2,
        type_relation: "Ennemi"
      }
    });

    assert.equal(res.status, 201);

    const donnees = await res.json();

    assert.equal(donnees.relation.id_relation, 7);

    assert.equal(
      donnees.relation.source.nom_pers,
      "Alice"
    );

    assert.equal(creations, 1);
  });

  // ==========================================
  // CONSULTATION
  // ==========================================

  await t.test("GET consulte les relations depuis le personnage cible", async () => {
    const res = await requete("/2/relations");

    assert.equal(res.status, 200);

    const donnees = await res.json();

    assert.equal(
      donnees.relations[0].cible.nom_pers,
      "Thomas"
    );
  });

  await t.test("GET autorise un visiteur à consulter les relations d'un univers public", async () => {
    const res = await requete("/2/relations", {
      userId: 2
    });

    assert.equal(res.status, 200);

    const donnees = await res.json();

    assert.equal(donnees.relations.length, 1);
    assert.equal(donnees.relations[0].id_relation, 7);
  });

  await t.test("GET refuse un univers privé appartenant à autrui et un univers archivé", async () => {
    const avant = consultations;

    for (const idPersonnage of [3, 4]) {
      const res = await requete(
        `/${idPersonnage}/relations`,
        { userId: 2 }
      );

      assert.equal(res.status, 404);

      await res.json();
    }

    assert.equal(consultations, avant);
  });

  // ==========================================
  // PERMISSIONS D'ÉCRITURE
  // ==========================================

  await t.test("POST refuse la création par un visiteur", async () => {
    const avant = creations;

    const res = await requete("/1/relations", {
      method: "POST",
      userId: 2,

      body: {
        id_pers_cible: 2,
        type_relation: "Ennemi"
      }
    });

    assert.equal(res.status, 404);

    await res.json();

    assert.equal(creations, avant);
  });

  await t.test("DELETE refuse la suppression par un visiteur", async () => {
    const res = await requete("/2/relations/7", {
      method: "DELETE",
      userId: 2
    });

    assert.equal(res.status, 404);

    await res.json();

    assert.equal(idSupprime, null);
  });

  // ==========================================
  // SUPPRESSION
  // ==========================================

  await t.test("DELETE transmet l'identifiant de la relation au contrôleur", async () => {
    const res = await requete("/2/relations/7", {
      method: "DELETE"
    });

    assert.equal(res.status, 200);

    await res.json();

    assert.equal(idSupprime, 7);
  });
});
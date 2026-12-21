import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createRelationsRoutes } from "../src/routes/relations.routes.js";

test("Routes HTTP des relations entre personnages", async (t) => {
  const app = express();
  app.use(express.json());

  // Simuler une session uniquement dans cette application de test.
  app.use((req, res, next) => {
    if (req.get("x-session-test") === "active") {
      req.session = { userId: 1 };
    }
    next();
  });

  const relation = {
    id_relation: 7,
    id_pers_source: 1,
    id_pers_cible: 2,
    type_relation: "Ennemi",
    descr_relation: null,
    personnage_relation_id_pers_sourceTopersonnage: {
      id_pers: 1,
      nom_pers: "Alice"
    },
    personnage_relation_id_pers_cibleTopersonnage: {
      id_pers: 2,
      nom_pers: "Thomas"
    }
  };

  let appelsPrisma = 0;
  let idSupprime = null;
  const prisma = {
    personnage: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where.univers.is, { id_user: 1, date_archivage: null });
        return [1, 2].includes(where.id_pers) ? { id_univers: 10 } : null;
      }
    },
    relation: {
      create: async ({ data }) => {
        assert.deepEqual(data, {
          id_pers_source: 1,
          id_pers_cible: 2,
          type_relation: "Ennemi",
          descr_relation: null
        });
        return relation;
      },
      findMany: async ({ where }) => {
        assert.deepEqual(where.OR, [
          { id_pers_source: 2 },
          { id_pers_cible: 2 }
        ]);
        return [relation];
      },
      deleteMany: async ({ where }) => {
        idSupprime = where.id_relation;
        assert.deepEqual(where.OR, [
          { id_pers_source: 2 },
          { id_pers_cible: 2 }
        ]);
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

  const serveur = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    serveur.once("listening", resolve);
    serveur.once("error", reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    serveur.close(error => error ? reject(error) : resolve());
  }));

  const adresse = `http://127.0.0.1:${serveur.address().port}/api/personnages`;
  const headers = {
    "x-session-test": "active",
    "Content-Type": "application/json"
  };

  await t.test("Les trois routes exigent une session authentifiée", async () => {
    for (const [method, chemin] of [
      ["GET", "/1/relations"],
      ["POST", "/1/relations"],
      ["DELETE", "/2/relations/7"]
    ]) {
      const res = await fetch(adresse + chemin, { method });
      assert.equal(res.status, 401);
      await res.json();
    }
    assert.equal(appelsPrisma, 0);
  });

  await t.test("POST crée une relation depuis le personnage source", async () => {
    const res = await fetch(adresse + "/1/relations", {
      method: "POST",
      headers,
      body: JSON.stringify({ id_pers_cible: 2, type_relation: "Ennemi" })
    });
    assert.equal(res.status, 201);
    const donnees = await res.json();
    assert.equal(donnees.relation.id_relation, 7);
    assert.equal(donnees.relation.source.nom_pers, "Alice");
  });

  await t.test("GET consulte les relations depuis le personnage cible", async () => {
    const res = await fetch(adresse + "/2/relations", { headers });
    assert.equal(res.status, 200);
    const donnees = await res.json();
    assert.equal(donnees.relations[0].cible.nom_pers, "Thomas");
  });

  await t.test("DELETE transmet l'identifiant de la relation au contrôleur", async () => {
    const res = await fetch(adresse + "/2/relations/7", {
      method: "DELETE",
      headers
    });
    assert.equal(res.status, 200);
    await res.json();
    assert.equal(idSupprime, 7);
  });
});

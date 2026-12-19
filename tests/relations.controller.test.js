import test from "node:test";
import assert from "node:assert/strict";
import { createRelationsHandlers } from "../src/controllers/relations.controller.js";

const filtreUnivers = {
  is: { id_user: 1, date_archivage: null }
};

const champSource = "personnage_relation_id_pers_sourceTopersonnage";
const champCible = "personnage_relation_id_pers_cibleTopersonnage";

// Simuler Prisma
function preparerTests() {
  const personnages = [
    { id_pers: 1, nom_pers: "Alice", id_univers: 10 },
    { id_pers: 2, nom_pers: "Thomas", id_univers: 10 },
    { id_pers: 3, nom_pers: "Camille", id_univers: 20 }
  ];
  const relations = [];
  let prochainId = 1;

  function enrichirRelation(relation) {
    function personnage(id) {
      const { id_pers, nom_pers } = personnages.find(p => p.id_pers === id);
      return { id_pers, nom_pers };
    }

    return {
      ...relation,
      [champSource]: personnage(relation.id_pers_source),
      [champCible]: personnage(relation.id_pers_cible)
    };
  }

  function correspond(relation, where) {
    const idPersonnage = where.OR[0].id_pers_source;
    const personnage = personnages.find(p => p.id_pers === idPersonnage);
    const filtreAttendu = { id_univers: personnage.id_univers, univers: filtreUnivers };

    assert.deepEqual(where.OR, [
      { id_pers_source: idPersonnage },
      { id_pers_cible: idPersonnage }
    ]);
    assert.deepEqual(where[champSource], { is: filtreAttendu });
    assert.deepEqual(where[champCible], { is: filtreAttendu });

    return (
      (where.id_relation === undefined || relation.id_relation === where.id_relation) &&
      (relation.id_pers_source === idPersonnage || relation.id_pers_cible === idPersonnage)
    );
  }

  const prisma = {
    personnage: {
      findFirst: async ({ where, select }) => {
        assert.deepEqual(where.univers, filtreUnivers);
        assert.deepEqual(select, { id_univers: true });
        return personnages.find(p => p.id_pers === where.id_pers) ?? null;
      }
    },
    relation: {
      create: async ({ data, select }) => {
        assert.equal(select[champSource].select.nom_pers, true);
        assert.equal(select[champCible].select.nom_pers, true);
        if (relations.some(r =>
          r.id_pers_source === data.id_pers_source &&
          r.id_pers_cible === data.id_pers_cible &&
          r.type_relation === data.type_relation
        )) {
          throw Object.assign(new Error("Contrainte unique"), { code: "P2002" });
        }

        const relation = { id_relation: prochainId++, ...data };
        relations.push(relation);
        return enrichirRelation(relation);
      },
      findMany: async ({ where, select }) => {
        assert.equal(select[champSource].select.nom_pers, true);
        assert.equal(select[champCible].select.nom_pers, true);
        return relations.filter(r => correspond(r, where)).map(enrichirRelation);
      },
      deleteMany: async ({ where }) => {
        const index = relations.findIndex(r => correspond(r, where));
        if (index === -1) return { count: 0 };
        relations.splice(index, 1);
        return { count: 1 };
      }
    }
  };

  const handlers = createRelationsHandlers({ getPrisma: async () => prisma });

  async function appeler(handler, params, body = {}) {
    const res = {
      statusCode: 200,
      donnees: null,
      status(code) { this.statusCode = code; return this; },
      json(donnees) { this.donnees = donnees; return this; }
    };

    await handlers[handler]({ params, body, session: { userId: 1 } }, res, erreur => {
      throw erreur;
    });

    return res;
  }

  function creer(idSource = 1, idCible = 2, type = "Ennemi", description) {
    return appeler("creerRelation", { idPersonnage: String(idSource) }, {
      id_pers_cible: idCible,
      type_relation: type,
      descr_relation: description
    });
  }

  return { appeler, creer, prisma, relations };
}

test("Créer une relation et retourner les deux personnages", async () => {
  const { creer } = preparerTests();
  const res = await creer(1, 2, "  Ennemi  ", "  Ancien ami  ");

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.donnees.relation, {
    id_relation: 1,
    id_pers_source: 1,
    id_pers_cible: 2,
    type_relation: "Ennemi",
    descr_relation: "Ancien ami",
    source: { id_pers: 1, nom_pers: "Alice" },
    cible: { id_pers: 2, nom_pers: "Thomas" }
  });
});

test("Refuser un doublon exact après suppression des espaces", async () => {
  const { creer, relations } = preparerTests();
  await creer();
  const res = await creer(1, 2, " Ennemi ");
  assert.equal(res.statusCode, 409);
  assert.equal(relations.length, 1);
});

test("Autoriser plusieurs types de relation et le sens inverse", async () => {
  const { creer, relations } = preparerTests();
  assert.equal((await creer()).statusCode, 201);
  assert.equal((await creer(1, 2, "Frère")).statusCode, 201);
  assert.equal((await creer(2, 1, "Ennemi")).statusCode, 201);
  assert.equal(relations.length, 3);
  assert.equal(relations[0].descr_relation, null);
});

test("Refuser une relation d'un personnage avec lui-même", async () => {
  const { creer, relations } = preparerTests();
  assert.equal((await creer(1, 1)).statusCode, 400);
  assert.equal(relations.length, 0);
});

test("Refuser une relation entre deux univers différents", async () => {
  const { creer, relations } = preparerTests();
  assert.equal((await creer(1, 3)).statusCode, 400);
  assert.equal(relations.length, 0);
});

test("Refuser une relation si la source ou la cible est inaccessible", async () => {
  const { creer, relations } = preparerTests();
  assert.equal((await creer(99, 2)).statusCode, 404);
  assert.equal((await creer(1, 99)).statusCode, 404);
  assert.equal(relations.length, 0);
});

test("Refuser les noms de relation, descriptions et identifiants invalides", async () => {
  const { creer, relations } = preparerTests();
  for (const type of [null, "", "   ", "a".repeat(101), 42]) {
    assert.equal((await creer(1, 2, type)).statusCode, 400);
  }
  assert.equal((await creer(1, 2, "Ennemi", 42)).statusCode, 400);
  for (const id of [0, -1, "abc", true, [2], 2.5, 2147483648]) {
    assert.equal((await creer(1, id)).statusCode, 400);
  }
  assert.equal(relations.length, 0);
});

test("Lister une relation depuis ses deux extrémités sans inverser son sens", async () => {
  const { appeler, creer } = preparerTests();
  await creer();

  const source = await appeler("listerRelationsPersonnage", { idPersonnage: "1" });
  const cible = await appeler("listerRelationsPersonnage", { idPersonnage: "2" });

  assert.equal(source.statusCode, 200);
  assert.equal(cible.statusCode, 200);
  assert.equal(source.donnees.relations.length, 1);
  assert.deepEqual(source.donnees.relations, cible.donnees.relations);
  assert.equal(cible.donnees.relations[0].source.nom_pers, "Alice");
  assert.equal(cible.donnees.relations[0].cible.nom_pers, "Thomas");
});

test("Retourner une liste vide si aucune relation n'existe", async () => {
  const { appeler } = preparerTests();
  const res = await appeler("listerRelationsPersonnage", { idPersonnage: "1" });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.donnees.relations, []);
});

test("Refuser de lister les relations d'un personnage inaccessible", async () => {
  const { appeler } = preparerTests();
  const res = await appeler("listerRelationsPersonnage", { idPersonnage: "99" });
  assert.equal(res.statusCode, 404);
});

test("Supprimer uniquement la relation choisie depuis la fiche cible", async () => {
  const { appeler, creer, relations } = preparerTests();
  await creer();
  await creer(1, 2, "Frère");
  await creer(2, 1, "Ennemi");

  const res = await appeler("supprimerRelation", { idPersonnage: "2", idRelation: "1" });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(relations.map(r => r.id_relation), [2, 3]);
});

test("Refuser la suppression depuis un personnage qui ne fait pas partie de la relation", async () => {
  const { appeler, creer, relations } = preparerTests();
  await creer();
  const res = await appeler("supprimerRelation", { idPersonnage: "3", idRelation: "1" });
  assert.equal(res.statusCode, 404);
  assert.equal(relations.length, 1);
});

test("Refuser la suppression d'une relation inexistante ou inaccessible", async () => {
  const { appeler, creer, relations } = preparerTests();
  await creer();
  assert.equal((await appeler("supprimerRelation", {
    idPersonnage: "1", idRelation: "99"
  })).statusCode, 404);
  assert.equal((await appeler("supprimerRelation", {
    idPersonnage: "99", idRelation: "1"
  })).statusCode, 404);
  assert.equal(relations.length, 1);
});

test("Transmettre les erreurs Prisma inattendues au middleware Express", async () => {
  const { appeler, prisma } = preparerTests();
  const erreur = new Error("Erreur de connexion");
  prisma.relation.create = async () => { throw erreur; };
  await assert.rejects(appeler("creerRelation", { idPersonnage: "1" }, {
    id_pers_cible: 2, type_relation: "Ennemi"
  }), erreur);
});

import test from "node:test";
import assert from "node:assert/strict";

import {
  createEvenementsHandlers
} from "../src/controllers/evenements.controller.js";

// ==========================================
// OUTILS COMMUNS
// ==========================================

function creerReponse() {
  return {
    statusCode: 200,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(donnees) {
      this.body = donnees;
      return this;
    }
  };
}

function creerPrisma({
  univers = {},
  lieu = {},
  evenement = {}
} = {}) {
  return {
    univers: {
      async findFirst() {
        return { id_univers: 3 };
      },
      ...univers
    },

    lieu: {
      async findFirst() {
        return { id_lieu: 7 };
      },
      ...lieu
    },

    evenement: {
      async findFirst() {
        return { id_univers: 3 };
      },
      async findMany() {
        return [];
      },
      async count() {
        return 0;
      },
      async create(options) {
        return { id_even: 1, ...options.data };
      },
      async updateMany() {
        return { count: 1 };
      },
      ...evenement
    }
  };
}

async function appeler(handler, prisma, {
  params = {},
  query = {},
  body = {},
  userId = 5
} = {}) {
  const handlers = createEvenementsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params,
    query,
    body,
    session: { userId }
  };

  const res = creerReponse();

  await handlers[handler](req, res, (error) => {
    throw error;
  });

  return res;
}

// ==========================================
// CREATE : CREATION DES EVENEMENTS
// ==========================================

test("Créer un événement sans lieu", async () => {
  let donnees;

  const prisma = creerPrisma({
    evenement: {
      async create(options) {
        donnees = options.data;
        return { id_even: 1, ...options.data };
      }
    }
  });

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },
    body: {
      nom_even: "La chute du royaume"
    }
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donnees.id_univers, 3);
  assert.equal(donnees.id_lieu, null);
  assert.equal(donnees.nom_even, "La chute du royaume");
});

test("Créer un événement avec un lieu du même univers", async () => {
  let donnees;

  const prisma = creerPrisma({
    evenement: {
      async create(options) {
        donnees = options.data;
        return { id_even: 1, ...options.data };
      }
    }
  });

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },
    body: {
      nom_even: "La bataille d'Astral",
      id_lieu: 7
    }
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donnees.id_lieu, 7);
});

test("Refuser un lieu appartenant à un autre univers", async () => {
  let creationEffectuee = false;

  const prisma = creerPrisma({
    lieu: {
      async findFirst() {
        return null;
      }
    },
    evenement: {
      async create() {
        creationEffectuee = true;
      }
    }
  });

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },
    body: {
      nom_even: "Événement interdit",
      id_lieu: 8
    }
  });

  assert.equal(res.statusCode, 400);
  assert.equal(creationEffectuee, false);
});

test("Refuser la création dans un univers non autorisé", async () => {
  let creationEffectuee = false;

  const prisma = creerPrisma({
    univers: {
      async findFirst() {
        return null;
      }
    },
    evenement: {
      async create() {
        creationEffectuee = true;
      }
    }
  });

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },
    body: { nom_even: "Événement interdit" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(creationEffectuee, false);
});

test("Refuser la création avec un nom vide", async () => {
  let prismaAppele = false;

  const prisma = creerPrisma();

  const res = await appeler("creerEvenement", {
    ...prisma,
    evenement: {
      async create() {
        prismaAppele = true;
      }
    }
  }, {
    params: { id: "3" },
    body: { nom_even: "   " }
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

// ==========================================
// READ : LECTURE DES EVENEMENTS
// ==========================================

test("Lister les événements d'un univers autorisé", async () => {
  let filtre;

  const prisma = creerPrisma({
    evenement: {
      async findMany(options) {
        filtre = options.where;

        return [{
          id_even: 1,
          nom_even: "La chute du royaume"
        }];
      }
    }
  });

  const res = await appeler("listerEvenements", prisma, {
    params: { id: "3" }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.evenements.length, 1);

  assert.deepEqual(filtre, {
    id_univers: 3
  });
});

test("Refuser les événements d'un univers non autorisé", async () => {
  let lectureEffectuee = false;

  const prisma = creerPrisma({
    univers: {
      async findFirst() {
        return null;
      }
    },
    evenement: {
      async findMany() {
        lectureEffectuee = true;
        return [];
      }
    }
  });

  const res = await appeler("listerEvenements", prisma, {
    params: { id: "3" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(lectureEffectuee, false);
});

test("Consulter un événement appartenant au propriétaire", async () => {
  const prisma = creerPrisma({
    evenement: {
      async findFirst() {
        return {
          id_even: 7,
          nom_even: "La bataille d'Astral",
          lieu: {
            nom_lieu: "Château d'Astral"
          },
          univers: {
            id_univers: 3,
            nom_univers: "Eldoria"
          }
        };
      }
    }
  });

  const res = await appeler("consulterEvenement", prisma, {
    params: { idEven: "7" }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(
    res.body.evenement.nom_even,
    "La bataille d'Astral"
  );
  assert.equal(
    res.body.evenement.lieu.nom_lieu,
    "Château d'Astral"
  );
});

test("Refuser la consultation d'un événement inaccessible", async () => {
  const prisma = creerPrisma({
    evenement: {
      async findFirst() {
        return null;
      }
    }
  });

  const res = await appeler("consulterEvenement", prisma, {
    params: { idEven: "999" }
  });

  assert.equal(res.statusCode, 404);
});

test("Lister les événements avec pagination et filtre par univers", async () => {
  let optionsPrisma;

  const evenements = Array.from(
    { length: 21 },
    (_, index) => ({
      id_even: index + 1,
      nom_even: `Événement ${index + 1}`
    })
  );

  const prisma = creerPrisma({
    evenement: {
      async count(options) {
        assert.deepEqual(options.where, {
          id_univers: 3,
          univers: {
            is: {
              id_user: 5,
              date_archivage: null
            }
          }
        });

        return 45;
      },

      async findMany(options) {
        optionsPrisma = options;
        return evenements;
      }
    }
  });

  const res = await appeler("listerTousEvenements", prisma, {
    query: {
      page: "1",
      univers: "3"
    }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.evenements.length, 20);
  assert.equal(res.body.pageSuivante, true);
  assert.equal(res.body.totalPages, 3);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);

  assert.deepEqual(optionsPrisma.where, {
    id_univers: 3,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

// ==========================================
// UPDATE : MODIFICATION DES EVENEMENTS
// ==========================================

test("Modifier les informations d'un événement", async () => {
  let modifications;

  const prisma = creerPrisma({
    evenement: {
      async updateMany(options) {
        modifications = options.data;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },
    body: {
      nom_even: "La bataille finale",
      desc_even: "Une bataille décisive.",
      ordre_chrono: 2
    }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(modifications, {
    nom_even: "La bataille finale",
    desc_even: "Une bataille décisive.",
    ordre_chrono: 2
  });
});

test("Associer un nouveau lieu du même univers", async () => {
  let modifications;

  const prisma = creerPrisma({
    evenement: {
      async updateMany(options) {
        modifications = options.data;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },
    body: { id_lieu: 7 }
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(modifications, { id_lieu: 7 });
});

test("Retirer le lieu sans supprimer l'événement", async () => {
  let modifications;

  const prisma = creerPrisma({
    evenement: {
      async updateMany(options) {
        modifications = options.data;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },
    body: { id_lieu: null }
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(modifications, { id_lieu: null });
});

test("Refuser un lieu appartenant à un autre univers", async () => {
  let modificationEffectuee = false;

  const prisma = creerPrisma({
    lieu: {
      async findFirst() {
        return null;
      }
    },
    evenement: {
      async updateMany() {
        modificationEffectuee = true;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },
    body: { id_lieu: 15 }
  });

  assert.equal(res.statusCode, 400);
  assert.equal(modificationEffectuee, false);
});

test("Refuser la modification d'un événement inaccessible", async () => {
  let modificationEffectuee = false;

  const prisma = creerPrisma({
    evenement: {
      async findFirst() {
        return null;
      },
      async updateMany() {
        modificationEffectuee = true;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "999" },
    body: { nom_even: "Nouvel événement" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(modificationEffectuee, false);
});

// Vérifier plusieurs validations avec un seul groupe de tests.

test("Refuser les données de modification invalides", async (t) => {
  const casInvalides = [
    {
      nom: "Un nom vide",
      body: { nom_even: "   " }
    },
    {
      nom: "Un champ interdit",
      body: { id_univers: 99 }
    },
    {
      nom: "Un ordre chronologique invalide",
      body: { ordre_chrono: "deux" }
    }
  ];

  for (const cas of casInvalides) {
    await t.test(cas.nom, async () => {
      let prismaAppele = false;

      const prisma = creerPrisma();

      const res = await appeler("modifierEvenement", {
        ...prisma,
        evenement: {
          async findFirst() {
            prismaAppele = true;
            return { id_univers: 3 };
          }
        }
      }, {
        params: { idEven: "7" },
        body: cas.body
      });

      assert.equal(res.statusCode, 400);
      assert.equal(prismaAppele, false);
    });
  }
});

// ==========================================
// DELETE : SUPPRESSION DES EVENEMENTS
// ==========================================

test("Supprimer un événement appartenant au propriétaire", async () => {
  let optionsPrisma;

  const prisma = creerPrisma({
    evenement: {
      async deleteMany(options) {
        optionsPrisma = options;
        return { count: 1 };
      }
    }
  });

  const res = await appeler("supprimerEvenement", prisma, {
    params: { idEven: "7" }
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.message,
    "Événement supprimé avec succès."
  );

  assert.deepEqual(optionsPrisma.where, {
    id_even: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

test("Refuser la suppression d'un événement inaccessible", async () => {
  let optionsPrisma;

  const prisma = creerPrisma({
    evenement: {
      async deleteMany(options) {
        optionsPrisma = options;
        return { count: 0 };
      }
    }
  });

  const res = await appeler("supprimerEvenement", prisma, {
    params: { idEven: "999" }
  });

  assert.equal(res.statusCode, 404);

  assert.equal(
    res.body.error,
    "Événement introuvable."
  );

  assert.equal(
    optionsPrisma.where.id_even,
    999
  );
});

test("Refuser la suppression avec un identifiant invalide", async () => {
  let prismaAppele = false;

  const res = await appeler("supprimerEvenement", {
    evenement: {
      async deleteMany() {
        prismaAppele = true;
      }
    }
  }, {
    params: { idEven: "abc" }
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});
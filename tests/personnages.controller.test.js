import test from "node:test";
import assert from "node:assert/strict";

import {
  createPersonnagesHandlers
} from "../src/controllers/personnages.controller.js";

// Simuler une réponse Express.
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

// ==========================================
// TESTS : LISTE DES PERSONNAGES
// ==========================================

test("Lister les personnages d'un univers autorisé", async () => {
  let filtreUnivers;

  const prisma = {
    univers: {
      async findFirst(options) {
        filtreUnivers = options.where;
        return { id_univers: 3 };
      }
    },

    personnage: {
      async findMany() {
        return [
          {
            id_pers: 1,
            id_univers: 3,
            nom_pers: "Aeloria"
          }
        ];
      }
    }
  };

  const { listerPersonnages } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerPersonnages(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.personnages.length, 1);

  assert.deepEqual(filtreUnivers, {
    id_univers: 3,
    id_user: 5,
    date_archivage: null
  });
});

test("Refuser les personnages d'un univers non autorisé", async () => {
  let lectureEffectuee = false;

  const prisma = {
    univers: {
      async findFirst() {
        return null;
      }
    },

    personnage: {
      async findMany() {
        lectureEffectuee = true;
        return [];
      }
    }
  };

  const { listerPersonnages } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 8 }
  };

  const res = creerReponse();

  await listerPersonnages(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(lectureEffectuee, false);
});

// ==========================================
// TESTS : LISTE GENERALE ET PAGINATION
// ==========================================

test("Lister les personnages avec pagination", async () => {
  let optionsPrisma;

  const prisma = {
    personnage: {
      async count() {
        return 45;
      },

      async findMany(options) {
        optionsPrisma = options;

        return Array.from({ length: 21 }, (_, index) => ({
          id_pers: index + 1,
          nom_pers: `Personnage ${index + 1}`
        }));
      }
    }
  };

  const { listerTousPersonnages } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: { page: "1" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousPersonnages(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.personnages.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);
});

test("Refuser un numéro de page invalide", async () => {
  let prismaAppele = false;

  const { listerTousPersonnages } = createPersonnagesHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    query: { page: "-1" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousPersonnages(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

test("Filtrer les personnages par univers", async () => {
  let optionsPrisma;

  const prisma = {
    personnage: {
      async count() {
        return 1;
      },

      async findMany(options) {
        optionsPrisma = options;
        return [];
      }
    }
  };

  const { listerTousPersonnages } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: {
      page: "1",
      univers: "2"
    },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousPersonnages(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    id_univers: 2,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

// ==========================================
// TESTS : CRÉATION
// ==========================================

test("Créer un personnage dans un univers autorisé", async () => {
  let donneesCreees;

  const prisma = {
    univers: {
      async findFirst() {
        return { id_univers: 3 };
      }
    },

    personnage: {
      async create(options) {
        donneesCreees = options.data;

        return {
          id_pers: 1,
          ...options.data
        };
      }
    }
  };

  const { creerPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 },
    body: {
      nom_pers: " Aeloria ",
      desc_pers: "Une magicienne.",
      hist_pers: "Originaire d'Eldoria."
    }
  };

  const res = creerReponse();

  await creerPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.personnage.id_pers, 1);

  assert.deepEqual(donneesCreees, {
    id_univers: 3,
    nom_pers: "Aeloria",
    desc_pers: "Une magicienne.",
    hist_pers: "Originaire d'Eldoria."
  });
});

test("Refuser la création d'un personnage sans nom", async () => {
  let prismaAppele = false;

  const { creerPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 },
    body: {
      nom_pers: "   "
    }
  };

  const res = creerReponse();

  await creerPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

test("Refuser la création dans un univers non autorisé", async () => {
  const prisma = {
    univers: {
      async findFirst() {
        return null;
      }
    },

    personnage: {
      async create() {
        assert.fail("Aucun personnage ne devrait être créé.");
      }
    }
  };

  const { creerPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 8 },
    body: {
      nom_pers: "Aeloria"
    }
  };

  const res = creerReponse();

  await creerPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
});

// ==========================================
// TESTS : CONSULTATION
// ==========================================

test("Consulter un personnage appartenant au propriétaire", async () => {
  let filtrePrisma;

  const prisma = {
    personnage: {
      async findFirst(options) {
        filtrePrisma = options.where;

        return {
          id_pers: 7,
          id_univers: 2,
          nom_pers: "Aeloria",
          univers: {
            id_univers: 2,
            nom_univers: "Eldoria"
          }
        };
      }
    }
  };

  const { consulterPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "7" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await consulterPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.personnage.id_pers, 7);

  assert.deepEqual(filtrePrisma, {
    id_pers: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

test("Refuser la consultation d'un personnage inaccessible", async () => {
  const prisma = {
    personnage: {
      async findFirst() {
        return null;
      }
    }
  };

  const { consulterPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "999" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await consulterPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});

// ==========================================
// TESTS : MODIFICATION
// ==========================================

test("Modifier un personnage appartenant au propriétaire", async () => {
  let optionsPrisma;

  const prisma = {
    personnage: {
      async updateMany(options) {
        optionsPrisma = options;
        return { count: 1 };
      }
    }
  };

  const { modifierPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "7" },
    session: { userId: 5 },
    body: {
      nom_pers: "Aeloria la Grande",
      desc_pers: "Une puissante magicienne."
    }
  };

  const res = creerReponse();

  await modifierPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    id_pers: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });

  assert.deepEqual(optionsPrisma.data, {
    nom_pers: "Aeloria la Grande",
    desc_pers: "Une puissante magicienne."
  });
});

test("Refuser la modification d'un personnage inaccessible", async () => {
  const prisma = {
    personnage: {
      async updateMany() {
        return { count: 0 };
      }
    }
  };

  const { modifierPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "999" },
    session: { userId: 5 },
    body: {
      nom_pers: "Nouveau nom"
    }
  };

  const res = creerReponse();

  await modifierPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
});

test("Refuser la modification d'un champ interdit", async () => {
  let prismaAppele = false;

  const { modifierPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { idPersonnage: "7" },
    session: { userId: 5 },
    body: {
      id_univers: 99
    }
  };

  const res = creerReponse();

  await modifierPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

// ==========================================
// TESTS : SUPPRESSION
// ==========================================

test("Supprimer un personnage appartenant au propriétaire", async () => {
  let filtrePrisma;

  const prisma = {
    personnage: {
      async deleteMany(options) {
        filtrePrisma = options.where;
        return { count: 1 };
      }
    }
  };

  const { supprimerPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "7" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await supprimerPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(filtrePrisma, {
    id_pers: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

test("Refuser la suppression d'un personnage inaccessible", async () => {
  const prisma = {
    personnage: {
      async deleteMany() {
        return { count: 0 };
      }
    }
  };

  const { supprimerPersonnage } = createPersonnagesHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idPersonnage: "999" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await supprimerPersonnage(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});

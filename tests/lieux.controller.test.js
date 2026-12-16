import test from "node:test";
import assert from "node:assert/strict";

import {
  createLieuxHandlers
} from "../src/controllers/lieux.controller.js";

// ==========================================
// OUTIL COMMUN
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

// ==========================================
// READ : LECTURE DES LIEUX
// ==========================================

test("Lister les lieux d'un univers appartenant au proprietaire", async () => {
  let filtreUnivers;
  let filtreLieux;

  const prisma = {
    univers: {
      async findFirst(options) {
        filtreUnivers = options.where;
        return { id_univers: 3 };
      }
    },

    lieu: {
      async findMany(options) {
        filtreLieux = options.where;

        return [
          {
            id_lieu: 1,
            id_univers: 3,
            nom_lieu: "Château d'Astral"
          }
        ];
      }
    }
  };

  const { listerLieux } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(filtreUnivers, {
    id_univers: 3,
    id_user: 5,
    date_archivage: null
  });

  assert.deepEqual(filtreLieux, {
    id_univers: 3
  });

  assert.equal(res.body.lieux.length, 1);
});

test("Refuser les lieux d'un univers non autorise", async () => {
  let lectureEffectuee = false;

  const prisma = {
    univers: {
      async findFirst() {
        return null;
      }
    },

    lieu: {
      async findMany() {
        lectureEffectuee = true;
        return [];
      }
    }
  };

  const { listerLieux } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 8 }
  };

  const res = creerReponse();

  await listerLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(lectureEffectuee, false);
});

// ==========================================
// READ : LISTE GENERALE ET PAGINATION
// ==========================================

test("Lister uniquement les lieux des univers actifs du proprietaire", async () => {
  let optionsPrisma;

  const prisma = {
    lieu: {
      async count() {
        return 1;
      },

      async findMany(options) {
        optionsPrisma = options;

        return [
          {
            id_lieu: 1,
            nom_lieu: "Forêt des Murmures",
            desc_lieu: "Une forêt mystérieuse",
            univers: {
              id_univers: 2,
              nom_univers: "Eldoria"
            }
          }
        ];
      }
    }
  };

  const { listerTousLieux } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: {},
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });

  assert.equal(res.body.lieux.length, 1);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 1);
  assert.equal(res.body.pageSuivante, false);
});

test("Signaler une page suivante quand plus de 20 lieux existent", async () => {
  const lieuxSimules = Array.from(
    { length: 21 },
    (_, index) => ({
      id_lieu: index + 1,
      nom_lieu: `Lieu ${index + 1}`
    })
  );

  let optionsPrisma;

  const prisma = {
    lieu: {
      async count() {
        return 45;
      },

      async findMany(options) {
        optionsPrisma = options;
        return lieuxSimules;
      }
    }
  };

  const { listerTousLieux } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: { page: "1" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.lieux.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);
});

test("Refuser un numero de page invalide", async () => {
  let prismaAppele = false;

  const { listerTousLieux } = createLieuxHandlers({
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

  await listerTousLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

test("Filtrer les lieux par univers en conservant la verification du proprietaire", async () => {
  let optionsPrisma;

  const prisma = {
    lieu: {
      async count() {
        return 0;
      },

      async findMany(options) {
        optionsPrisma = options;
        return [];
      }
    }
  };

  const { listerTousLieux } = createLieuxHandlers({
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

  await listerTousLieux(req, res, (error) => {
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

  assert.equal(res.body.lieux.length, 0);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 1);
});

test("Refuser un filtre d'univers invalide", async () => {
  let prismaAppele = false;

  const { listerTousLieux } = createLieuxHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    query: { univers: "abc" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerTousLieux(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.error,
    "Identifiant d'univers invalide."
  );

  assert.equal(prismaAppele, false);
});

// ==========================================
// READ : CONSULTATION INDIVIDUELLE
// ==========================================

test("Consulter un lieu de son univers actif", async () => {
  let filtrePrisma;

  const prisma = {
    lieu: {
      async findFirst(options) {
        filtrePrisma = options.where;

        return {
          id_lieu: 7,
          id_univers: 2,
          nom_lieu: "Forêt des Murmures",
          desc_lieu: "Une forêt ancienne.",
          hist_lieu: null,
          univers: {
            id_univers: 2,
            nom_univers: "Eldoria"
          }
        };
      }
    }
  };

  const { consulterLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idLieu: "7" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await consulterLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.lieu.id_lieu, 7);

  assert.deepEqual(filtrePrisma, {
    id_lieu: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});

test("Refuser un lieu inaccessible", async () => {
  const prisma = {
    lieu: {
      async findFirst() {
        return null;
      }
    }
  };

  const { consulterLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idLieu: "999" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await consulterLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});

// ==========================================
// UPDATE : MODIFICATION DES LIEUX
// ==========================================

test("Modifier un lieu appartenant au proprietaire", async () => {
  let optionsPrisma;

  const prisma = {
    lieu: {
      async updateMany(options) {
        optionsPrisma = options;
        return { count: 1 };
      }
    }
  };

  const { modifierLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idLieu: "7" },
    session: { userId: 5 },
    body: {
      nom_lieu: "Forêt enchantée",
      desc_lieu: "Une forêt magique."
    }
  };

  const res = creerReponse();

  await modifierLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    id_lieu: 7,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });

  assert.deepEqual(optionsPrisma.data, {
    nom_lieu: "Forêt enchantée",
    desc_lieu: "Une forêt magique."
  });
});

test("Refuser la modification d'un lieu inaccessible", async () => {
  const prisma = {
    lieu: {
      async updateMany() {
        return { count: 0 };
      }
    }
  };

  const { modifierLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idLieu: "999" },
    session: { userId: 5 },
    body: {
      nom_lieu: "Nouveau nom"
    }
  };

  const res = creerReponse();

  await modifierLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});

test("Refuser la modification avec un nom vide", async () => {
  let prismaAppele = false;

  const { modifierLieu } = createLieuxHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { idLieu: "7" },
    session: { userId: 5 },
    body: {
      nom_lieu: "   "
    }
  };

  const res = creerReponse();

  await modifierLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});

test("Refuser la modification d'un champ interdit", async () => {
  let prismaAppele = false;

  const { modifierLieu } = createLieuxHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { idLieu: "7" },
    session: { userId: 5 },
    body: {
      id_univers: 99
    }
  };

  const res = creerReponse();

  await modifierLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(
    res.body.error,
    "Champs de modification invalides."
  );

  assert.equal(prismaAppele, false);
});
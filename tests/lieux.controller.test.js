import test from "node:test";
import assert from "node:assert/strict";

import {
  createLieuxHandlers
} from "../src/controllers/lieux.controller.js";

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
  let lectureLieuxEffectuee = false;

  const prisma = {
    univers: {
      async findFirst() {
        return null;
      }
    },

    lieu: {
      async findMany() {
        lectureLieuxEffectuee = true;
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
  assert.equal(lectureLieuxEffectuee, false);
});

test("Creer un lieu dans un univers du proprietaire", async () => {
  let donneesEnregistrees;

  const prisma = {
    univers: {
      async findFirst() {
        return { id_univers: 3 };
      }
    },

    lieu: {
      async create(options) {
        donneesEnregistrees = options.data;

        return {
          id_lieu: 1,
          ...options.data
        };
      }
    }
  };


  const { creerLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 },
    body: {
      nom_lieu: "Forêt des Murmures",
      desc_lieu: "Une forêt mystérieuse."
    }
  };

  const res = creerReponse();

  await creerLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.equal(
    donneesEnregistrees.nom_lieu,
    "Forêt des Murmures"
  );
  assert.equal(donneesEnregistrees.id_univers, 3);
  assert.equal(donneesEnregistrees.hist_lieu, null);
});

test("Refuser la creation d'un lieu sans nom", async () => {
  let prismaAppele = false;

  const { creerLieu } = createLieuxHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 },
    body: {
      nom_lieu: "   "
    }
  };

  const res = creerReponse();

  await creerLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});


test("Refuser la creation dans un univers non autorise", async () => {
  let creationEffectuee = false;
  let filtreUnivers;

  const prisma = {
    univers: {
      async findFirst(options) {
        filtreUnivers = options.where;
        return null;
      }
    },

    lieu: {
      async create() {
        creationEffectuee = true;
        return {};
      }
    }
  };

  const { creerLieu } = createLieuxHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "8" },
    session: { userId: 5 },
    body: {
      nom_lieu: "Château interdit"
    }
  };

  const res = creerReponse();

  await creerLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(creationEffectuee, false);

  assert.deepEqual(filtreUnivers, {
    id_univers: 8,
    id_user: 5,
    date_archivage: null
  });
});


test("Consulter un lieu appartenant a un univers autorise", async () => {
  let filtrePrisma;

  const prisma = {
    lieu: {
      async findFirst(options) {
        filtrePrisma = options.where;

        return {
          id_lieu: 7,
          id_univers: 2,
          nom_lieu: "Forêt des Murmures",
          desc_lieu: "Une forêt mystérieuse.",
          hist_lieu: "Une histoire ancienne.",
          univers: {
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
    params: {
      id: "2",
      idLieu: "7"
    },
    session: {
      userId: 5
    }
  };

  const res = creerReponse();

  await consulterLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.lieu.nom_lieu,
    "Forêt des Murmures"
  );

  assert.deepEqual(filtrePrisma, {
    id_lieu: 7,
    id_univers: 2,
    univers: {
      is: {
        id_user: 5,
        date_archivage: null
      }
    }
  });
});


test("Refuser un lieu inexistant ou non autorise", async () => {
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
    params: {
      id: "2",
      idLieu: "999"
    },
    session: {
      userId: 5
    }
  };

  const res = creerReponse();

  await consulterLieu(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);

  assert.equal(
    res.body.error,
    "Lieu introuvable."
  );
});

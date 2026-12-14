import test from "node:test";
import assert from "node:assert/strict";

import {
  createUniversHandlers
} from "../src/controllers/univers.controller.js";

function creerReponse() {
  return {
    statusCode: 200,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.body = data;
      return this;
    }
  };
}

test("Creation d'un univers prive par defaut", async () => {
  let donneesEnregistrees;

  const prisma = {
    univers: {
      async create(options) {
        donneesEnregistrees = options.data;

        return {
          id_univers: 1,
          ...options.data
        };
      }
    }
  };

  const { creerUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    session: { userId: 5 },
    body: {
      nom_univers: "Eldoria",
      desc_univers: "Un monde fantastique"
    }
  };

  const res = creerReponse();

  await creerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donneesEnregistrees.nom_univers, "Eldoria");
  assert.equal(donneesEnregistrees.est_public, false);
  assert.equal(donneesEnregistrees.id_user, 5);
});

test("Refus d'un univers sans nom", async () => {
  let appelPrisma = false;

  const { creerUnivers } = createUniversHandlers({
    getPrisma: async () => {
      appelPrisma = true;
      return {};
    }
  });

  const req = {
    session: { userId: 5 },
    body: { nom_univers: "   " }
  };

  const res = creerReponse();

  await creerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(appelPrisma, false);
});

test("Le proprietaire provient de la session", async () => {
  let donneesEnregistrees;

  const prisma = {
    univers: {
      async create(options) {
        donneesEnregistrees = options.data;
        return {
          id_univers: 2,
          ...options.data
        };
      }
    }
  };

  const { creerUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    session: { userId: 5 },
    body: {
      nom_univers: "Nova Terra",
      id_user: 999
    }
  };

  const res = creerReponse();

  await creerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donneesEnregistrees.id_user, 5);
});

test("Lister uniquement les univers du proprietaire", async () => {
  let filtreUtilise;

  const prisma = {
    univers: {
      async findMany(options) {
        filtreUtilise = options.where;

        return [
          {
            id_univers: 1,
            nom_univers: "Eldoria",
            est_public: false
          }
        ];
      }
    }
  };

  const { listerUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(filtreUtilise, { id_user: 5 });
  assert.equal(res.body.univers.length, 1);
});


test("La consultation autorise le proprietaire ou un univers public", async () => {
  let filtreUtilise;

  // Simulation de Prisma
  const prisma = {
    univers: {
      async findFirst(options) {
        // Conserver le filtre transmis par le controleur
        filtreUtilise = options.where;

        return {
          id_univers: 2,
          nom_univers: "Eldoria",
          est_public: true
        };
      }
    }
  };

  const { consulterUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  // Simulation d'une requete du compte 5
  const req = {
    params: {
      id: "2"
    },
    session: {
      userId: 5
    }
  };

  const res = creerReponse();

  await consulterUnivers(req, res, (error) => {
    throw error;
  });

  // Verifier que le controleur utilise le bon filtre
  assert.deepEqual(filtreUtilise, {
    id_univers: 2,
    OR: [
      { id_user: 5 },
      { est_public: true }
    ]
  });

  // Verifier que la reponse est un succes
  assert.equal(res.statusCode, 200);
});

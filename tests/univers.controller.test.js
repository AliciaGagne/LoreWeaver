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

test("Lister uniquement les univers actifs du proprietaire", async () => {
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
  assert.deepEqual(filtreUtilise, {
    id_user: 5,
    date_archivage: null
  });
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
      {
        est_public: true,
        date_archivage: null
      }
    ]
  });

  // Verifier que la reponse est un succes
  assert.equal(res.statusCode, 200);
});


test("modifierUnivers modifie uniquement les champs fournis", async () => {
  let optionsUtilisees;

  const prisma = {
    univers: {
      async updateMany(options) {
        optionsUtilisees = options;
        return { count: 1 };
      },

      async findUnique() {
        return {
          id_univers: 2,
          nom_univers: "Eldoria revisité",
          desc_univers: "Un monde fantastique.",
          est_public: false
        };
      }
    }
  };

  const { modifierUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 },
    body: {
      nom_univers: "Eldoria revisité"
    }
  };

  const res = creerReponse();

  await modifierUnivers(req, res, (error) => {
    throw error;
  });

  assert.deepEqual(optionsUtilisees.data, {
    nom_univers: "Eldoria revisité"
  });

  assert.equal(res.statusCode, 200);
});


test("modifierUnivers limite la modification au proprietaire", async () => {
  let filtreUtilise;

  const prisma = {
    univers: {
      async updateMany(options) {
        filtreUtilise = options.where;
        return { count: 1 };
      },

      async findUnique() {
        return {
          id_univers: 2,
          nom_univers: "Eldoria"
        };
      }
    }
  };

  const { modifierUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 },
    body: {
      nom_univers: "Eldoria"
    }
  };

  const res = creerReponse();

  await modifierUnivers(req, res, (error) => {
    throw error;
  });

  assert.deepEqual(filtreUtilise, {
    id_univers: 2,
    id_user: 5
  });
});


test("modifierUnivers refuse la modification de id_user", async () => {
  let prismaAppele = false;

  const prisma = {
    univers: {
      async updateMany() {
        prismaAppele = true;
        return { count: 1 };
      }
    }
  };

  const { modifierUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 },
    body: {
      id_user: 999
    }
  };

  const res = creerReponse();

  await modifierUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});


test("modifierUnivers retourne 404 si aucun univers autorise n'est trouve", async () => {
  let lectureEffectuee = false;

  const prisma = {
    univers: {
      async updateMany() {
        return { count: 0 };
      },

      async findUnique() {
        lectureEffectuee = true;
        return null;
      }
    }
  };

  const { modifierUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 },
    body: {
      nom_univers: "Modification non autorisée"
    }
  };

  const res = creerReponse();

  await modifierUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(lectureEffectuee, false);
});


test("consulterUnivers indique true pour le proprietaire", async () => {
  const prisma = {
    univers: {
      async findFirst() {
        return {
          id_univers: 2,
          id_user: 5,
          nom_univers: "Eldoria",
          desc_univers: "Un monde fantastique.",
          histoire_univers: "Une longue histoire.",
          est_public: true,
          date_creation: new Date()
        };
      }
    }
  };

  const { consulterUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 }
  };

  const res = {
    statusCode: null,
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

  await consulterUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.univers.est_proprietaire,
    true
  );

  assert.equal(
    Object.hasOwn(res.body.univers, "id_user"),
    false
  );
});


test("consulterUnivers indique false pour un autre utilisateur", async () => {
  const prisma = {
    univers: {
      async findFirst() {
        return {
          id_univers: 2,
          id_user: 5,
          nom_univers: "Eldoria",
          desc_univers: "Un monde fantastique.",
          histoire_univers: "Une longue histoire.",
          est_public: true,
          date_creation: new Date()
        };
      }
    }
  };

  const { consulterUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 8 }
  };

  const res = {
    statusCode: null,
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

  await consulterUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.univers.est_proprietaire,
    false
  );

  assert.equal(
    res.body.univers.est_public,
    true
  );
});


test("archiverUnivers archive un univers appartenant au proprietaire", async () => {
  let optionsUtilisees;

  const prisma = {
    univers: {
      async updateMany(options) {
        optionsUtilisees = options;
        return { count: 1 };
      }
    }
  };

  const { archiverUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await archiverUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsUtilisees.where, {
    id_univers: 2,
    id_user: 5,
    date_archivage: null
  });

  assert.ok(
    optionsUtilisees.data.date_archivage instanceof Date
  );
});


test("archiverUnivers refuse un univers qui n'appartient pas au proprietaire", async () => {
  const prisma = {
    univers: {
      async updateMany() {
        return { count: 0 };
      }
    }
  };

  const { archiverUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "2" },
    session: { userId: 8 }
  };

  const res = creerReponse();

  await archiverUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
});


test("archiverUnivers refuse un identifiant invalide", async () => {
  let prismaAppele = false;

  const { archiverUnivers } = createUniversHandlers({
    getPrisma: async () => {
      prismaAppele = true;
      return {};
    }
  });

  const req = {
    params: { id: "abc" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await archiverUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.equal(prismaAppele, false);
});


test("listerUniversArchives retourne les univers archives du proprietaire", async () => {
  let filtreUtilise;

  const prisma = {
    univers: {
      async findMany(options) {
        filtreUtilise = options.where;

        return [
          {
            id_univers: 3,
            nom_univers: "Test Archivage",
            date_archivage: new Date()
          }
        ];
      }
    }
  };

  const { listerUniversArchives } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    session: { userId: 5 }
  };

  const res = creerReponse();

  await listerUniversArchives(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(filtreUtilise, {
    id_user: 5,
    date_archivage: {
      not: null
    }
  });

  assert.equal(res.body.univers.length, 1);
  assert.equal(res.body.univers[0].id_univers, 3);
});



test("restaurerUnivers restaure un univers archive du proprietaire", async () => {
  let optionsUtilisees;

  const prisma = {
    univers: {
      async updateMany(options) {
        optionsUtilisees = options;
        return { count: 1 };
      }
    }
  };

  const { restaurerUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await restaurerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  assert.equal(optionsUtilisees.where.id_univers, 3);
  assert.equal(optionsUtilisees.where.id_user, 5);

  assert.equal(
    optionsUtilisees.where.date_archivage.not,
    null
  );

  assert.ok(
    optionsUtilisees.where.date_archivage.gt instanceof Date
  );

  assert.deepEqual(optionsUtilisees.data, {
    date_archivage: null
  });
});


test("restaurerUnivers refuse un univers non autorise", async () => {
  let lectureEffectuee = false;

  const prisma = {
    univers: {
      async updateMany(options) {
        assert.equal(options.where.id_user, 8);
        return { count: 0 };
      },

      async findUnique() {
        lectureEffectuee = true;
        return null;
      }
    }
  };

  const { restaurerUnivers } = createUniversHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { id: "3" },
    session: { userId: 8 }
  };

  const res = creerReponse();

  await restaurerUnivers(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(lectureEffectuee, false);
});


test("supprimerUniversDefinitivement supprime un univers archive", async () => {
  const operations = [];

  const tx = {
    univers: {
      async findFirst(options) {
        operations.push("verification");

        assert.equal(options.where.id_univers, 3);
        assert.equal(options.where.id_user, 5);
        assert.deepEqual(
          options.where.date_archivage,
          { not: null }
        );

        return { id_univers: 3 };
      },

      async deleteMany(options) {
        operations.push("univers");

        assert.equal(options.where.id_user, 5);
        assert.deepEqual(
          options.where.date_archivage,
          { not: null }
        );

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
    async $transaction(operation) {
      return operation(tx);
    }
  };

  const { supprimerUniversDefinitivement } =
    createUniversHandlers({
      getPrisma: async () => prisma
    });

  const req = {
    params: { id: "3" },
    session: { userId: 5 }
  };

  const res = creerReponse();

  await supprimerUniversDefinitivement(
    req,
    res,
    (error) => { throw error; }
  );

  assert.equal(res.statusCode, 200);

  assert.deepEqual(operations, [
    "verification",
    "evenement",
    "faction",
    "lieu",
    "personnage",
    "univers"
  ]);
});

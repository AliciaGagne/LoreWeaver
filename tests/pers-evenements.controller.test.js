import test from "node:test";
import assert from "node:assert/strict";

import {
  createPersEvenementsHandlers
} from "../src/controllers/pers-evenements.controller.js";

// Simuler une réponse Express.
function creerReponse() {
  return {
    statusCode: 200,
    donnees: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(donnees) {
      this.donnees = donnees;
      return this;
    }
  };
}

// Simuler une requête authentifiée.
function creerRequete({
  params = {},
  body = {},
  userId = 1
} = {}) {
  return {
    params,
    body,
    session: { userId }
  };
}

// Préparer les handlers et capturer les erreurs Express.
function preparerTests(prisma) {
  const handlers = createPersEvenementsHandlers({
    getPrisma: async () => prisma
  });

  const res = creerReponse();
  let erreurTransmise = null;

  function next(error) {
    erreurTransmise = error;
  }

  return {
    handlers,
    res,
    next,
    obtenirErreur: () => erreurTransmise
  };
}

// Faux client Prisma : les deux entités
// appartiennent par défaut à l'univers 10.
function creerPrismaAutorise() {
  return {
    personnage: {
      findFirst: async () => ({
        id_univers: 10,
        id_pers: 1
      })
    },

    evenement: {
      findFirst: async () => ({
        id_univers: 10,
        id_even: 2
      })
    },

    pers_evenement: {
      findMany: async () => [],

      create: async (requete) => requete.data,

      updateMany: async () => ({
        count: 1
      }),

      deleteMany: async () => ({
        count: 1
      })
    }
  };
}

// =====================================
// CONSULTATION
// =====================================

test("Lister les personnages d'un événement", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_evenement.findMany = async () => [
    {
      id_pers: 1,
      id_even: 2,
      role_even: "Commandante",
      personnage: {
        nom_pers: "Aeloria"
      }
    }
  ];

  const { handlers, res, next, obtenirErreur } =
    preparerTests(prisma);

  await handlers.listerPersonnagesEvenement(
    creerRequete({
      params: { idEvenement: "2" }
    }),
    res,
    next
  );

  assert.equal(obtenirErreur(), null);
  assert.equal(res.statusCode, 200);
  assert.equal(res.donnees.associations.length, 1);
  assert.equal(
    res.donnees.associations[0].personnage.nom_pers,
    "Aeloria"
  );
  assert.equal(
    res.donnees.associations[0].role_even,
    "Commandante"
  );
});

test("Refuser la consultation d'un événement inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.evenement.findFirst = async () => null;

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerPersonnagesEvenement(
    creerRequete({
      params: { idEvenement: "2" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
  assert.equal(
    res.donnees.error,
    "Événement introuvable."
  );
});

test("Lister les événements d'un personnage", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_evenement.findMany = async () => [
    {
      id_pers: 1,
      id_even: 2,
      role_even: "Témoin",
      evenement: {
        nom_even: "Couronnement royal"
      }
    }
  ];

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerEvenementsPersonnage(
    creerRequete({
      params: { idPersonnage: "1" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.donnees.associations.length, 1);
  assert.equal(
    res.donnees.associations[0].evenement.nom_even,
    "Couronnement royal"
  );
});

test("Refuser la consultation d'un personnage inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.personnage.findFirst = async () => null;

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerEvenementsPersonnage(
    creerRequete({
      params: { idPersonnage: "1" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
  assert.equal(
    res.donnees.error,
    "Personnage introuvable."
  );
});

// =====================================
// CRÉATION
// =====================================

test("Associer un personnage à un événement avec un rôle", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next, obtenirErreur } =
    preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2,
        role_even: "  Commandante  "
      }
    }),
    res,
    next
  );

  assert.equal(obtenirErreur(), null);
  assert.equal(res.statusCode, 201);

  assert.deepEqual(res.donnees.association, {
    id_pers: 1,
    id_even: 2,
    role_even: "Commandante"
  });
});

test("Créer une association sans rôle", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 201);
  assert.equal(
    res.donnees.association.role_even,
    null
  );
});

test("Refuser les identifiants invalides", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: -1,
        id_even: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 400);
});

test("Refuser les associations entre univers différents", async () => {
  const prisma = creerPrismaAutorise();

  prisma.evenement.findFirst = async () => ({
    id_univers: 20
  });

  let creationAppelee = false;

  prisma.pers_evenement.create = async () => {
    creationAppelee = true;
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 400);
  assert.equal(creationAppelee, false);
});

test("Refuser l'association avec un personnage inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.personnage.findFirst = async () => null;

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
});

test("Refuser un rôle dépassant 100 caractères", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2,
        role_even: "A".repeat(101)
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 400);
});

test("Refuser une association en double", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_evenement.create = async () => {
    const erreur = new Error("Contrainte unique");
    erreur.code = "P2002";
    throw erreur;
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_even: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 409);
  assert.match(res.donnees.error, /déjà/);
});

// =====================================
// MODIFICATION DU RÔLE
// =====================================

test("Modifier le rôle d'un personnage dans un événement", async () => {
  const prisma = creerPrismaAutorise();

  let modifications = null;

  prisma.pers_evenement.updateMany = async (requete) => {
    modifications = requete;
    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.modifierAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idEvenement: "2"
      },
      body: {
        role_even: "Éclaireur"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);

  assert.deepEqual(modifications.where, {
    id_pers: 1,
    id_even: 2
  });

  assert.deepEqual(modifications.data, {
    role_even: "Éclaireur"
  });
});

test("Refuser de modifier une association inexistante", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_evenement.updateMany = async () => ({
    count: 0
  });

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.modifierAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idEvenement: "2"
      },
      body: {
        role_even: "Éclaireur"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
});

// =====================================
// SUPPRESSION
// =====================================

test("Supprimer une association sans supprimer les entités", async () => {
  const prisma = creerPrismaAutorise();

  let suppressionAssociation = false;

  prisma.pers_evenement.deleteMany = async (requete) => {
    suppressionAssociation = true;

    assert.deepEqual(requete.where, {
      id_pers: 1,
      id_even: 2
    });

    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idEvenement: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);
  assert.equal(suppressionAssociation, true);
});

test("Refuser de supprimer une association inexistante", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_evenement.deleteMany = async () => ({
    count: 0
  });

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idEvenement: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
});

test("Refuser la suppression d'une association inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.evenement.findFirst = async () => null;

  let suppressionAppelee = false;

  prisma.pers_evenement.deleteMany = async () => {
    suppressionAppelee = true;
    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idEvenement: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
  assert.equal(suppressionAppelee, false);
});
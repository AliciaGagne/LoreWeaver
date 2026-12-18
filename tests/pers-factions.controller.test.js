import test from "node:test";
import assert from "node:assert/strict";

import {
  createPersFactionsHandlers
} from "../src/controllers/pers-factions.controller.js";

// Simuler la réponse Express.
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

// Créer les handlers avec un faux client Prisma.
function preparerTests(prisma) {
  const handlers = createPersFactionsHandlers({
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

// Données simulées appartenant au même univers.
function creerPrismaAutorise() {
  return {
    personnage: {
      findFirst: async () => ({
        id_univers: 10
      })
    },

    faction: {
      findFirst: async () => ({
        id_univers: 10,
        id_faction: 2
      })
    },

    pers_faction: {
      findMany: async () => [],
      create: async (requete) => requete.data,
      updateMany: async () => ({ count: 1 }),
      deleteMany: async () => ({ count: 1 })
    }
  };
}

// =====================================
// CONSULTATION DES ASSOCIATIONS
// =====================================

test("Lister les personnages d'une faction", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_faction.findMany = async () => [
    {
      id_pers: 1,
      id_faction: 2,
      role_faction: "Cheffe",
      personnage: {
        nom_pers: "Aeloria"
      }
    }
  ];

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerMembresFaction(
    creerRequete({
      params: { idFaction: "2" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.donnees.associations.length, 1);
  assert.equal(
    res.donnees.associations[0].personnage.nom_pers,
    "Aeloria"
  );
  assert.equal(
    res.donnees.associations[0].role_faction,
    "Cheffe"
  );
});

test("Refuser de lister une faction inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.faction.findFirst = async () => null;

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerMembresFaction(
    creerRequete({
      params: { idFaction: "2" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
  assert.equal(res.donnees.error, "Faction introuvable.");
});

test("Lister les factions d'un personnage", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_faction.findMany = async () => [
    {
      id_pers: 1,
      id_faction: 2,
      role_faction: "Conseillère",
      faction: {
        nom_faction: "Conseil Royal"
      }
    }
  ];

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerFactionsPersonnage(
    creerRequete({
      params: { idPersonnage: "1" }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.donnees.associations.length, 1);
  assert.equal(
    res.donnees.associations[0].faction.nom_faction,
    "Conseil Royal"
  );
});

test("Refuser de lister un personnage inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.personnage.findFirst = async () => null;

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.listerFactionsPersonnage(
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
// CRÉATION D'ASSOCIATION
// =====================================

test("Associer un personnage à une faction avec un rôle", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_faction: 2,
        role_faction: "  Cheffe  "
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.donnees.association, {
    id_pers: 1,
    id_faction: 2,
    role_faction: "Cheffe"
  });
});

test("Créer une association sans rôle", async () => {
  const prisma = creerPrismaAutorise();

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_faction: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 201);
  assert.equal(
    res.donnees.association.role_faction,
    null
  );
});

test("Refuser les associations entre univers différents", async () => {
  const prisma = creerPrismaAutorise();

  prisma.faction.findFirst = async () => ({
    id_univers: 20
  });

  let creationAppelee = false;

  prisma.pers_faction.create = async () => {
    creationAppelee = true;
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_faction: 2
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
        id_faction: 2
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
        id_faction: 2,
        role_faction: "A".repeat(101)
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 400);
});

test("Refuser une association en double", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_faction.create = async () => {
    const erreur = new Error("Contrainte unique");
    erreur.code = "P2002";
    throw erreur;
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.creerAssociation(
    creerRequete({
      body: {
        id_pers: 1,
        id_faction: 2
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 409);
  assert.match(
    res.donnees.error,
    /déjà/
  );
});

// =====================================
// MODIFICATION DU RÔLE
// =====================================

test("Modifier le rôle d'un personnage dans une faction", async () => {
  const prisma = creerPrismaAutorise();

  let modifications = null;

  prisma.pers_faction.updateMany = async (requete) => {
    modifications = requete;
    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.modifierAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idFaction: "2"
      },
      body: {
        role_faction: "Conseillère"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);

  assert.deepEqual(modifications.data, {
    role_faction: "Conseillère"
  });

  assert.deepEqual(modifications.where, {
    id_pers: 1,
    id_faction: 2
  });
});

test("Refuser la modification d'une association inexistante", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_faction.updateMany = async () => ({
    count: 0
  });

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.modifierAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idFaction: "2"
      },
      body: {
        role_faction: "Membre"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
});

// =====================================
// SUPPRESSION D'ASSOCIATION
// =====================================

test("Supprimer une association sans supprimer les entités", async () => {
  const prisma = creerPrismaAutorise();

  let suppressionAssociation = false;

  prisma.pers_faction.deleteMany = async (requete) => {
    suppressionAssociation = true;

    assert.deepEqual(requete.where, {
      id_pers: 1,
      id_faction: 2
    });

    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idFaction: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 200);
  assert.equal(suppressionAssociation, true);
});

test("Refuser la suppression d'une association inexistante", async () => {
  const prisma = creerPrismaAutorise();

  prisma.pers_faction.deleteMany = async () => ({
    count: 0
  });

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idFaction: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
});

test("Refuser de supprimer une association inaccessible", async () => {
  const prisma = creerPrismaAutorise();

  prisma.faction.findFirst = async () => null;

  let suppressionAppelee = false;

  prisma.pers_faction.deleteMany = async () => {
    suppressionAppelee = true;
    return { count: 1 };
  };

  const { handlers, res, next } = preparerTests(prisma);

  await handlers.supprimerAssociation(
    creerRequete({
      params: {
        idPersonnage: "1",
        idFaction: "2"
      }
    }),
    res,
    next
  );

  assert.equal(res.statusCode, 404);
  assert.equal(suppressionAppelee, false);
});

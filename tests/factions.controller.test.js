import test from "node:test";
import assert from "node:assert/strict";

import { createFactionsHandlers } from "../src/controllers/factions.controller.js";

// Simuler la réponse Express.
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

// Simuler une requête de création de faction.
function creerRequete(body = {}, idUnivers = "1") {
  return {
    params: { id: idUnivers },
    body,
    session: { userId: 1 }
  };
}

test("Créer une faction avec des données valides", async () => {
  const factionCreee = {
    id_faction: 1,
    id_univers: 1,
    nom_faction: "Guilde des mages",
    desc_faction: "Une organisation de magiciens.",
    hist_faction: null
  };

  let donneesRecues;

  const prisma = {
    univers: {
      findFirst: async () => ({ id_univers: 1 })
    },
    faction: {
      create: async (options) => {
        donneesRecues = options.data;
        return factionCreee;
      }
    }
  };

  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = creerRequete({
    nom_faction: "  Guilde des mages  ",
    desc_faction: "Une organisation de magiciens."
  });

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, { faction: factionCreee });

  assert.equal(donneesRecues.nom_faction, "Guilde des mages");
  assert.equal(donneesRecues.id_univers, 1);
  assert.equal(donneesRecues.hist_faction, null);
});

test("Refuser une faction avec un nom vide", async () => {
  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = creerRequete({
    nom_faction: "   "
  });

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /nom de la faction/i);
});

test("Refuser une faction avec un nom trop long", async () => {
  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = creerRequete({
    nom_faction: "A".repeat(151)
  });

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser une description invalide", async () => {
  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = creerRequete({
    nom_faction: "Guilde des mages",
    desc_faction: 123
  });

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la création dans un univers inaccessible", async () => {
  let creationAppelee = false;
  let filtreUnivers;

  const prisma = {
    univers: {
      findFirst: async (options) => {
        filtreUnivers = options.where;
        return null;
      }
    },
    faction: {
      create: async () => {
        creationAppelee = true;
      }
    }
  };

  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = creerRequete({
    nom_faction: "Guilde des mages"
  });

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(creationAppelee, false);

  assert.deepEqual(filtreUnivers, {
    id_univers: 1,
    id_user: 1,
    date_archivage: null
  });
});

test("Refuser un identifiant d'univers invalide", async () => {
  const { creerFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = creerRequete(
    { nom_faction: "Guilde des mages" },
    "abc"
  );

  const res = creerReponse();

  await creerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Lister les factions d'un univers autorisé", async () => {
  const factions = [
    { id_faction: 1, nom_faction: "Guilde des mages" },
    { id_faction: 2, nom_faction: "Ordre des chevaliers" }
  ];

  let optionsRecues;

  const prisma = {
    univers: {
      findFirst: async () => ({ id_univers: 1 })
    },
    faction: {
      findMany: async (options) => {
        optionsRecues = options;
        return factions;
      }
    }
  };

  const { listerFactions } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = creerRequete();
  const res = creerReponse();

  await listerFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { factions });
  assert.deepEqual(optionsRecues.where, { id_univers: 1 });
  assert.deepEqual(optionsRecues.orderBy, { nom_faction: "asc" });
});

test("Refuser de lister les factions d'un univers inaccessible", async () => {
  let listeAppelee = false;

  const prisma = {
    univers: {
      findFirst: async () => null
    },
    faction: {
      findMany: async () => {
        listeAppelee = true;
        return [];
      }
    }
  };

  const { listerFactions } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = creerRequete();
  const res = creerReponse();

  await listerFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(listeAppelee, false);
});

test("Consulter les détails d'une faction autorisée", async () => {
  const faction = {
    id_faction: 1,
    id_univers: 1,
    nom_faction: "Guilde des mages",
    desc_faction: "Une organisation de magiciens.",
    hist_faction: null,
    univers: {
      id_univers: 1,
      nom_univers: "Eldoria"
    }
  };

  let filtreRecu;

  const prisma = {
    faction: {
      findFirst: async (options) => {
        filtreRecu = options.where;
        return faction;
      }
    }
  };

  const { consulterFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "1" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await consulterFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { faction });

  assert.deepEqual(filtreRecu, {
    id_faction: 1,
    univers: {
      is: {
        id_user: 1,
        date_archivage: null
      }
    }
  });
});

test("Refuser la consultation d'une faction inaccessible", async () => {
  const prisma = {
    faction: {
      findFirst: async () => null
    }
  };

  const { consulterFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "99" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await consulterFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.match(res.body.error, /faction introuvable/i);
});

test("Lister les factions avec pagination", async () => {
  const factions = Array.from({ length: 21 }, (_, i) => ({
    id_faction: i + 1,
    nom_faction: `Faction ${i + 1}`
  }));

  let optionsRecues;

  const prisma = {
    faction: {
      count: async () => 45,
      findMany: async (options) => {
        optionsRecues = options;
        return factions;
      }
    }
  };

  const { listerToutesFactions } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: { page: "1" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await listerToutesFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.factions.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);

  assert.equal(optionsRecues.skip, 0);
  assert.equal(optionsRecues.take, 21);
});

test("Calculer correctement la dernière page", async () => {
  const prisma = {
    faction: {
      count: async () => 45,
      findMany: async () => [
        { id_faction: 41 },
        { id_faction: 42 },
        { id_faction: 43 },
        { id_faction: 44 },
        { id_faction: 45 }
      ]
    }
  };

  const { listerToutesFactions } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: { page: "3" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await listerToutesFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.page, 3);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, false);
  assert.equal(res.body.factions.length, 5);
});

test("Filtrer les factions par univers", async () => {
  let filtreCount;
  let filtreListe;

  const prisma = {
    faction: {
      count: async (options) => {
        filtreCount = options.where;
        return 1;
      },
      findMany: async (options) => {
        filtreListe = options.where;
        return [{ id_faction: 5, nom_faction: "Guilde" }];
      }
    }
  };

  const { listerToutesFactions } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    query: { page: "1", univers: "2" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await listerToutesFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);

  const filtreAttendu = {
    id_univers: 2,
    univers: {
      is: {
        id_user: 1,
        date_archivage: null
      }
    }
  };

  assert.deepEqual(filtreCount, filtreAttendu);
  assert.deepEqual(filtreListe, filtreAttendu);
});

test("Refuser un numéro de page invalide", async () => {
  const { listerToutesFactions } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = {
    query: { page: "0" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await listerToutesFactions(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});


test("Modifier une faction avec des données valides", async () => {
  let filtreRecu;
  let modificationsRecues;

  const prisma = {
    faction: {
      updateMany: async (options) => {
        filtreRecu = options.where;
        modificationsRecues = options.data;
        return { count: 1 };
      }
    }
  };

  const { modifierFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "1" },
    body: {
      nom_faction: "  Ordre des chevaliers  ",
      desc_faction: "  Une faction militaire  ",
      hist_faction: null
    },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await modifierFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.message, "Faction modifiée avec succès.");

  assert.deepEqual(modificationsRecues, {
    nom_faction: "Ordre des chevaliers",
    desc_faction: "Une faction militaire",
    hist_faction: null
  });

  assert.deepEqual(filtreRecu, {
    id_faction: 1,
    univers: {
      is: {
        id_user: 1,
        date_archivage: null
      }
    }
  });
});

test("Refuser la modification avec un nom vide", async () => {
  const { modifierFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = {
    params: { idFaction: "1" },
    body: { nom_faction: "   " },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await modifierFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser les champs de modification non autorisés", async () => {
  const { modifierFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = {
    params: { idFaction: "1" },
    body: { id_univers: 99 },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await modifierFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la modification d'une faction inaccessible", async () => {
  const prisma = {
    faction: {
      updateMany: async () => ({ count: 0 })
    }
  };

  const { modifierFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "99" },
    body: { nom_faction: "Nouveau nom" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await modifierFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Faction introuvable.");
});

test("Refuser un identifiant de faction invalide lors de la modification", async () => {
  const { modifierFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = {
    params: { idFaction: "abc" },
    body: { nom_faction: "Nouveau nom" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await modifierFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

test("Supprimer une faction appartenant au propriétaire", async () => {
  let optionsRecues;

  const prisma = {
    faction: {
      deleteMany: async (options) => {
        optionsRecues = options;
        return { count: 1 };
      }
    }
  };

  const { supprimerFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "1" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await supprimerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 200);
  assert.equal(
    res.body.message,
    "Faction supprimée avec succès."
  );

  assert.deepEqual(optionsRecues.where, {
    id_faction: 1,
    univers: {
      is: {
        id_user: 1,
        date_archivage: null
      }
    }
  });
});

test("Refuser la suppression d'une faction inaccessible", async () => {
  const prisma = {
    faction: {
      deleteMany: async () => ({ count: 0 })
    }
  };

  const { supprimerFaction } = createFactionsHandlers({
    getPrisma: async () => prisma
  });

  const req = {
    params: { idFaction: "99" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await supprimerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Faction introuvable.");
});

test("Refuser la suppression avec un identifiant invalide", async () => {
  const { supprimerFaction } = createFactionsHandlers({
    getPrisma: async () => {
      throw new Error("Prisma ne devrait pas être appelé.");
    }
  });

  const req = {
    params: { idFaction: "abc" },
    session: { userId: 1 }
  };

  const res = creerReponse();

  await supprimerFaction(req, res, (error) => {
    throw error;
  });

  assert.equal(res.statusCode, 400);
});

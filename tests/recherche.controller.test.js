import test from "node:test";
import assert from "node:assert/strict";

import {
  createRechercheHandlers
} from "../src/controllers/recherche.controller.js";

// --------------------------------------------------
// Fonctions utilitaires
// --------------------------------------------------

// Simuler une réponse HTTP Express.
function creerReponse() {
  return {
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
}

// Simuler une requête HTTP authentifiée.
function creerRequete(q) {
  return {
    query: { q },

    session: {
      userId: 1
    }
  };
}

// Créer un environnement de test indépendant.
function creerEnvironnement({
  univers = [],
  utilisateurs = [],
  erreur = null
} = {}) {

  const appels = {
    getPrisma: 0,
    univers: [],
    utilisateurs: [],
    erreurs: []
  };

  // Simulation de Prisma.
  const prisma = {
    univers: {
      async findMany(parametres) {
        appels.univers.push(parametres);

        if (erreur) {
          throw erreur;
        }

        return univers;
      }
    },

    utilisateur: {
      async findMany(parametres) {
        appels.utilisateurs.push(parametres);

        return utilisateurs;
      }
    }
  };

  const { rechercher } = createRechercheHandlers({
    getPrisma: async () => {
      appels.getPrisma++;

      return prisma;
    }
  });

  const res = creerReponse();

  function next(error) {
    appels.erreurs.push(error);
  }

  return {
    rechercher,
    res,
    next,
    appels
  };
}

// --------------------------------------------------
// Validation de la recherche
// --------------------------------------------------

test("Refuser une recherche absente", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete(undefined);

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 400);

  assert.equal(
    res.body.error,
    "La recherche doit contenir entre 1 et 150 caractères."
  );

  assert.equal(appels.getPrisma, 0);
});

test("Refuser une recherche qui n'est pas une chaîne", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete(["Xandor", "Avalon"]);

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 400);
  assert.equal(appels.getPrisma, 0);
});

test("Refuser une recherche vide", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 400);
  assert.equal(appels.getPrisma, 0);
});

test("Refuser une recherche composée uniquement d'espaces", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("     ");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 400);
  assert.equal(appels.getPrisma, 0);
});

test("Refuser une recherche de plus de 150 caractères", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("a".repeat(151));

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 400);
  assert.equal(appels.getPrisma, 0);
});

// --------------------------------------------------
// Recherche des univers
// --------------------------------------------------

test("Supprimer les espaces superflus de la recherche", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("   Xandor   ");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  const filtreUnivers = appels.univers[0].where;

  assert.equal(
    filtreUnivers.AND[1].OR[0].nom_univers.contains,
    "Xandor"
  );

  assert.equal(
    filtreUnivers.AND[1].OR[1].desc_univers.contains,
    "Xandor"
  );

  assert.equal(
    appels.utilisateurs[0].where.nom_user.contains,
    "Xandor"
  );
});

test("Rechercher les univers par nom ou description sans distinction de casse", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  const filtreUnivers = appels.univers[0].where;

  assert.deepEqual(
    filtreUnivers.AND[1],
    {
      OR: [
        {
          nom_univers: {
            contains: "Xandor",
            mode: "insensitive"
          }
        },
        {
          desc_univers: {
            contains: "Xandor",
            mode: "insensitive"
          }
        }
      ]
    }
  );
});

// --------------------------------------------------
// Permissions et visibilité
// --------------------------------------------------

test("Rechercher les univers publics ou appartenant à l'utilisateur connecté", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  const filtreUnivers = appels.univers[0].where;

  assert.deepEqual(
    filtreUnivers.AND[0],
    {
      OR: [
        { est_public: true },
        { id_user: req.session.userId }
      ]
    }
  );

  // Les conditions de visibilité et de correspondance
  // doivent être satisfaites simultanément.
  assert.equal(filtreUnivers.AND.length, 2);

  assert.deepEqual(filtreUnivers, {
    date_archivage: null,

    AND: [
      {
        OR: [
          { est_public: true },
          { id_user: req.session.userId }
        ]
      },
      {
        OR: [
          {
            nom_univers: {
              contains: "Xandor",
              mode: "insensitive"
            }
          },
          {
            desc_univers: {
              contains: "Xandor",
              mode: "insensitive"
            }
          }
        ]
      }
    ]
  });
});

test("Exclure les univers archivés du filtre de recherche", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  assert.equal(
    appels.univers[0].where.date_archivage,
    null
  );
});

// --------------------------------------------------
// Recherche des utilisateurs
// --------------------------------------------------

test("Rechercher les utilisateurs par leur nom sans distinction de casse", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  assert.deepEqual(
    appels.utilisateurs[0].where,
    {
      nom_user: {
        contains: "Xandor",
        mode: "insensitive"
      }
    }
  );
});

// --------------------------------------------------
// Confidentialité
// --------------------------------------------------

test("Sélectionner uniquement les informations autorisées", async () => {
  const {
    rechercher, res, next, appels
  } = creerEnvironnement();

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  // Informations autorisées pour les utilisateurs.
  assert.deepEqual(
    appels.utilisateurs[0].select,
    {
      id_user: true,
      nom_user: true
    }
  );

  // Informations autorisées pour les univers
  // et leurs propriétaires.
  assert.deepEqual(
    appels.univers[0].select,
    {
      id_univers: true,
      nom_univers: true,
      desc_univers: true,
      est_public: true,

      utilisateur: {
        select: {
          id_user: true,
          nom_user: true
        }
      }
    }
  );
});

// --------------------------------------------------
// Résultats de recherche
// --------------------------------------------------

test("Retourner les univers et les utilisateurs trouvés", async () => {

  const univers = [
    {
      id_univers: 1,
      nom_univers: "Xandor",
      desc_univers: "Un monde fantastique",
      est_public: true,

      utilisateur: {
        id_user: 2,
        nom_user: "Auteur"
      }
    },
    {
      id_univers: 2,
      nom_univers: "Les légendes de Xandor",
      desc_univers: "Un monde médiéval",
      est_public: true,

      utilisateur: {
        id_user: 3,
        nom_user: "Explorateur"
      }
    },
    {
      id_univers: 3,
      nom_univers: "Astralis",
      desc_univers: "Un royaume voisin de Xandor",
      est_public: false,

      utilisateur: {
        id_user: 1,
        nom_user: "Createur"
      }
    }
  ];

  const utilisateurs = [
    {
      id_user: 4,
      nom_user: "XandorCreateur"
    }
  ];

  const {
    rechercher, res, next, appels
  } = creerEnvironnement({
    univers,
    utilisateurs
  });

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    univers,
    utilisateurs
  });

  assert.equal(appels.univers.length, 1);
  assert.equal(appels.utilisateurs.length, 1);
  assert.equal(appels.erreurs.length, 0);
});

test("Retourner des tableaux vides lorsqu'aucun résultat n'est trouvé", async () => {
  const {
    rechercher, res, next
  } = creerEnvironnement();

  const req = creerRequete("Inexistant");

  await rechercher(req, res, next);

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    univers: [],
    utilisateurs: []
  });
});

// --------------------------------------------------
// Gestion des erreurs
// --------------------------------------------------

test("Transmettre les erreurs inattendues à next", async () => {
  const erreur = new Error(
    "Erreur de connexion à la base de données"
  );

  const {
    rechercher, res, next, appels
  } = creerEnvironnement({ erreur });

  const req = creerRequete("Xandor");

  await rechercher(req, res, next);

  assert.equal(appels.erreurs.length, 1);
  assert.equal(appels.erreurs[0], erreur);

  assert.equal(res.statusCode, null);
  assert.equal(appels.utilisateurs.length, 0);
});
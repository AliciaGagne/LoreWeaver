import test from "node:test";
import assert from "node:assert/strict";

import { createFactionsHandlers } from "../src/controllers/factions.controller.js";

// Simuler une requête et une réponse Express.
async function appeler(
  handler,
  prisma,
  { params = {}, body = {}, query = {}, userId = 1 } = {}
) {
  const handlers = createFactionsHandlers({
    getPrisma: async () => {
      if (!prisma) {
        throw new Error("Prisma ne devrait pas être appelé.");
      }

      return prisma;
    }
  });

  const req = {
    params,
    body,
    query,
    session: { userId }
  };

  const res = {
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

  await handlers[handler](req, res, (error) => {
    throw error;
  });

  return res;
}

// Filtres attendus pour un utilisateur dont l'identifiant est 1.
const filtreProprietaire = {
  id_user: 1,
  date_archivage: null
};

const filtreConsultation = {
  date_archivage: null,
  OR: [
    { id_user: 1 },
    { est_public: true }
  ]
};

const factionExemple = {
  id_faction: 1,
  id_univers: 1,
  nom_faction: "Guilde des mages",
  desc_faction: "Une organisation de magiciens.",
  hist_faction: null
};

// =====================================
// CRÉATION
// =====================================

test("Créer une faction avec des données valides", async () => {
  let donneesRecues;

  const prisma = {
    univers: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_univers: 1,
          ...filtreProprietaire
        });

        return { id_univers: 1 };
      }
    },

    faction: {
      create: async ({ data }) => {
        donneesRecues = data;
        return factionExemple;
      }
    }
  };

  const res = await appeler("creerFaction", prisma, {
    params: { id: "1" },
    body: {
      nom_faction: "  Guilde des mages  ",
      desc_faction: "Une organisation de magiciens."
    }
  });

  assert.equal(res.statusCode, 201);

  assert.deepEqual(res.body, {
    faction: factionExemple
  });

  assert.deepEqual(donneesRecues, {
    id_univers: 1,
    nom_faction: "Guilde des mages",
    desc_faction: "Une organisation de magiciens.",
    hist_faction: null
  });
});

test("Refuser une faction avec un nom vide", async () => {
  const res = await appeler("creerFaction", null, {
    params: { id: "1" },
    body: { nom_faction: "   " }
  });

  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /nom de la faction/i);
});

test("Refuser une faction avec un nom trop long", async () => {
  const res = await appeler("creerFaction", null, {
    params: { id: "1" },
    body: { nom_faction: "A".repeat(151) }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser une description invalide", async () => {
  const res = await appeler("creerFaction", null, {
    params: { id: "1" },
    body: {
      nom_faction: "Guilde des mages",
      desc_faction: 123
    }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la création dans un univers inaccessible", async () => {
  let creationAppelee = false;

  const prisma = {
    univers: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_univers: 1,
          ...filtreProprietaire
        });

        return null;
      }
    },

    faction: {
      create: async () => {
        creationAppelee = true;
      }
    }
  };

  const res = await appeler("creerFaction", prisma, {
    params: { id: "1" },
    body: { nom_faction: "Guilde des mages" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(creationAppelee, false);
});

test("Refuser un identifiant d'univers invalide", async () => {
  const res = await appeler("creerFaction", null, {
    params: { id: "abc" },
    body: { nom_faction: "Guilde des mages" }
  });

  assert.equal(res.statusCode, 400);
});

// =====================================
// CONSULTATION DES UNIVERS
// =====================================

const factions = [
  factionExemple,

  {
    id_faction: 2,
    id_univers: 1,
    nom_faction: "Ordre des chevaliers",
    desc_faction: null,
    hist_faction: null
  }
];

// Cas de consultation d'un univers par un utilisateur connecté.
const casConsultation = [
  {
    nom: "son propre univers privé",
    idUser: 1,
    estPublic: false,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "son propre univers public",
    idUser: 1,
    estPublic: true,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "un univers public appartenant à autrui",
    idUser: 2,
    estPublic: true,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "un univers privé appartenant à autrui",
    idUser: 2,
    estPublic: false,
    dateArchivage: null,
    autorise: false
  },

  {
    nom: "un univers public archivé",
    idUser: 2,
    estPublic: true,
    dateArchivage: new Date("2026-01-01"),
    autorise: false
  },

  {
    nom: "son propre univers archivé",
    idUser: 1,
    estPublic: false,
    dateArchivage: new Date("2026-01-01"),
    autorise: false
  }
];

// Simuler l'application du filtre Prisma à l'univers.
function universCorrespond(cas, filtre) {
  return (
    cas.dateArchivage === filtre.date_archivage &&
    filtre.OR.some((condition) => {
      if ("id_user" in condition) {
        return cas.idUser === condition.id_user;
      }

      return cas.estPublic === condition.est_public;
    })
  );
}

// Tester la liste et les détails pour chaque cas de consultation.
for (const cas of casConsultation) {

  test(`Lister les factions : ${cas.nom}`, async () => {
    const prisma = {
      univers: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_univers: 1,
            ...filtreConsultation
          });

          assert.equal(select.id_user, true);

          assert.deepEqual(select.faction.orderBy, {
            nom_faction: "asc"
          });

          return universCorrespond(cas, where)
            ? {
                id_user: cas.idUser,
                faction: factions
              }
            : null;
        }
      }
    };

    const res = await appeler("listerFactions", prisma, {
      params: { id: "1" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        factions,
        est_proprietaire: cas.idUser === 1
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Univers introuvable.");
    }
  });

  test(`Consulter une faction : ${cas.nom}`, async () => {
    const prisma = {
      faction: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_faction: 1,
            univers: {
              is: filtreConsultation
            }
          });

          assert.equal(select.univers.select.id_user, true);

          return universCorrespond(cas, where.univers.is)
            ? {
                ...factionExemple,

                univers: {
                  id_univers: 1,
                  nom_univers: "Eldoria",
                  id_user: cas.idUser
                }
              }
            : null;
        }
      }
    };

    const res = await appeler("consulterFaction", prisma, {
      params: { idFaction: "1" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        faction: {
          ...factionExemple,

          univers: {
            id_univers: 1,
            nom_univers: "Eldoria"
          },

          est_proprietaire: cas.idUser === 1
        }
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Faction introuvable.");
    }
  });
}

test("Retourner une liste vide si l'univers ne contient aucune faction", async () => {
  const prisma = {
    univers: {
      findFirst: async () => ({
        id_user: 2,
        faction: []
      })
    }
  };

  const res = await appeler("listerFactions", prisma, {
    params: { id: "1" }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    factions: [],
    est_proprietaire: false
  });
});

// =====================================
// LISTE GÉNÉRALE ET PAGINATION
// =====================================

test("Lister les factions avec pagination", async () => {
  const liste = Array.from({ length: 21 }, (_, i) => ({
    id_faction: i + 1,
    nom_faction: `Faction ${i + 1}`
  }));

  let optionsRecues;

  const prisma = {
    faction: {
      count: async () => 45,

      findMany: async (options) => {
        optionsRecues = options;
        return liste;
      }
    }
  };

  const res = await appeler("listerToutesFactions", prisma, {
    query: { page: "1" }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.factions.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);
  assert.equal(optionsRecues.skip, 0);
  assert.equal(optionsRecues.take, 21);

  assert.deepEqual(optionsRecues.where, {
    univers: {
      is: filtreProprietaire
    }
  });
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

  const res = await appeler("listerToutesFactions", prisma, {
    query: { page: "3" }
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
      count: async ({ where }) => {
        filtreCount = where;
        return 1;
      },

      findMany: async ({ where }) => {
        filtreListe = where;

        return [
          {
            id_faction: 5,
            nom_faction: "Guilde"
          }
        ];
      }
    }
  };

  const res = await appeler("listerToutesFactions", prisma, {
    query: {
      page: "1",
      univers: "2"
    }
  });

  assert.equal(res.statusCode, 200);

  const filtreAttendu = {
    id_univers: 2,
    univers: {
      is: filtreProprietaire
    }
  };

  assert.deepEqual(filtreCount, filtreAttendu);
  assert.deepEqual(filtreListe, filtreAttendu);
});

test("Refuser un numéro de page invalide", async () => {
  const res = await appeler("listerToutesFactions", null, {
    query: { page: "0" }
  });

  assert.equal(res.statusCode, 400);
});

// =====================================
// MODIFICATION
// =====================================

test("Modifier une faction avec des données valides", async () => {
  let filtreRecu;
  let modificationsRecues;

  const prisma = {
    faction: {
      updateMany: async ({ where, data }) => {
        filtreRecu = where;
        modificationsRecues = data;

        return { count: 1 };
      }
    }
  };

  const res = await appeler("modifierFaction", prisma, {
    params: { idFaction: "1" },

    body: {
      nom_faction: "  Ordre des chevaliers  ",
      desc_faction: "  Une faction militaire  ",
      hist_faction: null
    }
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
      is: filtreProprietaire
    }
  });
});

test("Refuser la modification avec un nom vide", async () => {
  const res = await appeler("modifierFaction", null, {
    params: { idFaction: "1" },
    body: { nom_faction: "   " }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser les champs de modification non autorisés", async () => {
  const res = await appeler("modifierFaction", null, {
    params: { idFaction: "1" },
    body: { id_univers: 99 }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la modification d'une faction inaccessible", async () => {
  const prisma = {
    faction: {
      updateMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_faction: 99,
          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("modifierFaction", prisma, {
    params: { idFaction: "99" },
    body: { nom_faction: "Nouveau nom" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Faction introuvable.");
});

test("Refuser un identifiant de faction invalide lors de la modification", async () => {
  const res = await appeler("modifierFaction", null, {
    params: { idFaction: "abc" },
    body: { nom_faction: "Nouveau nom" }
  });

  assert.equal(res.statusCode, 400);
});

// =====================================
// SUPPRESSION
// =====================================

test("Supprimer une faction appartenant au propriétaire", async () => {
  let filtreRecu;

  const prisma = {
    faction: {
      deleteMany: async ({ where }) => {
        filtreRecu = where;

        return { count: 1 };
      }
    }
  };

  const res = await appeler("supprimerFaction", prisma, {
    params: { idFaction: "1" }
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.message,
    "Faction supprimée avec succès."
  );

  assert.deepEqual(filtreRecu, {
    id_faction: 1,
    univers: {
      is: filtreProprietaire
    }
  });
});

test("Refuser la suppression d'une faction inaccessible", async () => {
  const prisma = {
    faction: {
      deleteMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_faction: 99,
          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("supprimerFaction", prisma, {
    params: { idFaction: "99" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Faction introuvable.");
});

test("Refuser la suppression avec un identifiant invalide", async () => {
  const res = await appeler("supprimerFaction", null, {
    params: { idFaction: "abc" }
  });

  assert.equal(res.statusCode, 400);
});
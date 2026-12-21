import test from "node:test";
import assert from "node:assert/strict";

import {
  createPersonnagesHandlers
} from "../src/controllers/personnages.controller.js";

// ==========================================
// OUTILS COMMUNS
// ==========================================

// Simuler une requête et une réponse Express.
async function appeler(
  handler,
  prisma,
  { params = {}, body = {}, query = {}, userId = 5 } = {}
) {
  const handlers = createPersonnagesHandlers({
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

// Filtres attendus pour l'utilisateur connecté.
const filtreProprietaire = {
  id_user: 5,
  date_archivage: null
};

const filtreConsultation = {
  date_archivage: null,

  OR: [
    { id_user: 5 },
    { est_public: true }
  ]
};

// Données simulées.
const personnageExemple = {
  id_pers: 7,
  id_univers: 3,
  nom_pers: "Aeloria",
  desc_pers: "Une magicienne.",
  hist_pers: null
};

const personnages = [personnageExemple];

// ==========================================
// READ : CONSULTATION DES PERSONNAGES
// ==========================================

const casConsultation = [
  {
    nom: "son propre univers privé",
    idUser: 5,
    estPublic: false,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "son propre univers public",
    idUser: 5,
    estPublic: true,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "un univers public appartenant à autrui",
    idUser: 8,
    estPublic: true,
    dateArchivage: null,
    autorise: true
  },

  {
    nom: "un univers privé appartenant à autrui",
    idUser: 8,
    estPublic: false,
    dateArchivage: null,
    autorise: false
  },

  {
    nom: "un univers public archivé",
    idUser: 8,
    estPublic: true,
    dateArchivage: new Date("2026-01-01"),
    autorise: false
  },

  {
    nom: "son propre univers archivé",
    idUser: 5,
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

// Tester la liste des personnages et la consultation individuelle
// pour chaque scénario.
for (const cas of casConsultation) {

  test(`Lister les personnages : ${cas.nom}`, async () => {
    const prisma = {
      univers: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_univers: 3,
            ...filtreConsultation
          });

          assert.equal(select.id_user, true);

          assert.deepEqual(select.personnage.orderBy, {
            nom_pers: "asc"
          });

          return universCorrespond(cas, where)
            ? {
                id_user: cas.idUser,
                personnage: personnages
              }
            : null;
        }
      }
    };

    const res = await appeler("listerPersonnages", prisma, {
      params: { id: "3" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        personnages,
        est_proprietaire: cas.idUser === 5
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Univers introuvable.");
    }
  });

  test(`Consulter un personnage : ${cas.nom}`, async () => {
    const prisma = {
      personnage: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_pers: 7,

            univers: {
              is: filtreConsultation
            }
          });

          assert.equal(
            select.univers.select.id_user,
            true
          );

          return universCorrespond(cas, where.univers.is)
            ? {
                ...personnageExemple,

                univers: {
                  id_univers: 3,
                  nom_univers: "Eldoria",
                  id_user: cas.idUser
                }
              }
            : null;
        }
      }
    };

    const res = await appeler("consulterPersonnage", prisma, {
      params: { idPersonnage: "7" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        personnage: {
          ...personnageExemple,

          univers: {
            id_univers: 3,
            nom_univers: "Eldoria"
          },

          est_proprietaire: cas.idUser === 5
        }
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(
        res.body.error,
        "Personnage introuvable."
      );
    }
  });
}

test("Retourner une liste vide si l'univers ne contient aucun personnage", async () => {
  const prisma = {
    univers: {
      findFirst: async () => ({
        id_user: 8,
        personnage: []
      })
    }
  };

  const res = await appeler("listerPersonnages", prisma, {
    params: { id: "3" }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    personnages: [],
    est_proprietaire: false
  });
});

test("Refuser un personnage inexistant", async () => {
  const prisma = {
    personnage: {
      findFirst: async () => null
    }
  };

  const res = await appeler("consulterPersonnage", prisma, {
    params: { idPersonnage: "999" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});

// ==========================================
// READ : LISTE GÉNÉRALE ET PAGINATION
// ==========================================

test("Lister les personnages avec pagination", async () => {
  let optionsPrisma;

  const prisma = {
    personnage: {
      count: async () => 45,

      findMany: async (options) => {
        optionsPrisma = options;

        return Array.from({ length: 21 }, (_, index) => ({
          id_pers: index + 1,
          nom_pers: `Personnage ${index + 1}`
        }));
      }
    }
  };

  const res = await appeler("listerTousPersonnages", prisma, {
    query: { page: "1" }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.personnages.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);

  assert.deepEqual(optionsPrisma.where, {
    univers: {
      is: filtreProprietaire
    }
  });
});

test("Refuser un numéro de page invalide", async () => {
  const res = await appeler("listerTousPersonnages", null, {
    query: { page: "-1" }
  });

  assert.equal(res.statusCode, 400);
});

test("Filtrer les personnages par univers", async () => {
  let filtreCount;
  let filtreListe;

  const prisma = {
    personnage: {
      count: async ({ where }) => {
        filtreCount = where;
        return 1;
      },

      findMany: async ({ where }) => {
        filtreListe = where;
        return [];
      }
    }
  };

  const res = await appeler("listerTousPersonnages", prisma, {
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

// ==========================================
// CREATE : CRÉATION
// ==========================================

test("Créer un personnage dans un univers autorisé", async () => {
  let donneesCreees;

  const prisma = {
    univers: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_univers: 3,
          ...filtreProprietaire
        });

        return { id_univers: 3 };
      }
    },

    personnage: {
      create: async ({ data }) => {
        donneesCreees = data;

        return {
          id_pers: 1,
          ...data
        };
      }
    }
  };

  const res = await appeler("creerPersonnage", prisma, {
    params: { id: "3" },

    body: {
      nom_pers: " Aeloria ",
      desc_pers: "Une magicienne.",
      hist_pers: "Originaire d'Eldoria."
    }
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
  const res = await appeler("creerPersonnage", null, {
    params: { id: "3" },
    body: { nom_pers: "   " }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la création dans un univers non autorisé", async () => {
  const prisma = {
    univers: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_univers: 3,
          id_user: 8,
          date_archivage: null
        });

        return null;
      }
    },

    personnage: {
      create: async () => {
        assert.fail("Aucun personnage ne devrait être créé.");
      }
    }
  };

  const res = await appeler("creerPersonnage", prisma, {
    params: { id: "3" },
    userId: 8,

    body: {
      nom_pers: "Aeloria"
    }
  });

  assert.equal(res.statusCode, 404);
});

// ==========================================
// UPDATE : MODIFICATION
// ==========================================

test("Modifier un personnage appartenant au propriétaire", async () => {
  let optionsPrisma;

  const prisma = {
    personnage: {
      updateMany: async (options) => {
        optionsPrisma = options;
        return { count: 1 };
      }
    }
  };

  const res = await appeler("modifierPersonnage", prisma, {
    params: { idPersonnage: "7" },

    body: {
      nom_pers: "Aeloria la Grande",
      desc_pers: "Une puissante magicienne."
    }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    id_pers: 7,

    univers: {
      is: filtreProprietaire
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
      updateMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_pers: 999,

          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("modifierPersonnage", prisma, {
    params: { idPersonnage: "999" },

    body: {
      nom_pers: "Nouveau nom"
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});

test("Refuser la modification d'un champ interdit", async () => {
  const res = await appeler("modifierPersonnage", null, {
    params: { idPersonnage: "7" },

    body: {
      id_univers: 99
    }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la modification des associations d'un personnage public appartenant à autrui", async () => {
  // La vérification du propriétaire doit être effectuée
  // même lorsque seuls les liens sont modifiés.
  const tx = {
    personnage: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_pers: 7,

          univers: {
            is: filtreProprietaire
          }
        });

        return null;
      }
    },

    pers_faction: {
      deleteMany: async () => {
        assert.fail(
          "Les factions ne doivent pas être retirées."
        );
      }
    },

    pers_evenement: {
      deleteMany: async () => {
        assert.fail(
          "Les événements ne doivent pas être retirés."
        );
      }
    }
  };

  const prisma = {
    $transaction: async (action) => action(tx)
  };

  const res = await appeler("modifierPersonnage", prisma, {
    params: { idPersonnage: "7" },

    body: {
      factions: [],
      evenements: []
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});

// ==========================================
// DELETE : SUPPRESSION
// ==========================================

test("Supprimer un personnage appartenant au propriétaire", async () => {
  let filtrePrisma;

  const prisma = {
    personnage: {
      deleteMany: async ({ where }) => {
        filtrePrisma = where;
        return { count: 1 };
      }
    }
  };

  const res = await appeler("supprimerPersonnage", prisma, {
    params: { idPersonnage: "7" }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(filtrePrisma, {
    id_pers: 7,

    univers: {
      is: filtreProprietaire
    }
  });
});

test("Refuser la suppression d'un personnage inaccessible", async () => {
  const prisma = {
    personnage: {
      deleteMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_pers: 999,

          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("supprimerPersonnage", prisma, {
    params: { idPersonnage: "999" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Personnage introuvable.");
});
import test from "node:test";
import assert from "node:assert/strict";

import {
  createLieuxHandlers
} from "../src/controllers/lieux.controller.js";

// ==========================================
// OUTILS COMMUNS
// ==========================================

// Simuler une requête et une réponse Express.
async function appeler(
  handler,
  prisma,
  { params = {}, body = {}, query = {}, userId = 5 } = {}
) {
  const handlers = createLieuxHandlers({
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
const lieuExemple = {
  id_lieu: 7,
  id_univers: 3,
  nom_lieu: "Forêt des Murmures",
  desc_lieu: "Une forêt ancienne.",
  hist_lieu: null
};

const lieux = [lieuExemple];

// ==========================================
// READ : CONSULTATION DES LIEUX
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

// Tester la liste des lieux et la consultation individuelle
// pour chaque scénario.
for (const cas of casConsultation) {

  test(`Lister les lieux : ${cas.nom}`, async () => {
    const prisma = {
      univers: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_univers: 3,
            ...filtreConsultation
          });

          assert.equal(select.id_user, true);

          assert.deepEqual(select.lieu.orderBy, {
            nom_lieu: "asc"
          });

          return universCorrespond(cas, where)
            ? {
                id_user: cas.idUser,
                lieu: lieux
              }
            : null;
        }
      }
    };

    const res = await appeler("listerLieux", prisma, {
      params: { id: "3" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        lieux,
        est_proprietaire: cas.idUser === 5
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Univers introuvable.");
    }
  });

  test(`Consulter un lieu : ${cas.nom}`, async () => {
    const prisma = {
      lieu: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_lieu: 7,

            univers: {
              is: filtreConsultation
            }
          });

          assert.equal(select.univers.select.id_user, true);

          return universCorrespond(cas, where.univers.is)
            ? {
                ...lieuExemple,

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

    const res = await appeler("consulterLieu", prisma, {
      params: { idLieu: "7" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        lieu: {
          ...lieuExemple,

          univers: {
            id_univers: 3,
            nom_univers: "Eldoria"
          },

          est_proprietaire: cas.idUser === 5
        }
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Lieu introuvable.");
    }
  });
}

test("Retourner une liste vide si l'univers ne contient aucun lieu", async () => {
  const prisma = {
    univers: {
      findFirst: async () => ({
        id_user: 8,
        lieu: []
      })
    }
  };

  const res = await appeler("listerLieux", prisma, {
    params: { id: "3" }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    lieux: [],
    est_proprietaire: false
  });
});

test("Refuser un lieu inexistant", async () => {
  const prisma = {
    lieu: {
      findFirst: async () => null
    }
  };

  const res = await appeler("consulterLieu", prisma, {
    params: { idLieu: "999" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});

test("Vérifier l'univers lors de la consultation par la route imbriquée", async () => {
  const prisma = {
    lieu: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 7,
          id_univers: 99,

          univers: {
            is: filtreConsultation
          }
        });

        return null;
      }
    }
  };

  const res = await appeler("consulterLieu", prisma, {
    params: {
      id: "99",
      idLieu: "7"
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});

// ==========================================
// READ : LISTE GÉNÉRALE ET PAGINATION
// ==========================================

test("Lister uniquement les lieux des univers actifs du propriétaire", async () => {
  let optionsPrisma;

  const prisma = {
    lieu: {
      count: async () => 1,

      findMany: async (options) => {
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

  const res = await appeler("listerTousLieux", prisma, {
    query: {}
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    univers: {
      is: filtreProprietaire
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
      count: async () => 45,

      findMany: async (options) => {
        optionsPrisma = options;
        return lieuxSimules;
      }
    }
  };

  const res = await appeler("listerTousLieux", prisma, {
    query: { page: "1" }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.lieux.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 3);
  assert.equal(res.body.pageSuivante, true);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);
});

test("Refuser un numéro de page invalide", async () => {
  const res = await appeler("listerTousLieux", null, {
    query: { page: "-1" }
  });

  assert.equal(res.statusCode, 400);
});

test("Filtrer les lieux par univers en conservant la vérification du propriétaire", async () => {
  let filtreCount;
  let filtreListe;

  const prisma = {
    lieu: {
      count: async ({ where }) => {
        filtreCount = where;
        return 0;
      },

      findMany: async ({ where }) => {
        filtreListe = where;
        return [];
      }
    }
  };

  const res = await appeler("listerTousLieux", prisma, {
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

  assert.equal(res.body.lieux.length, 0);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.totalPages, 1);
});

test("Refuser un filtre d'univers invalide", async () => {
  const res = await appeler("listerTousLieux", null, {
    query: { univers: "abc" }
  });

  assert.equal(res.statusCode, 400);

  assert.equal(
    res.body.error,
    "Identifiant d'univers invalide."
  );
});

// ==========================================
// CREATE : PERMISSIONS
// ==========================================

test("Refuser la création d'un lieu dans un univers public appartenant à autrui", async () => {
  let creationAppelee = false;

  const prisma = {
    univers: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_univers: 3,
          ...filtreProprietaire
        });

        return null;
      }
    },

    lieu: {
      create: async () => {
        creationAppelee = true;
      }
    }
  };

  const res = await appeler("creerLieu", prisma, {
    params: { id: "3" },

    body: {
      nom_lieu: "Nouveau lieu"
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Univers introuvable.");
  assert.equal(creationAppelee, false);
});

// ==========================================
// UPDATE : MODIFICATION DES LIEUX
// ==========================================

test("Modifier un lieu appartenant au propriétaire", async () => {
  let optionsPrisma;

  const prisma = {
    lieu: {
      updateMany: async (options) => {
        optionsPrisma = options;
        return { count: 1 };
      }
    }
  };

  const res = await appeler("modifierLieu", prisma, {
    params: { idLieu: "7" },

    body: {
      nom_lieu: "Forêt enchantée",
      desc_lieu: "Une forêt magique."
    }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(optionsPrisma.where, {
    id_lieu: 7,

    univers: {
      is: filtreProprietaire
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
      updateMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 999,

          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("modifierLieu", prisma, {
    params: { idLieu: "999" },

    body: {
      nom_lieu: "Nouveau nom"
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});

test("Refuser la modification avec un nom vide", async () => {
  const res = await appeler("modifierLieu", null, {
    params: { idLieu: "7" },

    body: {
      nom_lieu: "   "
    }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la modification d'un champ interdit", async () => {
  const res = await appeler("modifierLieu", null, {
    params: { idLieu: "7" },

    body: {
      id_univers: 99
    }
  });

  assert.equal(res.statusCode, 400);

  assert.equal(
    res.body.error,
    "Champs de modification invalides."
  );
});

// ==========================================
// DELETE : PERMISSIONS
// ==========================================

test("Refuser la suppression d'un lieu appartenant à autrui", async () => {
  const prisma = {
    lieu: {
      deleteMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 7,

          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("supprimerLieu", prisma, {
    params: { idLieu: "7" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Lieu introuvable.");
});
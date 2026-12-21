import test from "node:test";
import assert from "node:assert/strict";

import {
  createEvenementsHandlers
} from "../src/controllers/evenements.controller.js";

// ==========================================
// OUTILS COMMUNS
// ==========================================

// Simuler une requête et une réponse Express.
async function appeler(
  handler,
  prisma,
  { params = {}, body = {}, query = {}, userId = 5 } = {}
) {
  const handlers = createEvenementsHandlers({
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
const evenementExemple = {
  id_even: 7,
  id_univers: 3,
  id_lieu: 7,
  nom_even: "La bataille d’Astral",
  desc_even: "Une bataille décisive.",
  hist_even: null,
  date_fictive: null,
  ordre_chrono: 2
};

const evenements = [evenementExemple];

const lieuExemple = {
  id_lieu: 7,
  id_univers: 3,
  nom_lieu: "Château d'Astral"
};

// ==========================================
// READ : CONSULTATION DES ÉVÉNEMENTS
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

// Tester la liste des événements et la consultation individuelle
// pour chaque scénario.
for (const cas of casConsultation) {

  test(`Lister les événements : ${cas.nom}`, async () => {
    const prisma = {
      univers: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_univers: 3,
            ...filtreConsultation
          });

          assert.equal(select.id_user, true);

          assert.deepEqual(select.evenement.orderBy, [
            { id_univers: "asc" },
            { ordre_chrono: "asc" },
            { id_even: "asc" }
          ]);

          return universCorrespond(cas, where)
            ? {
                id_user: cas.idUser,
                evenement: evenements
              }
            : null;
        }
      }
    };

    const res = await appeler("listerEvenements", prisma, {
      params: { id: "3" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        evenements,
        est_proprietaire: cas.idUser === 5
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Univers introuvable.");
    }
  });

  test(`Consulter un événement : ${cas.nom}`, async () => {
    const prisma = {
      evenement: {
        findFirst: async ({ where, select }) => {
          assert.deepEqual(where, {
            id_even: 7,

            univers: {
              is: filtreConsultation
            }
          });

          assert.equal(
            select.univers.select.id_user,
            true
          );

          assert.equal(
            select.lieu.select.id_univers,
            true
          );

          return universCorrespond(cas, where.univers.is)
            ? {
                ...evenementExemple,
                lieu: lieuExemple,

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

    const res = await appeler("consulterEvenement", prisma, {
      params: { idEven: "7" }
    });

    if (cas.autorise) {
      assert.equal(res.statusCode, 200);

      assert.deepEqual(res.body, {
        evenement: {
          ...evenementExemple,

          lieu: {
            id_lieu: 7,
            nom_lieu: "Château d'Astral"
          },

          univers: {
            id_univers: 3,
            nom_univers: "Eldoria"
          },

          est_proprietaire: cas.idUser === 5
        }
      });

    } else {
      assert.equal(res.statusCode, 404);
      assert.equal(res.body.error, "Événement introuvable.");
    }
  });
}

test("Retourner une liste vide si l'univers ne contient aucun événement", async () => {
  const prisma = {
    univers: {
      findFirst: async () => ({
        id_user: 8,
        evenement: []
      })
    }
  };

  const res = await appeler("listerEvenements", prisma, {
    params: { id: "3" }
  });

  assert.equal(res.statusCode, 200);

  assert.deepEqual(res.body, {
    evenements: [],
    est_proprietaire: false
  });
});

test("Refuser un événement inexistant", async () => {
  const prisma = {
    evenement: {
      findFirst: async () => null
    }
  };

  const res = await appeler("consulterEvenement", prisma, {
    params: { idEven: "999" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Événement introuvable.");
});

// Un lieu absent ou appartenant à un autre univers
// doit être masqué.
for (const cas of [
  {
    nom: "sans lieu",
    lieu: null
  },

  {
    nom: "avec un lieu d'un autre univers",
    lieu: {
      ...lieuExemple,
      id_univers: 99
    }
  }
]) {

  test(`Consulter un événement ${cas.nom}`, async () => {
    const prisma = {
      evenement: {
        findFirst: async () => ({
          ...evenementExemple,
          id_lieu: cas.lieu?.id_lieu ?? null,
          lieu: cas.lieu,

          univers: {
            id_univers: 3,
            nom_univers: "Eldoria",
            id_user: 8
          }
        })
      }
    };

    const res = await appeler("consulterEvenement", prisma, {
      params: { idEven: "7" }
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.evenement.lieu, null);
    assert.equal(res.body.evenement.id_lieu, null);
    assert.equal(res.body.evenement.est_proprietaire, false);
  });
}

// ==========================================
// READ : LISTE GÉNÉRALE ET PAGINATION
// ==========================================

test("Lister les événements avec pagination et filtre par univers", async () => {
  let optionsPrisma;

  const liste = Array.from(
    { length: 21 },
    (_, index) => ({
      id_even: index + 1,
      nom_even: `Événement ${index + 1}`
    })
  );

  const filtreAttendu = {
    id_univers: 3,

    univers: {
      is: filtreProprietaire
    }
  };

  const prisma = {
    evenement: {
      count: async ({ where }) => {
        assert.deepEqual(where, filtreAttendu);
        return 45;
      },

      findMany: async (options) => {
        optionsPrisma = options;
        return liste;
      }
    }
  };

  const res = await appeler("listerTousEvenements", prisma, {
    query: {
      page: "1",
      univers: "3"
    }
  });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.evenements.length, 20);
  assert.equal(res.body.page, 1);
  assert.equal(res.body.pageSuivante, true);
  assert.equal(res.body.totalPages, 3);

  assert.equal(optionsPrisma.skip, 0);
  assert.equal(optionsPrisma.take, 21);

  assert.deepEqual(optionsPrisma.where, filtreAttendu);
});

// ==========================================
// CREATE : CRÉATION
// ==========================================

test("Créer un événement sans lieu", async () => {
  let donnees;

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

    evenement: {
      create: async ({ data }) => {
        donnees = data;

        return {
          id_even: 1,
          ...data
        };
      }
    }
  };

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },

    body: {
      nom_even: "La chute du royaume"
    }
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donnees.id_univers, 3);
  assert.equal(donnees.id_lieu, null);
  assert.equal(donnees.nom_even, "La chute du royaume");
});

test("Créer un événement avec un lieu du même univers", async () => {
  let donnees;

  const prisma = {
    univers: {
      findFirst: async () => ({
        id_univers: 3
      })
    },

    lieu: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 7,
          id_univers: 3
        });

        return { id_lieu: 7 };
      }
    },

    evenement: {
      create: async ({ data }) => {
        donnees = data;

        return {
          id_even: 1,
          ...data
        };
      }
    }
  };

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },

    body: {
      nom_even: "La bataille d'Astral",
      id_lieu: 7
    }
  });

  assert.equal(res.statusCode, 201);
  assert.equal(donnees.id_lieu, 7);
});

test("Refuser la création avec un lieu appartenant à un autre univers", async () => {
  const prisma = {
    univers: {
      findFirst: async () => ({
        id_univers: 3
      })
    },

    lieu: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 8,
          id_univers: 3
        });

        return null;
      }
    },

    evenement: {
      create: async () => {
        assert.fail("Aucun événement ne devrait être créé.");
      }
    }
  };

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },

    body: {
      nom_even: "Événement interdit",
      id_lieu: 8
    }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la création dans un univers non autorisé", async () => {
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

    evenement: {
      create: async () => {
        assert.fail("Aucun événement ne devrait être créé.");
      }
    }
  };

  const res = await appeler("creerEvenement", prisma, {
    params: { id: "3" },

    body: {
      nom_even: "Événement interdit"
    }
  });

  assert.equal(res.statusCode, 404);
});

test("Refuser la création avec un nom vide", async () => {
  const res = await appeler("creerEvenement", null, {
    params: { id: "3" },

    body: {
      nom_even: "   "
    }
  });

  assert.equal(res.statusCode, 400);
});

// ==========================================
// UPDATE : MODIFICATION
// ==========================================

// Vérifier les trois modifications autorisées.
const casModifications = [
  {
    nom: "Modifier les informations d'un événement",

    body: {
      nom_even: "La bataille finale",
      desc_even: "Une bataille décisive.",
      ordre_chrono: 2
    }
  },

  {
    nom: "Associer un nouveau lieu du même univers",

    body: {
      id_lieu: 7
    }
  },

  {
    nom: "Retirer le lieu sans supprimer l'événement",

    body: {
      id_lieu: null
    }
  }
];

for (const cas of casModifications) {

  test(cas.nom, async () => {
    const filtreAttendu = {
      id_even: 7,

      univers: {
        is: filtreProprietaire
      }
    };

    let modifications;

    const prisma = {
      evenement: {
        findFirst: async ({ where }) => {
          assert.deepEqual(where, filtreAttendu);

          return { id_univers: 3 };
        },

        updateMany: async ({ where, data }) => {
          assert.deepEqual(where, filtreAttendu);

          modifications = data;

          return { count: 1 };
        }
      }
    };

    // Ne fournir une simulation du lieu que si sa recherche
    // est nécessaire.
    if (cas.body.id_lieu === 7) {
      prisma.lieu = {
        findFirst: async ({ where }) => {
          assert.deepEqual(where, {
            id_lieu: 7,
            id_univers: 3
          });

          return { id_lieu: 7 };
        }
      };
    }

    const res = await appeler("modifierEvenement", prisma, {
      params: { idEven: "7" },
      body: cas.body
    });

    assert.equal(res.statusCode, 200);
    assert.deepEqual(modifications, cas.body);
  });
}

test("Refuser la modification avec un lieu appartenant à un autre univers", async () => {
  const prisma = {
    evenement: {
      findFirst: async () => ({
        id_univers: 3
      }),

      updateMany: async () => {
        assert.fail(
          "Aucune modification ne doit être effectuée."
        );
      }
    },

    lieu: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_lieu: 15,
          id_univers: 3
        });

        return null;
      }
    }
  };

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },

    body: {
      id_lieu: 15
    }
  });

  assert.equal(res.statusCode, 400);
});

test("Refuser la modification d'un événement inaccessible", async () => {
  const prisma = {
    evenement: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_even: 999,

          univers: {
            is: filtreProprietaire
          }
        });

        return null;
      },

      updateMany: async () => {
        assert.fail(
          "Aucune modification ne doit être effectuée."
        );
      }
    }
  };

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "999" },

    body: {
      nom_even: "Nouvel événement"
    }
  });

  assert.equal(res.statusCode, 404);
});

test("Refuser les données de modification invalides", async (t) => {
  const casInvalides = [
    {
      nom: "Un nom vide",

      body: {
        nom_even: "   "
      }
    },

    {
      nom: "Un champ interdit",

      body: {
        id_univers: 99
      }
    },

    {
      nom: "Un ordre chronologique invalide",

      body: {
        ordre_chrono: "deux"
      }
    }
  ];

  for (const cas of casInvalides) {
    await t.test(cas.nom, async () => {
      const res = await appeler("modifierEvenement", null, {
        params: { idEven: "7" },
        body: cas.body
      });

      assert.equal(res.statusCode, 400);
    });
  }
});

test("Refuser la modification des associations d'un événement public appartenant à autrui", async () => {
  const prisma = {
    evenement: {
      findFirst: async ({ where }) => {
        assert.deepEqual(where, {
          id_even: 7,

          univers: {
            is: filtreProprietaire
          }
        });

        return null;
      }
    },

    $transaction: async () => {
      assert.fail(
        "La modification des associations est interdite."
      );
    }
  };

  const res = await appeler("modifierEvenement", prisma, {
    params: { idEven: "7" },

    body: {
      personnages: []
    }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Événement introuvable.");
});

// ==========================================
// DELETE : SUPPRESSION
// ==========================================

test("Supprimer un événement appartenant au propriétaire", async () => {
  let optionsPrisma;

  const prisma = {
    evenement: {
      deleteMany: async (options) => {
        optionsPrisma = options;

        return { count: 1 };
      }
    }
  };

  const res = await appeler("supprimerEvenement", prisma, {
    params: { idEven: "7" }
  });

  assert.equal(res.statusCode, 200);

  assert.equal(
    res.body.message,
    "Événement supprimé avec succès."
  );

  assert.deepEqual(optionsPrisma.where, {
    id_even: 7,

    univers: {
      is: filtreProprietaire
    }
  });
});

test("Refuser la suppression d'un événement inaccessible", async () => {
  const prisma = {
    evenement: {
      deleteMany: async ({ where }) => {
        assert.deepEqual(where, {
          id_even: 999,

          univers: {
            is: filtreProprietaire
          }
        });

        return { count: 0 };
      }
    }
  };

  const res = await appeler("supprimerEvenement", prisma, {
    params: { idEven: "999" }
  });

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.error, "Événement introuvable.");
});

test("Refuser la suppression avec un identifiant invalide", async () => {
  const res = await appeler("supprimerEvenement", null, {
    params: { idEven: "abc" }
  });

  assert.equal(res.statusCode, 400);
});
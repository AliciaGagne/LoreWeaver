export function createLieuxHandlers({ getPrisma }) {

// GET /api/univers/:id/lieux
async function listerLieux(req, res, next) {
  try {
    const idUnivers = Number(req.params.id);

    if (
      !Number.isSafeInteger(idUnivers) ||
      idUnivers <= 0 ||
      idUnivers > 2147483647
    ) {
      return res.status(400).json({
        error: "Identifiant d'univers invalide."
      });
    }

    const prisma = await getPrisma();

    // Autoriser la consultation d'un univers actif appartenant à l'utilisateur ou étant public.
    const univers = await prisma.univers.findFirst({
      where: {
        id_univers: idUnivers,
        date_archivage: null,

        OR: [
          {
            id_user: req.session.userId
          },
          {
            est_public: true
          }
        ]
      },

      select: {
        id_user: true,

        lieu: {
          orderBy: {
            nom_lieu: "asc"
          },

          select: {
            id_lieu: true,
            id_univers: true,
            nom_lieu: true,
            desc_lieu: true,
            hist_lieu: true
          }
        }
      }
    });

    if (!univers) {
      return res.status(404).json({
        error: "Univers introuvable."
      });
    }

    return res.status(200).json({
      lieux: univers.lieu,
      est_proprietaire: univers.id_user === req.session.userId
    });

  } catch (error) {
    next(error);
  }
}

  // GET /api/lieux
  // GET /api/lieux?univers=2&page=1
  async function listerTousLieux(req, res, next) {
    try {
      const page = Number(req.query.page ?? 1);

      if (
        !Number.isSafeInteger(page) ||
        page < 1
      ) {
        return res.status(400).json({
          error: "Numéro de page invalide."
        });
      }

      const filtreUnivers = req.query.univers;
      let idUnivers;

      if (filtreUnivers !== undefined) {
        idUnivers = Number(filtreUnivers);

        if (
          typeof filtreUnivers !== "string" ||
          filtreUnivers.trim() === "" ||
          !Number.isSafeInteger(idUnivers) ||
          idUnivers <= 0
        ) {
          return res.status(400).json({
            error: "Identifiant d'univers invalide."
          });
        }
      }

      const taillePage = 20;
      const prisma = await getPrisma();

      // Conserver les memes filtres pour le comptage
      // et la recuperation des lieux.
      const where = {
        ...(idUnivers !== undefined
          ? { id_univers: idUnivers }
          : {}),

        univers: {
          is: {
            id_user: req.session.userId,
            date_archivage: null
          }
        }
      };

      // Compter les lieux et recuperer la page demandee.
      const [totalLieux, lieux] = await Promise.all([
        prisma.lieu.count({ where }),

        prisma.lieu.findMany({
          where,
          select: {
            id_lieu: true,
            nom_lieu: true,
            desc_lieu: true,
            univers: {
              select: {
                id_univers: true,
                nom_univers: true
              }
            }
          },
          orderBy: {
            id_lieu: "desc"
          },
          skip: (page - 1) * taillePage,
          take: taillePage + 1
        })
      ]);

      const pageSuivante = lieux.length > taillePage;

      const totalPages = Math.max(
        1,
        Math.ceil(totalLieux / taillePage)
      );

      return res.status(200).json({
        lieux: lieux.slice(0, taillePage),
        page,
        totalPages,
        pageSuivante
      });

    } catch (error) {
      next(error);
    }
  }

  // POST /api/univers/:id/lieux
  async function creerLieu(req, res, next) {
    try {
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const {
        nom_lieu,
        desc_lieu,
        hist_lieu
      } = req.body ?? {};

      if (
        typeof nom_lieu !== "string" ||
        nom_lieu.trim().length === 0 ||
        nom_lieu.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom du lieu doit contenir entre 1 et 150 caractères."
        });
      }

      for (const valeur of [desc_lieu, hist_lieu]) {
        if (
          valeur !== undefined &&
          valeur !== null &&
          typeof valeur !== "string"
        ) {
          return res.status(400).json({
            error: "La description et l'histoire doivent être du texte."
          });
        }
      }

      const prisma = await getPrisma();

      // Autoriser uniquement le proprietaire d'un
      // univers qui n'est pas archive.
      const univers = await prisma.univers.findFirst({
        where: {
          id_univers: idUnivers,
          id_user: req.session.userId,
          date_archivage: null
        },
        select: {
          id_univers: true
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      const lieu = await prisma.lieu.create({
        data: {
          id_univers: idUnivers,
          nom_lieu: nom_lieu.trim(),
          desc_lieu: desc_lieu?.trim() ?? null,
          hist_lieu: hist_lieu?.trim() ?? null
        },
        select: {
          id_lieu: true,
          id_univers: true,
          nom_lieu: true,
          desc_lieu: true,
          hist_lieu: true
        }
      });

      return res.status(201).json({ lieu });

    } catch (error) {
      next(error);
    }
  }

// GET /api/lieux/:idLieu
// GET /api/univers/:id/lieux/:idLieu
async function consulterLieu(req, res, next) {
  try {
    const idLieu = Number(req.params.idLieu);

    if (
      !Number.isSafeInteger(idLieu) ||
      idLieu <= 0 ||
      idLieu > 2147483647
    ) {
      return res.status(400).json({
        error: "Identifiant de lieu invalide."
      });
    }

    // L'identifiant d'univers est facultatif.
    let idUnivers;

    if (req.params.id !== undefined) {
      idUnivers = Number(req.params.id);

      if (
        !Number.isSafeInteger(idUnivers) ||
        idUnivers <= 0 ||
        idUnivers > 2147483647
      ) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }
    }

    const prisma = await getPrisma();

    const lieu = await prisma.lieu.findFirst({
      where: {
        id_lieu: idLieu,

        ...(idUnivers !== undefined
          ? { id_univers: idUnivers }
          : {}),

        univers: {
          is: {
            date_archivage: null,

            OR: [
              {
                id_user: req.session.userId
              },
              {
                est_public: true
              }
            ]
          }
        }
      },

      select: {
        id_lieu: true,
        id_univers: true,
        nom_lieu: true,
        desc_lieu: true,
        hist_lieu: true,

        univers: {
          select: {
            id_univers: true,
            nom_univers: true,
            id_user: true
          }
        }
      }
    });

    if (!lieu) {
      return res.status(404).json({
        error: "Lieu introuvable."
      });
    }

    // Déterminer si l'utilisateur est propriétaire.
    const { id_user, ...informationsUnivers } = lieu.univers;

    return res.status(200).json({
      lieu: {
        ...lieu,
        univers: informationsUnivers,
        est_proprietaire: id_user === req.session.userId
      }
    });

  } catch (error) {
    next(error);
  }
}

  // PATCH /api/lieux/:idLieu
  async function modifierLieu(req, res, next) {
    try {
      const idLieu = Number(req.params.idLieu);

      if (!Number.isSafeInteger(idLieu) || idLieu <= 0) {
        return res.status(400).json({
          error: "Identifiant de lieu invalide."
        });
      }

      const donnees = req.body;

      if (
        !donnees ||
        typeof donnees !== "object" ||
        Array.isArray(donnees)
      ) {
        return res.status(400).json({
          error: "Données de modification invalides."
        });
      }

      const champsAutorises = [
        "nom_lieu",
        "desc_lieu",
        "hist_lieu"
      ];

      const champs = Object.keys(donnees);

      if (
        champs.length === 0 ||
        champs.some((champ) => !champsAutorises.includes(champ))
      ) {
        return res.status(400).json({
          error: "Champs de modification invalides."
        });
      }

      const modifications = {};

      if ("nom_lieu" in donnees) {
        if (
          typeof donnees.nom_lieu !== "string" ||
          donnees.nom_lieu.trim().length === 0 ||
          donnees.nom_lieu.trim().length > 150
        ) {
          return res.status(400).json({
            error: "Le nom doit contenir entre 1 et 150 caractères."
          });
        }

        modifications.nom_lieu = donnees.nom_lieu.trim();
      }

      for (const champ of ["desc_lieu", "hist_lieu"]) {
        if (champ in donnees) {
          const valeur = donnees[champ];

          if (valeur !== null && typeof valeur !== "string") {
            return res.status(400).json({
              error: "La description et l'histoire doivent être du texte."
            });
          }

          modifications[champ] = valeur?.trim() ?? null;
        }
      }

      const prisma = await getPrisma();

      // Modifier uniquement un lieu d'un univers actif
      // appartenant a l'utilisateur connecte.
      const resultat = await prisma.lieu.updateMany({
        where: {
          id_lieu: idLieu,
          univers: {
            is: {
              id_user: req.session.userId,
              date_archivage: null
            }
          }
        },
        data: modifications
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Lieu introuvable."
        });
      }

      return res.status(200).json({
        message: "Lieu modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/lieux/:idLieu
  async function supprimerLieu(req, res, next) {
    try {
      const idLieu = Number(req.params.idLieu);

      if (!Number.isSafeInteger(idLieu) || idLieu <= 0) {
        return res.status(400).json({
          error: "Identifiant de lieu invalide."
        });
      }

      const prisma = await getPrisma();

      // Supprimer uniquement un lieu appartenant
      // à un univers actif de l'utilisateur connecté.
      const resultat = await prisma.lieu.deleteMany({
        where: {
          id_lieu: idLieu,
          univers: {
            is: {
              id_user: req.session.userId,
              date_archivage: null
            }
          }
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Lieu introuvable."
        });
      }

      return res.status(200).json({
        message: "Lieu supprimé avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerLieux,
    listerTousLieux,
    creerLieu,
    consulterLieu,
    modifierLieu,
    supprimerLieu
  };
}

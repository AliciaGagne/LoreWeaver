import {supprimerUniversArchive} from "../services/suppressionUnivers.js";

export function createUniversHandlers({ getPrisma }) {

  // GET /api/univers
  async function listerUnivers(req, res, next) {
    try {
      const prisma = await getPrisma();

      const univers = await prisma.univers.findMany({
        where: {
          id_user: req.session.userId,
          date_archivage: null
        },
        orderBy: {
          date_creation: "desc"
        },
        select: {
          id_univers: true,
          nom_univers: true,
          desc_univers: true,
          histoire_univers: true,
          est_public: true,
          date_creation: true
        }
      });

      return res.status(200).json({ univers });

    } catch (error) {
      next(error);
    }
  }

  // POST /api/univers
  async function creerUnivers(req, res, next) {
    try {
      const {
        nom_univers,
        desc_univers,
        histoire_univers,
        est_public
      } = req.body ?? {};

      // Validation du nom
      if (
        typeof nom_univers !== "string" ||
        nom_univers.trim().length === 0 ||
        nom_univers.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom doit contenir entre 1 et 150 caractères."
        });
      }

      // Validation des champs facultatifs
      if (
        desc_univers !== undefined &&
        desc_univers !== null &&
        typeof desc_univers !== "string"
      ) {
        return res.status(400).json({
          error: "La description doit être du texte."
        });
      }

      if (
        histoire_univers !== undefined &&
        histoire_univers !== null &&
        typeof histoire_univers !== "string"
      ) {
        return res.status(400).json({
          error: "L'histoire doit être du texte."
        });
      }

      if (
        est_public !== undefined &&
        typeof est_public !== "boolean"
      ) {
        return res.status(400).json({
          error: "La visibilité doit être un booléen."
        });
      }

      const prisma = await getPrisma();

      const univers = await prisma.univers.create({
        data: {
          nom_univers: nom_univers.trim(),
          desc_univers: desc_univers?.trim() ?? null,
          histoire_univers: histoire_univers?.trim() ?? null,
          est_public: est_public ?? false,

          // Le proprietaire provient de la session.
          id_user: req.session.userId
        },
        select: {
          id_univers: true,
          nom_univers: true,
          desc_univers: true,
          histoire_univers: true,
          est_public: true,
          date_creation: true
        }
      });

      return res.status(201).json({ univers });

    } catch (error) {
      next(error);
    }
  }

 
  // GET /api/univers/:id
  async function consulterUnivers(req, res, next) {
    try {
      const idUnivers = Number(req.params.id);

      // Vérifier que l'identifiant est un entier positif.
      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      const univers = await prisma.univers.findFirst({
        where: {
          id_univers: idUnivers,
          OR: [
            { id_user: req.session.userId },
            {
              est_public: true,
              date_archivage: null
            }
          ]
        },
        select: {
          id_univers: true,
          id_user: true,
          nom_univers: true,
          desc_univers: true,
          histoire_univers: true,
          est_public: true,
          date_creation: true
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      // Déterminer si l'utilisateur connecté est propriétaire.
      const { id_user, ...informationsUnivers } = univers;

      return res.status(200).json({
        univers: {
          ...informationsUnivers,
          est_proprietaire: id_user === req.session.userId
        }
      });

    } catch (error) {
      next(error);
    }
  }
  

async function modifierUnivers(req, res, next) {
  try {
    // 1. Valider l'identifiant de l'univers
    const idUnivers = Number(req.params.id);

    if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
      return res.status(400).json({
        error: "Identifiant d'univers invalide."
      });
    }

    // 2. Vérifier que les données reçues sont un objet JSON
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

    // 3. Autoriser uniquement les champs modifiables
    const champsAutorises = [
      "nom_univers",
      "desc_univers",
      "histoire_univers",
      "est_public"
    ];

    const champsFournis = Object.keys(donnees);

    if (champsFournis.length === 0) {
      return res.status(400).json({
        error: "Aucune modification fournie."
      });
    }

    const champsInterdits = champsFournis.filter(
      (champ) => !champsAutorises.includes(champ)
    );

    if (champsInterdits.length > 0) {
      return res.status(400).json({
        error: "Un ou plusieurs champs ne sont pas autorisés."
      });
    }

    // 4. Construire un objet contenant seulement les modifications
    const modifications = {};

    if (Object.hasOwn(donnees, "nom_univers")) {
      if (
        typeof donnees.nom_univers !== "string" ||
        donnees.nom_univers.trim().length === 0 ||
        donnees.nom_univers.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom doit contenir entre 1 et 150 caractères."
        });
      }

      modifications.nom_univers = donnees.nom_univers.trim();
    }

    for (const champ of ["desc_univers", "histoire_univers"]) {
      if (Object.hasOwn(donnees, champ)) {
        if (
          donnees[champ] !== null &&
          typeof donnees[champ] !== "string"
        ) {
          return res.status(400).json({
            error: `Le champ ${champ} doit être du texte ou null.`
          });
        }

        modifications[champ] = donnees[champ];
      }
    }

    if (Object.hasOwn(donnees, "est_public")) {
      if (typeof donnees.est_public !== "boolean") {
        return res.status(400).json({
          error: "La visibilité doit être un booléen."
        });
      }

      modifications.est_public = donnees.est_public;
    }

    // 5. Modifier uniquement un univers appartenant à l'utilisateur
    const prisma = await getPrisma();

    const resultat = await prisma.univers.updateMany({
      where: {
        id_univers: idUnivers,
        id_user: req.session.userId
      },
      data: modifications
    });

    if (resultat.count === 0) {
      return res.status(404).json({
        error: "Univers introuvable."
      });
    }

    // 6. Récupérer l'univers après sa modification
    const univers = await prisma.univers.findUnique({
      where: {
        id_univers: idUnivers
      },
      select: {
        id_univers: true,
        nom_univers: true,
        desc_univers: true,
        histoire_univers: true,
        est_public: true,
        date_creation: true
      }
    });

    return res.status(200).json({ univers });

  } catch (error) {
    next(error);
  }
}


  // POST /api/univers/:id/archiver
  async function archiverUnivers(req, res, next) {
    try {
      // 1. Valider l'identifiant de l'univers
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      // 2. Préparer la date d'archivage
      const dateArchivage = new Date();

      // 3. Accéder à Prisma
      const prisma = await getPrisma();

      // 4. Archiver uniquement un univers appartenant
      // à l'utilisateur et qui n'est pas déjà archivé.
      const resultat = await prisma.univers.updateMany({
        where: {
          id_univers: idUnivers,
          id_user: req.session.userId,
          date_archivage: null
        },
        data: {
          date_archivage: dateArchivage
        }
      });

      // 5. Vérifier si un univers a été modifié
      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Univers introuvable ou déjà archivé."
        });
      }

      // 6. Confirmer l'archivage
      return res.status(200).json({
        message: "Univers archivé avec succès.",
        date_archivage: dateArchivage
      });

    } catch (error) {
      next(error);
    }
  }


  // GET /api/univers/corbeille
  async function listerUniversArchives(req, res, next) {
    try {
      const prisma = await getPrisma();

      // Récupérer les univers archivés du propriétaire.
      const univers = await prisma.univers.findMany({
        where: {
          id_user: req.session.userId,
          date_archivage: {
            not: null
          }
        },
        orderBy: {
          date_archivage: "desc"
        },
        select: {
          id_univers: true,
          nom_univers: true,
          desc_univers: true,
          est_public: true,
          date_archivage: true
        }
      });

      return res.status(200).json({ univers });

    } catch (error) {
      next(error);
    }
  }


  // POST /api/univers/:id/restaurer
  async function restaurerUnivers(req, res, next) {
    try {
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      // Limite de restauration : sept jours.
      const dateLimite = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000
      );

      const resultat = await prisma.univers.updateMany({
        where: {
          id_univers: idUnivers,
          id_user: req.session.userId,
          date_archivage: {
            not: null,
            gt: dateLimite
          }
        },
        data: {
          date_archivage: null
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Univers introuvable ou restauration impossible."
        });
      }

      return res.status(200).json({
        message: "Univers restauré avec succès."
      });

    } catch (error) {
      next(error);
    }
  }


  // DELETE /api/univers/:id/definitif
  async function supprimerUniversDefinitivement(req, res, next) {
    try {
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      const suppressionEffectuee = await prisma.$transaction(
        async (tx) => {
          // Vérifier que l'univers est archivé
          // et appartient à l'utilisateur connecté.
          const univers = await tx.univers.findFirst({
            where: {
              id_univers: idUnivers,
              id_user: req.session.userId,
              date_archivage: {
                not: null
              }
            },
            select: {
              id_univers: true
            }
          });

          if (!univers) {
            return false;
          }

          // Supprimer d'abord les données dépendantes.
          // Les tables de liaison sont supprimées
          // automatiquement grâce aux relations Cascade.
          await tx.evenement.deleteMany({
            where: { id_univers: idUnivers }
          });

          await tx.faction.deleteMany({
            where: { id_univers: idUnivers }
          });

          await tx.lieu.deleteMany({
            where: { id_univers: idUnivers }
          });

          await tx.personnage.deleteMany({
            where: { id_univers: idUnivers }
          });

          // Supprimer l'univers seulement s'il est
          // toujours archivé et appartient au propriétaire.
          const resultat = await tx.univers.deleteMany({
            where: {
              id_univers: idUnivers,
              id_user: req.session.userId,
              date_archivage: {
                not: null
              }
            }
          });

          if (resultat.count !== 1) {
            throw new Error(
              "La suppression de l'univers n'a pas abouti."
            );
          }

          return true;
        }
      );

      if (!suppressionEffectuee) {
        return res.status(404).json({
          error: "Univers archivé introuvable."
        });
      }

      return res.status(200).json({
        message: "Univers supprimé définitivement."
      });

    } catch (error) {
      next(error);
    }
  }


  return {
    listerUnivers,
    creerUnivers,
    consulterUnivers,
    modifierUnivers,
    archiverUnivers,
    listerUniversArchives,
    restaurerUnivers,
    supprimerUniversDefinitivement
  };
}
export function createPersonnagesHandlers({ getPrisma }) {

  function identifiantValide(valeur) {
    const id = Number(valeur);

    return Number.isSafeInteger(id) && id > 0
      ? id
      : null;
  }

  function validerTexteOptionnel(valeur) {
    return (
      valeur === undefined ||
      valeur === null ||
      typeof valeur === "string"
    );
  }

  // Vérifier que l'univers appartient à l'utilisateur
  // et qu'il n'est pas archivé.
  async function obtenirUniversAutorise(prisma, idUnivers, idUser) {
    return prisma.univers.findFirst({
      where: {
        id_univers: idUnivers,
        id_user: idUser,
        date_archivage: null
      },
      select: {
        id_univers: true
      }
    });
  }

  // Lister les personnages d'un univers.
  async function listerPersonnages(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      const univers = await obtenirUniversAutorise(
        prisma,
        idUnivers,
        req.session.userId
      );

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      const personnages = await prisma.personnage.findMany({
        where: {
          id_univers: idUnivers
        },
        orderBy: {
          nom_pers: "asc"
        },
        select: {
          id_pers: true,
          id_univers: true,
          nom_pers: true,
          desc_pers: true,
          hist_pers: true
        }
      });

      return res.status(200).json({ personnages });

    } catch (error) {
      next(error);
    }
  }

  // Lister tous les personnages avec pagination.
  async function listerTousPersonnages(req, res, next) {
    try {
      const page = Number(req.query.page ?? 1);

      if (!Number.isSafeInteger(page) || page < 1) {
        return res.status(400).json({
          error: "Numéro de page invalide."
        });
      }

      const filtreUnivers = req.query.univers;
      let idUnivers;

      if (filtreUnivers !== undefined) {
        idUnivers = identifiantValide(filtreUnivers);

        if (idUnivers === null) {
          return res.status(400).json({
            error: "Identifiant d'univers invalide."
          });
        }
      }

      const taillePage = 20;
      const prisma = await getPrisma();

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

      const [totalPersonnages, personnages] = await Promise.all([
        prisma.personnage.count({ where }),

        prisma.personnage.findMany({
          where,
          select: {
            id_pers: true,
            nom_pers: true,
            desc_pers: true,
            univers: {
              select: {
                id_univers: true,
                nom_univers: true
              }
            }
          },
          orderBy: [
            { nom_pers: "asc" },
            { id_pers: "desc" }
          ],
          skip: (page - 1) * taillePage,
          take: taillePage + 1
        })
      ]);

      const pageSuivante = personnages.length > taillePage;

      const totalPages = Math.max(
        1,
        Math.ceil(totalPersonnages / taillePage)
      );

      return res.status(200).json({
        personnages: personnages.slice(0, taillePage),
        page,
        totalPages,
        pageSuivante
      });

    } catch (error) {
      next(error);
    }
  }

  // Créer un personnage dans un univers.
  async function creerPersonnage(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const {
        nom_pers,
        desc_pers,
        hist_pers
      } = req.body ?? {};

      if (
        typeof nom_pers !== "string" ||
        nom_pers.trim().length === 0 ||
        nom_pers.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom du personnage doit contenir entre 1 et 150 caractères."
        });
      }

      for (const valeur of [desc_pers, hist_pers]) {
        if (!validerTexteOptionnel(valeur)) {
          return res.status(400).json({
            error: "La description et l'histoire doivent être du texte."
          });
        }
      }

      const prisma = await getPrisma();

      const univers = await obtenirUniversAutorise(
        prisma,
        idUnivers,
        req.session.userId
      );

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      const personnage = await prisma.personnage.create({
        data: {
          id_univers: idUnivers,
          nom_pers: nom_pers.trim(),
          desc_pers: desc_pers?.trim() ?? null,
          hist_pers: hist_pers?.trim() ?? null
        },
        select: {
          id_pers: true,
          id_univers: true,
          nom_pers: true,
          desc_pers: true,
          hist_pers: true
        }
      });

      return res.status(201).json({ personnage });

    } catch (error) {
      next(error);
    }
  }

  // Consulter un personnage.
  async function consulterPersonnage(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );

      if (idPersonnage === null) {
        return res.status(400).json({
          error: "Identifiant de personnage invalide."
        });
      }

      const prisma = await getPrisma();

      const personnage = await prisma.personnage.findFirst({
        where: {
          id_pers: idPersonnage,
          univers: {
            is: {
              id_user: req.session.userId,
              date_archivage: null
            }
          }
        },
        select: {
          id_pers: true,
          id_univers: true,
          nom_pers: true,
          desc_pers: true,
          hist_pers: true,
          univers: {
            select: {
              id_univers: true,
              nom_univers: true
            }
          }
        }
      });

      if (!personnage) {
        return res.status(404).json({
          error: "Personnage introuvable."
        });
      }

      return res.status(200).json({ personnage });

    } catch (error) {
      next(error);
    }
  }

  // Modifier un personnage.
  async function modifierPersonnage(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );

      if (idPersonnage === null) {
        return res.status(400).json({
          error: "Identifiant de personnage invalide."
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
        "nom_pers",
        "desc_pers",
        "hist_pers"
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

      if ("nom_pers" in donnees) {
        if (
          typeof donnees.nom_pers !== "string" ||
          donnees.nom_pers.trim().length === 0 ||
          donnees.nom_pers.trim().length > 150
        ) {
          return res.status(400).json({
            error: "Le nom doit contenir entre 1 et 150 caractères."
          });
        }

        modifications.nom_pers = donnees.nom_pers.trim();
      }

      for (const champ of ["desc_pers", "hist_pers"]) {
        if (champ in donnees) {
          if (!validerTexteOptionnel(donnees[champ])) {
            return res.status(400).json({
              error: "La description et l'histoire doivent être du texte."
            });
          }

          modifications[champ] = donnees[champ]?.trim() ?? null;
        }
      }

      const prisma = await getPrisma();

      const resultat = await prisma.personnage.updateMany({
        where: {
          id_pers: idPersonnage,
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
          error: "Personnage introuvable."
        });
      }

      return res.status(200).json({
        message: "Personnage modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer un personnage.
  async function supprimerPersonnage(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );

      if (idPersonnage === null) {
        return res.status(400).json({
          error: "Identifiant de personnage invalide."
        });
      }

      const prisma = await getPrisma();

      const resultat = await prisma.personnage.deleteMany({
        where: {
          id_pers: idPersonnage,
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
          error: "Personnage introuvable."
        });
      }

      return res.status(200).json({
        message: "Personnage supprimé avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerPersonnages,
    listerTousPersonnages,
    creerPersonnage,
    consulterPersonnage,
    modifierPersonnage,
    supprimerPersonnage
  };
}
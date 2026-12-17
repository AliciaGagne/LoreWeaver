export function createFactionsHandlers({ getPrisma }) {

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

  // Lister les factions d'un univers.
  async function listerFactions(req, res, next) {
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

      const factions = await prisma.faction.findMany({
        where: {
          id_univers: idUnivers
        },
        orderBy: {
          nom_faction: "asc"
        },
        select: {
          id_faction: true,
          id_univers: true,
          nom_faction: true,
          desc_faction: true,
          hist_faction: true
        }
      });

      return res.status(200).json({ factions });

    } catch (error) {
      next(error);
    }
  }

  // Lister toutes les factions avec pagination.
  async function listerToutesFactions(req, res, next) {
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

      const [totalFactions, factions] = await Promise.all([
        prisma.faction.count({ where }),

        prisma.faction.findMany({
          where,
          select: {
            id_faction: true,
            nom_faction: true,
            desc_faction: true,
            univers: {
              select: {
                id_univers: true,
                nom_univers: true
              }
            }
          },
          orderBy: [
            { nom_faction: "asc" },
            { id_faction: "desc" }
          ],
          skip: (page - 1) * taillePage,
          take: taillePage + 1
        })
      ]);

      const pageSuivante = factions.length > taillePage;

      const totalPages = Math.max(
        1,
        Math.ceil(totalFactions / taillePage)
      );

      return res.status(200).json({
        factions: factions.slice(0, taillePage),
        page,
        totalPages,
        pageSuivante
      });

    } catch (error) {
      next(error);
    }
  }

  // Créer une faction dans un univers.
  async function creerFaction(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const {
        nom_faction,
        desc_faction,
        hist_faction
      } = req.body ?? {};

      if (
        typeof nom_faction !== "string" ||
        nom_faction.trim().length === 0 ||
        nom_faction.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom de la faction doit contenir entre 1 et 150 caractères."
        });
      }

      for (const valeur of [desc_faction, hist_faction]) {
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

      const faction = await prisma.faction.create({
        data: {
          id_univers: idUnivers,
          nom_faction: nom_faction.trim(),
          desc_faction: desc_faction?.trim() ?? null,
          hist_faction: hist_faction?.trim() ?? null
        },
        select: {
          id_faction: true,
          id_univers: true,
          nom_faction: true,
          desc_faction: true,
          hist_faction: true
        }
      });

      return res.status(201).json({ faction });

    } catch (error) {
      next(error);
    }
  }

  // Consulter une faction.
  async function consulterFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(req.params.idFaction);

      if (idFaction === null) {
        return res.status(400).json({
          error: "Identifiant de faction invalide."
        });
      }

      const prisma = await getPrisma();

      const faction = await prisma.faction.findFirst({
        where: {
          id_faction: idFaction,
          univers: {
            is: {
              id_user: req.session.userId,
              date_archivage: null
            }
          }
        },
        select: {
          id_faction: true,
          id_univers: true,
          nom_faction: true,
          desc_faction: true,
          hist_faction: true,
          univers: {
            select: {
              id_univers: true,
              nom_univers: true
            }
          }
        }
      });

      if (!faction) {
        return res.status(404).json({
          error: "Faction introuvable."
        });
      }

      return res.status(200).json({ faction });

    } catch (error) {
      next(error);
    }
  }

  // Modifier une faction.
  async function modifierFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(req.params.idFaction);

      if (idFaction === null) {
        return res.status(400).json({
          error: "Identifiant de faction invalide."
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
        "nom_faction",
        "desc_faction",
        "hist_faction"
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

      if ("nom_faction" in donnees) {
        if (
          typeof donnees.nom_faction !== "string" ||
          donnees.nom_faction.trim().length === 0 ||
          donnees.nom_faction.trim().length > 150
        ) {
          return res.status(400).json({
            error: "Le nom doit contenir entre 1 et 150 caractères."
          });
        }

        modifications.nom_faction = donnees.nom_faction.trim();
      }

      for (const champ of ["desc_faction", "hist_faction"]) {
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

      const resultat = await prisma.faction.updateMany({
        where: {
          id_faction: idFaction,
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
          error: "Faction introuvable."
        });
      }

      return res.status(200).json({
        message: "Faction modifiée avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer une faction.
  async function supprimerFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(req.params.idFaction);

      if (idFaction === null) {
        return res.status(400).json({
          error: "Identifiant de faction invalide."
        });
      }

      const prisma = await getPrisma();

      const resultat = await prisma.faction.deleteMany({
        where: {
          id_faction: idFaction,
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
          error: "Faction introuvable."
        });
      }

      return res.status(200).json({
        message: "Faction supprimée avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerFactions,
    listerToutesFactions,
    creerFaction,
    consulterFaction,
    modifierFaction,
    supprimerFaction
  };
}
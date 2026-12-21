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

  // Valider les personnages associés à une faction.
  function validerAssociations(personnages) {
    if (personnages === undefined) {
      return {
        erreur: null,
        personnages: undefined
      };
    }

    if (!Array.isArray(personnages)) {
      return {
        erreur: "Les personnages doivent être fournis dans une liste."
      };
    }

    const associations = [];
    const identifiants = new Set();

    for (const personnage of personnages) {
      if (
        !personnage ||
        typeof personnage !== "object" ||
        Array.isArray(personnage)
      ) {
        return {
          erreur: "Association de personnage invalide."
        };
      }

      const champsAutorises = [
        "id_pers",
        "role_faction"
      ];

      if (
        Object.keys(personnage).some(
          (champ) => !champsAutorises.includes(champ)
        )
      ) {
        return {
          erreur: "Champs d'association invalides."
        };
      }

      const idPersonnage = identifiantValide(
        personnage.id_pers
      );

      if (idPersonnage === null) {
        return {
          erreur: "Identifiant de personnage invalide."
        };
      }

      if (identifiants.has(idPersonnage)) {
        return {
          erreur: "Un personnage ne peut pas être associé deux fois à la même faction."
        };
      }

      const role = personnage.role_faction;

      if (
        !validerTexteOptionnel(role) ||
        (
          typeof role === "string" &&
          role.trim().length > 100
        )
      ) {
        return {
          erreur: "Le rôle doit être du texte de 100 caractères maximum."
        };
      }

      identifiants.add(idPersonnage);

      associations.push({
        id_pers: idPersonnage,
        role_faction: typeof role === "string"
          ? role.trim() || null
          : null
      });
    }

    return {
      erreur: null,
      personnages: associations
    };
  }

  // Vérifier que les personnages appartiennent
  // tous à l'univers concerné.
  async function verifierPersonnagesUnivers(
    prisma,
    idUnivers,
    personnages
  ) {
    if (personnages.length === 0) {
      return true;
    }

    const identifiants = personnages.map(
      (personnage) => personnage.id_pers
    );

    const personnagesTrouves =
      await prisma.personnage.findMany({
        where: {
          id_pers: {
            in: identifiants
          },
          id_univers: idUnivers,
          univers: {
            is: {
              date_archivage: null
            }
          }
        },
        select: {
          id_pers: true
        }
      });

    return personnagesTrouves.length === identifiants.length;
  }

  // Vérifier que l'univers appartient à l'utilisateur
  // et qu'il n'est pas archivé.
  async function obtenirUniversAutorise(
    prisma,
    idUnivers,
    idUser
  ) {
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

  // Lister les factions d'un univers accessible.
  async function listerFactions(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      const univers = await prisma.univers.findFirst({
        where: {
          id_univers: idUnivers,
          date_archivage: null,

          OR: [
            { id_user: req.session.userId },
            { est_public: true }
          ]
        },

        select: {
          id_user: true,

          faction: {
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
          }
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      return res.status(200).json({
        factions: univers.faction,
        est_proprietaire:
          univers.id_user === req.session.userId
      });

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

  // Créer une faction et ses associations.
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
        hist_faction,
        personnages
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

      const validation = validerAssociations(personnages);

      if (validation.erreur) {
        return res.status(400).json({
          error: validation.erreur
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

      const donneesFaction = {
        id_univers: idUnivers,
        nom_faction: nom_faction.trim(),
        desc_faction: desc_faction?.trim() ?? null,
        hist_faction: hist_faction?.trim() ?? null
      };

      const selectionFaction = {
        id_faction: true,
        id_univers: true,
        nom_faction: true,
        desc_faction: true,
        hist_faction: true
      };

      // Sans association, conserver le comportement initial.
      if (
        !validation.personnages ||
        validation.personnages.length === 0
      ) {
        const faction = await prisma.faction.create({
          data: donneesFaction,
          select: selectionFaction
        });

        return res.status(201).json({ faction });
      }

      // Créer la faction et les associations
      // dans une seule transaction.
      const resultat = await prisma.$transaction(
        async (tx) => {
          const valides = await verifierPersonnagesUnivers(
            tx,
            idUnivers,
            validation.personnages
          );

          if (!valides) {
            return {
              erreur: "Un ou plusieurs personnages sont introuvables dans cet univers."
            };
          }

          const faction = await tx.faction.create({
            data: donneesFaction,
            select: selectionFaction
          });

          await tx.pers_faction.createMany({
            data: validation.personnages.map(
              (personnage) => ({
                id_faction: faction.id_faction,
                id_pers: personnage.id_pers,
                role_faction: personnage.role_faction
              })
            )
          });

          return { faction };
        }
      );

      if (resultat.erreur) {
        return res.status(400).json({
          error: resultat.erreur
        });
      }

      return res.status(201).json({
        faction: resultat.faction
      });

    } catch (error) {
      next(error);
    }
  }

  // Consulter une faction d'un univers accessible.
  async function consulterFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(
        req.params.idFaction
      );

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
              date_archivage: null,

              OR: [
                { id_user: req.session.userId },
                { est_public: true }
              ]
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
              nom_univers: true,
              id_user: true
            }
          }
        }
      });

      if (!faction) {
        return res.status(404).json({
          error: "Faction introuvable."
        });
      }

      const {
        id_user,
        ...informationsUnivers
      } = faction.univers;

      return res.status(200).json({
        faction: {
          ...faction,
          univers: informationsUnivers,
          est_proprietaire:
            id_user === req.session.userId
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Modifier une faction et ses associations.
  async function modifierFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(
        req.params.idFaction
      );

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
        "hist_faction",
        "personnages"
      ];

      const champs = Object.keys(donnees);

      if (
        champs.length === 0 ||
        champs.some(
          (champ) => !champsAutorises.includes(champ)
        )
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

        modifications.nom_faction =
          donnees.nom_faction.trim();
      }

      for (const champ of [
        "desc_faction",
        "hist_faction"
      ]) {
        if (champ in donnees) {
          if (!validerTexteOptionnel(donnees[champ])) {
            return res.status(400).json({
              error: "La description et l'histoire doivent être du texte."
            });
          }

          modifications[champ] =
            donnees[champ]?.trim() ?? null;
        }
      }

      const validation = validerAssociations(
        donnees.personnages
      );

      if (validation.erreur) {
        return res.status(400).json({
          error: validation.erreur
        });
      }

      const prisma = await getPrisma();

      const whereFaction = {
        id_faction: idFaction,
        univers: {
          is: {
            id_user: req.session.userId,
            date_archivage: null
          }
        }
      };

      // Conserver le comportement précédent si les
      // associations ne sont pas modifiées.
      if (validation.personnages === undefined) {
        const resultat = await prisma.faction.updateMany({
          where: whereFaction,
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
      }

      // Modifier la faction et remplacer sa liste
      // d'associations dans une transaction.
      const resultat = await prisma.$transaction(
        async (tx) => {
          const faction = await tx.faction.findFirst({
            where: whereFaction,
            select: {
              id_faction: true,
              id_univers: true
            }
          });

          if (!faction) {
            return {
              statut: 404,
              erreur: "Faction introuvable."
            };
          }

          const valides = await verifierPersonnagesUnivers(
            tx,
            faction.id_univers,
            validation.personnages
          );

          if (!valides) {
            return {
              statut: 400,
              erreur: "Un ou plusieurs personnages sont introuvables dans cet univers."
            };
          }

          // Modifier les champs de la faction
          // uniquement si nécessaire.
          if (Object.keys(modifications).length > 0) {
            const miseAJour = await tx.faction.updateMany({
              where: whereFaction,
              data: modifications
            });

            if (miseAJour.count === 0) {
              return {
                statut: 404,
                erreur: "Faction introuvable."
              };
            }
          }

          // Remplacer uniquement les associations.
          // Les personnages eux-mêmes sont conservés.
          await tx.pers_faction.deleteMany({
            where: {
              id_faction: idFaction
            }
          });

          if (validation.personnages.length > 0) {
            await tx.pers_faction.createMany({
              data: validation.personnages.map(
                (personnage) => ({
                  id_faction: idFaction,
                  id_pers: personnage.id_pers,
                  role_faction: personnage.role_faction
                })
              )
            });
          }

          return { erreur: null };
        }
      );

      if (resultat.erreur) {
        return res.status(resultat.statut).json({
          error: resultat.erreur
        });
      }

      return res.status(200).json({
        message: "Faction et associations modifiées avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer une faction.
  async function supprimerFaction(req, res, next) {
    try {
      const idFaction = identifiantValide(
        req.params.idFaction
      );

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
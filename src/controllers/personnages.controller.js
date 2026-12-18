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

  // Valider les factions associées à un personnage.
  function validerAssociations(factions) {
    if (factions === undefined) {
      return {
        erreur: null,
        factions: undefined
      };
    }

    if (!Array.isArray(factions)) {
      return {
        erreur: "Les factions doivent être fournies dans une liste."
      };
    }

    const associations = [];
    const identifiants = new Set();

    for (const faction of factions) {
      if (
        !faction ||
        typeof faction !== "object" ||
        Array.isArray(faction)
      ) {
        return {
          erreur: "Association de faction invalide."
        };
      }

      const champsAutorises = [
        "id_faction",
        "role_faction"
      ];

      if (
        Object.keys(faction).some(
          (champ) => !champsAutorises.includes(champ)
        )
      ) {
        return {
          erreur: "Champs d'association invalides."
        };
      }

      const idFaction = identifiantValide(
        faction.id_faction
      );

      if (idFaction === null) {
        return {
          erreur: "Identifiant de faction invalide."
        };
      }

      if (identifiants.has(idFaction)) {
        return {
          erreur: "Une faction ne peut pas être associée deux fois au même personnage."
        };
      }

      const role = faction.role_faction;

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

      identifiants.add(idFaction);

      associations.push({
        id_faction: idFaction,
        role_faction: typeof role === "string"
          ? role.trim() || null
          : null
      });
    }

    return {
      erreur: null,
      factions: associations
    };
  }

  // Vérifier que toutes les factions appartiennent
  // à l'univers concerné.
  async function verifierFactionsUnivers(
    prisma,
    idUnivers,
    factions
  ) {
    if (factions.length === 0) {
      return true;
    }

    const identifiants = factions.map(
      (faction) => faction.id_faction
    );

    const factionsTrouvees = await prisma.faction.findMany({
      where: {
        id_faction: {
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
        id_faction: true
      }
    });

    return factionsTrouvees.length === identifiants.length;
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

  // Créer un personnage et ses associations aux factions.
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
        hist_pers,
        factions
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

      const validation = validerAssociations(factions);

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

      const donneesPersonnage = {
        id_univers: idUnivers,
        nom_pers: nom_pers.trim(),
        desc_pers: desc_pers?.trim() ?? null,
        hist_pers: hist_pers?.trim() ?? null
      };

      const selectionPersonnage = {
        id_pers: true,
        id_univers: true,
        nom_pers: true,
        desc_pers: true,
        hist_pers: true
      };

      // Conserver le comportement initial si aucune
      // faction n'est associée.
      if (
        !validation.factions ||
        validation.factions.length === 0
      ) {
        const personnage = await prisma.personnage.create({
          data: donneesPersonnage,
          select: selectionPersonnage
        });

        return res.status(201).json({ personnage });
      }

      // Créer le personnage et toutes ses associations
      // dans une transaction Prisma.
      const resultat = await prisma.$transaction(
        async (tx) => {
          const universActif = await obtenirUniversAutorise(
            tx,
            idUnivers,
            req.session.userId
          );

          if (!universActif) {
            return {
              statut: 404,
              erreur: "Univers introuvable."
            };
          }

          const factionsValides = await verifierFactionsUnivers(
            tx,
            idUnivers,
            validation.factions
          );

          if (!factionsValides) {
            return {
              statut: 400,
              erreur: "Une ou plusieurs factions sont introuvables dans cet univers."
            };
          }

          const personnage = await tx.personnage.create({
            data: donneesPersonnage,
            select: selectionPersonnage
          });

          await tx.pers_faction.createMany({
            data: validation.factions.map((faction) => ({
              id_pers: personnage.id_pers,
              id_faction: faction.id_faction,
              role_faction: faction.role_faction
            }))
          });

          return {
            statut: 201,
            personnage
          };
        }
      );

      if (resultat.erreur) {
        return res.status(resultat.statut).json({
          error: resultat.erreur
        });
      }

      return res.status(201).json({
        personnage: resultat.personnage
      });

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

  // Modifier un personnage et ses associations.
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
        "hist_pers",
        "factions"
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

      for (const champ of [
        "desc_pers",
        "hist_pers"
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
        donnees.factions
      );

      if (validation.erreur) {
        return res.status(400).json({
          error: validation.erreur
        });
      }

      const prisma = await getPrisma();

      const wherePersonnage = {
        id_pers: idPersonnage,
        univers: {
          is: {
            id_user: req.session.userId,
            date_archivage: null
          }
        }
      };

      // Si les associations ne sont pas transmises,
      // modifier seulement les champs du personnage.
      if (validation.factions === undefined) {
        const resultat = await prisma.personnage.updateMany({
          where: wherePersonnage,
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
      }

      // Synchroniser le personnage et ses associations
      // dans une seule transaction.
      const resultat = await prisma.$transaction(
        async (tx) => {
          const personnage = await tx.personnage.findFirst({
            where: wherePersonnage,
            select: {
              id_pers: true,
              id_univers: true
            }
          });

          if (!personnage) {
            return {
              statut: 404,
              erreur: "Personnage introuvable."
            };
          }

          const factionsValides = await verifierFactionsUnivers(
            tx,
            personnage.id_univers,
            validation.factions
          );

          if (!factionsValides) {
            return {
              statut: 400,
              erreur: "Une ou plusieurs factions sont introuvables dans cet univers."
            };
          }

          // Modifier les champs du personnage uniquement
          // si des modifications sont présentes.
          if (Object.keys(modifications).length > 0) {
            const miseAJour = await tx.personnage.updateMany({
              where: wherePersonnage,
              data: modifications
            });

            if (miseAJour.count === 0) {
              return {
                statut: 404,
                erreur: "Personnage introuvable."
              };
            }
          }

          // Retirer les anciennes associations.
          // Les factions elles-mêmes sont conservées.
          await tx.pers_faction.deleteMany({
            where: {
              id_pers: idPersonnage
            }
          });

          // Enregistrer la liste complète des
          // associations souhaitées.
          if (validation.factions.length > 0) {
            await tx.pers_faction.createMany({
              data: validation.factions.map((faction) => ({
                id_pers: idPersonnage,
                id_faction: faction.id_faction,
                role_faction: faction.role_faction
              }))
            });
          }

          return {
            statut: 200,
            erreur: null
          };
        }
      );

      if (resultat.erreur) {
        return res.status(resultat.statut).json({
          error: resultat.erreur
        });
      }

      return res.status(200).json({
        message: "Personnage et associations modifiés avec succès."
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
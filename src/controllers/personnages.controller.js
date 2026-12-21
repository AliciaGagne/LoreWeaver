export function createPersonnagesHandlers({ getPrisma }) {

  function identifiantValide(valeur) {
    const id = Number(valeur);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  function validerTexteOptionnel(valeur) {
    return (
      valeur === undefined ||
      valeur === null ||
      typeof valeur === "string"
    );
  }

  // Valider les associations aux factions.
  function validerAssociations(factions) {
    if (factions === undefined) {
      return { erreur: null, factions: undefined };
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
        return { erreur: "Association de faction invalide." };
      }

      const champsAutorises = ["id_faction", "role_faction"];

      if (
        Object.keys(faction).some(
          (champ) => !champsAutorises.includes(champ)
        )
      ) {
        return { erreur: "Champs d'association invalides." };
      }

      const idFaction = identifiantValide(faction.id_faction);

      if (idFaction === null) {
        return { erreur: "Identifiant de faction invalide." };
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

    return { erreur: null, factions: associations };
  }

  // Valider les associations aux événements.
  function validerAssociationsEvenements(evenements) {
    if (evenements === undefined) {
      return { erreur: null, evenements: undefined };
    }

    if (!Array.isArray(evenements)) {
      return {
        erreur: "Les événements doivent être fournis dans une liste."
      };
    }

    const associations = [];
    const identifiants = new Set();

    for (const evenement of evenements) {
      if (
        !evenement ||
        typeof evenement !== "object" ||
        Array.isArray(evenement)
      ) {
        return { erreur: "Association d'événement invalide." };
      }

      const champsAutorises = ["id_even", "role_even"];

      if (
        Object.keys(evenement).some(
          (champ) => !champsAutorises.includes(champ)
        )
      ) {
        return {
          erreur: "Champs d'association d'événement invalides."
        };
      }

      const idEvenement = identifiantValide(evenement.id_even);

      if (idEvenement === null) {
        return { erreur: "Identifiant d'événement invalide." };
      }

      if (identifiants.has(idEvenement)) {
        return {
          erreur: "Un événement ne peut pas être associé deux fois au même personnage."
        };
      }

      const role = evenement.role_even;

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

      identifiants.add(idEvenement);

      associations.push({
        id_even: idEvenement,
        role_even: typeof role === "string"
          ? role.trim() || null
          : null
      });
    }

    return {
      erreur: null,
      evenements: associations
    };
  }

  // Vérifier que les factions appartiennent
  // à l'univers actif du personnage.
  async function verifierFactionsUnivers(
    prisma,
    idUnivers,
    factions
  ) {
    if (!factions || factions.length === 0) return true;

    const identifiants = factions.map(
      (faction) => faction.id_faction
    );

    const factionsTrouvees = await prisma.faction.findMany({
      where: {
        id_faction: { in: identifiants },
        id_univers: idUnivers,
        univers: {
          is: { date_archivage: null }
        }
      },
      select: { id_faction: true }
    });

    return factionsTrouvees.length === identifiants.length;
  }

  // Vérifier que les événements appartiennent
  // à l'univers actif du personnage.
  async function verifierEvenementsUnivers(
    prisma,
    idUnivers,
    evenements
  ) {
    if (!evenements || evenements.length === 0) return true;

    const identifiants = evenements.map(
      (evenement) => evenement.id_even
    );

    const evenementsTrouves = await prisma.evenement.findMany({
      where: {
        id_even: { in: identifiants },
        id_univers: idUnivers,
        univers: {
          is: { date_archivage: null }
        }
      },
      select: { id_even: true }
    });

    return evenementsTrouves.length === identifiants.length;
  }

  // Vérifier la propriété et l'état actif d'un univers.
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
      select: { id_univers: true }
    });
  }

  // Lister les personnages d'un univers accessible.
  async function listerPersonnages(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      // Autoriser le propriétaire ou un visiteur
      // si l'univers est public et actif.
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

          personnage: {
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
          }
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      return res.status(200).json({
        personnages: univers.personnage,
        est_proprietaire:
          univers.id_user === req.session.userId
      });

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

      const [totalPersonnages, personnages] =
        await Promise.all([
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

  // Créer un personnage avec ses factions et événements.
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
        factions,
        evenements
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

      const validationFactions = validerAssociations(factions);

      if (validationFactions.erreur) {
        return res.status(400).json({
          error: validationFactions.erreur
        });
      }

      const validationEvenements =
        validerAssociationsEvenements(evenements);

      if (validationEvenements.erreur) {
        return res.status(400).json({
          error: validationEvenements.erreur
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

      const factionsChoisies = validationFactions.factions ?? [];
      const evenementsChoisis = validationEvenements.evenements ?? [];

      // Sans associations, conserver la création simple.
      if (
        factionsChoisies.length === 0 &&
        evenementsChoisis.length === 0
      ) {
        const personnage = await prisma.personnage.create({
          data: donneesPersonnage,
          select: selectionPersonnage
        });

        return res.status(201).json({ personnage });
      }

      // Vérifier et enregistrer toutes les associations
      // dans une seule transaction.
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
            factionsChoisies
          );

          if (!factionsValides) {
            return {
              statut: 400,
              erreur: "Une ou plusieurs factions sont introuvables dans cet univers."
            };
          }

          const evenementsValides = await verifierEvenementsUnivers(
            tx,
            idUnivers,
            evenementsChoisis
          );

          if (!evenementsValides) {
            return {
              statut: 400,
              erreur: "Un ou plusieurs événements sont introuvables dans cet univers."
            };
          }

          const personnage = await tx.personnage.create({
            data: donneesPersonnage,
            select: selectionPersonnage
          });

          if (factionsChoisies.length > 0) {
            await tx.pers_faction.createMany({
              data: factionsChoisies.map((faction) => ({
                id_pers: personnage.id_pers,
                id_faction: faction.id_faction,
                role_faction: faction.role_faction
              }))
            });
          }

          if (evenementsChoisis.length > 0) {
            await tx.pers_evenement.createMany({
              data: evenementsChoisis.map((evenement) => ({
                id_pers: personnage.id_pers,
                id_even: evenement.id_even,
                role_even: evenement.role_even
              }))
            });
          }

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

  // Consulter un personnage d'un univers accessible.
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
              date_archivage: null,

              OR: [
                { id_user: req.session.userId },
                { est_public: true }
              ]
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
              nom_univers: true,
              id_user: true
            }
          }
        }
      });

      if (!personnage) {
        return res.status(404).json({
          error: "Personnage introuvable."
        });
      }

      // Déterminer la propriété sans exposer
      // inutilement l'identifiant du propriétaire.
      const {
        id_user,
        ...informationsUnivers
      } = personnage.univers;

      return res.status(200).json({
        personnage: {
          ...personnage,
          univers: informationsUnivers,
          est_proprietaire:
            id_user === req.session.userId
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Modifier le personnage et les listes d'associations fournies.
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
        "factions",
        "evenements"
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

      for (const champ of ["desc_pers", "hist_pers"]) {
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

      const validationFactions = validerAssociations(
        donnees.factions
      );

      if (validationFactions.erreur) {
        return res.status(400).json({
          error: validationFactions.erreur
        });
      }

      const validationEvenements =
        validerAssociationsEvenements(donnees.evenements);

      if (validationEvenements.erreur) {
        return res.status(400).json({
          error: validationEvenements.erreur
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

      const factionsChoisies = validationFactions.factions;
      const evenementsChoisis = validationEvenements.evenements;

      // Aucune liste fournie :
      // modifier uniquement les champs du personnage.
      if (
        factionsChoisies === undefined &&
        evenementsChoisis === undefined
      ) {
        if (Object.keys(modifications).length === 0) {
          return res.status(400).json({
            error: "Aucune modification fournie."
          });
        }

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

      // Une ou deux listes ont été fournies :
      // enregistrer les changements dans une transaction.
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

          if (factionsChoisies !== undefined) {
            const factionsValides = await verifierFactionsUnivers(
              tx,
              personnage.id_univers,
              factionsChoisies
            );

            if (!factionsValides) {
              return {
                statut: 400,
                erreur: "Une ou plusieurs factions sont introuvables dans cet univers."
              };
            }
          }

          if (evenementsChoisis !== undefined) {
            const evenementsValides = await verifierEvenementsUnivers(
              tx,
              personnage.id_univers,
              evenementsChoisis
            );

            if (!evenementsValides) {
              return {
                statut: 400,
                erreur: "Un ou plusieurs événements sont introuvables dans cet univers."
              };
            }
          }

          if (Object.keys(modifications).length > 0) {
            const miseAJour =
              await tx.personnage.updateMany({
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

          // Synchroniser les factions uniquement si la
          // propriété factions est présente.
          if (factionsChoisies !== undefined) {
            await tx.pers_faction.deleteMany({
              where: { id_pers: idPersonnage }
            });

            if (factionsChoisies.length > 0) {
              await tx.pers_faction.createMany({
                data: factionsChoisies.map((faction) => ({
                  id_pers: idPersonnage,
                  id_faction: faction.id_faction,
                  role_faction: faction.role_faction
                }))
              });
            }
          }

          // Synchroniser les événements uniquement si la
          // propriété evenements est présente.
          if (evenementsChoisis !== undefined) {
            await tx.pers_evenement.deleteMany({
              where: { id_pers: idPersonnage }
            });

            if (evenementsChoisis.length > 0) {
              await tx.pers_evenement.createMany({
                data: evenementsChoisis.map((evenement) => ({
                  id_pers: idPersonnage,
                  id_even: evenement.id_even,
                  role_even: evenement.role_even
                }))
              });
            }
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

  // Supprimer définitivement un personnage.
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
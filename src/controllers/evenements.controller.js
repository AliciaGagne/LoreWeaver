export function createEvenementsHandlers({ getPrisma }) {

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

  function validerLieuOptionnel(valeur) {
    if (valeur === undefined || valeur === null || valeur === "") {
      return { valide: true, id: null };
    }

    const id = identifiantValide(valeur);

    return id !== null
      ? { valide: true, id }
      : { valide: false, id: null };
  }

  // Valider les personnages associés et leurs rôles.
  // La propriété personnages est facultative.
  function validerPersonnages(personnages) {
    if (personnages === undefined) {
      return { valide: true, personnages: undefined };
    }

    if (!Array.isArray(personnages)) {
      return {
        valide: false,
        erreur: "Les personnages doivent être fournis sous forme de liste."
      };
    }

    const ids = new Set();
    const resultat = [];

    for (const element of personnages) {
      if (
        !element ||
        typeof element !== "object" ||
        Array.isArray(element)
      ) {
        return {
          valide: false,
          erreur: "Association de personnage invalide."
        };
      }

      const id = identifiantValide(element.id_pers);

      if (id === null) {
        return {
          valide: false,
          erreur: "Identifiant de personnage invalide."
        };
      }

      if (ids.has(id)) {
        return {
          valide: false,
          erreur: "Un personnage ne peut pas être associé deux fois au même événement."
        };
      }

      const role = element.role_even;

      if (
        role !== undefined &&
        role !== null &&
        (
          typeof role !== "string" ||
          role.trim().length > 100
        )
      ) {
        return {
          valide: false,
          erreur: "Le rôle doit être du texte de 100 caractères maximum."
        };
      }

      ids.add(id);

      resultat.push({
        id_pers: id,
        role_even: typeof role === "string"
          ? role.trim() || null
          : null
      });
    }

    return {
      valide: true,
      personnages: resultat
    };
  }

  // Vérifier que tous les personnages sélectionnés
  // appartiennent au même univers que l'événement.
  async function personnagesAutorises(
    prisma,
    personnages,
    idUnivers
  ) {
    if (!personnages || personnages.length === 0) {
      return true;
    }

    const ids = personnages.map(
      (element) => element.id_pers
    );

    const nombre = await prisma.personnage.count({
      where: {
        id_pers: { in: ids },
        id_univers: idUnivers
      }
    });

    return nombre === ids.length;
  }

  // Convertir une liste en données pour pers_evenement.
  function donneesAssociations(personnages, idEven) {
    return personnages.map((element) => ({
      id_even: idEven,
      id_pers: element.id_pers,
      role_even: element.role_even
    }));
  }

  // Vérifier qu'un univers appartient à l'utilisateur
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

  // Vérifier qu'un lieu appartient au même univers.
  async function lieuAutorise(prisma, idLieu, idUnivers) {
    if (idLieu === null) return true;

    const lieu = await prisma.lieu.findFirst({
      where: {
        id_lieu: idLieu,
        id_univers: idUnivers
      },
      select: {
        id_lieu: true
      }
    });

    return lieu !== null;
  }

  // Lister les événements d'un univers accessible.
  async function listerEvenements(req, res, next) {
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

          evenement: {
            orderBy: [
              { id_univers: "asc" },
              { ordre_chrono: "asc" },
              { id_even: "asc" }
            ],

            select: {
              id_even: true,
              id_univers: true,
              id_lieu: true,
              nom_even: true,
              desc_even: true,
              hist_even: true,
              date_fictive: true,
              ordre_chrono: true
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
        evenements: univers.evenement,
        est_proprietaire:
          univers.id_user === req.session.userId
      });

    } catch (error) {
      next(error);
    }
  }

  // Lister tous les événements avec pagination.
  async function listerTousEvenements(req, res, next) {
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

      const [totalEvenements, evenements] =
        await Promise.all([
          prisma.evenement.count({ where }),

          prisma.evenement.findMany({
            where,
            select: {
              id_even: true,
              nom_even: true,
              date_fictive: true,
              ordre_chrono: true,
              lieu: {
                select: {
                  id_lieu: true,
                  nom_lieu: true
                }
              },
              univers: {
                select: {
                  id_univers: true,
                  nom_univers: true
                }
              }
            },
            orderBy: [
              { ordre_chrono: "asc" },
              { id_even: "desc" }
            ],
            skip: (page - 1) * taillePage,
            take: taillePage + 1
          })
        ]);

      const pageSuivante =
        evenements.length > taillePage;

      const totalPages = Math.max(
        1,
        Math.ceil(totalEvenements / taillePage)
      );

      return res.status(200).json({
        evenements: evenements.slice(0, taillePage),
        page,
        totalPages,
        pageSuivante
      });

    } catch (error) {
      next(error);
    }
  }

  // Créer un événement et, facultativement,
  // ses associations avec des personnages.
  async function creerEvenement(req, res, next) {
    try {
      const idUnivers = identifiantValide(req.params.id);

      if (idUnivers === null) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const {
        nom_even,
        desc_even,
        hist_even,
        date_fictive,
        ordre_chrono,
        id_lieu,
        personnages
      } = req.body ?? {};

      if (
        typeof nom_even !== "string" ||
        nom_even.trim().length === 0 ||
        nom_even.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom de l'événement doit contenir entre 1 et 150 caractères."
        });
      }

      for (const valeur of [desc_even, hist_even]) {
        if (!validerTexteOptionnel(valeur)) {
          return res.status(400).json({
            error: "La description et l'histoire doivent être du texte."
          });
        }
      }

      if (
        !validerTexteOptionnel(date_fictive) ||
        (
          typeof date_fictive === "string" &&
          date_fictive.length > 100
        )
      ) {
        return res.status(400).json({
          error: "La date fictive doit contenir au maximum 100 caractères."
        });
      }

      if (
        ordre_chrono !== undefined &&
        ordre_chrono !== null &&
        !Number.isSafeInteger(ordre_chrono)
      ) {
        return res.status(400).json({
          error: "L'ordre chronologique doit être un nombre entier."
        });
      }

      const lieu = validerLieuOptionnel(id_lieu);

      if (!lieu.valide) {
        return res.status(400).json({
          error: "Identifiant de lieu invalide."
        });
      }

      const validation = validerPersonnages(personnages);

      if (!validation.valide) {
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

      const lieuExiste = await lieuAutorise(
        prisma,
        lieu.id,
        idUnivers
      );

      if (!lieuExiste) {
        return res.status(400).json({
          error: "Le lieu sélectionné n'appartient pas à cet univers."
        });
      }

      const personnagesExistent = await personnagesAutorises(
        prisma,
        validation.personnages,
        idUnivers
      );

      if (!personnagesExistent) {
        return res.status(400).json({
          error: "Tous les personnages doivent appartenir à l'univers de l'événement."
        });
      }

      const donneesEvenement = {
        id_univers: idUnivers,
        id_lieu: lieu.id,
        nom_even: nom_even.trim(),
        desc_even: desc_even?.trim() ?? null,
        hist_even: hist_even?.trim() ?? null,
        date_fictive: date_fictive?.trim() || null,
        ordre_chrono: ordre_chrono ?? null
      };

      const selectionEvenement = {
        id_even: true,
        id_univers: true,
        id_lieu: true,
        nom_even: true,
        desc_even: true,
        hist_even: true,
        date_fictive: true,
        ordre_chrono: true
      };

      let evenement;

      if (
        validation.personnages &&
        validation.personnages.length > 0
      ) {
        // La création et les associations forment
        // une seule transaction.
        evenement = await prisma.$transaction(
          async (tx) => {
            const creation = await tx.evenement.create({
              data: donneesEvenement,
              select: selectionEvenement
            });

            await tx.pers_evenement.createMany({
              data: donneesAssociations(
                validation.personnages,
                creation.id_even
              )
            });

            return creation;
          }
        );

      } else {
        evenement = await prisma.evenement.create({
          data: donneesEvenement,
          select: selectionEvenement
        });
      }

      return res.status(201).json({ evenement });

    } catch (error) {
      next(error);
    }
  }

  // Consulter un événement d'un univers accessible.
  async function consulterEvenement(req, res, next) {
    try {
      const idEven = identifiantValide(
        req.params.idEven
      );

      if (idEven === null) {
        return res.status(400).json({
          error: "Identifiant d'événement invalide."
        });
      }

      const prisma = await getPrisma();

      const evenement = await prisma.evenement.findFirst({
        where: {
          id_even: idEven,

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
          id_even: true,
          id_univers: true,
          id_lieu: true,
          nom_even: true,
          desc_even: true,
          hist_even: true,
          date_fictive: true,
          ordre_chrono: true,

          lieu: {
            select: {
              id_lieu: true,
              id_univers: true,
              nom_lieu: true
            }
          },

          univers: {
            select: {
              id_univers: true,
              nom_univers: true,
              id_user: true
            }
          }
        }
      });

      if (!evenement) {
        return res.status(404).json({
          error: "Événement introuvable."
        });
      }

      const {
        id_user,
        ...informationsUnivers
      } = evenement.univers;

      // Ne retourner le lieu que s'il appartient
      // au même univers que l'événement.
      const lieuAccessible =
        evenement.lieu &&
        evenement.lieu.id_univers === evenement.id_univers
          ? {
              id_lieu: evenement.lieu.id_lieu,
              nom_lieu: evenement.lieu.nom_lieu
            }
          : null;

      return res.status(200).json({
        evenement: {
          ...evenement,
          id_lieu: lieuAccessible?.id_lieu ?? null,
          lieu: lieuAccessible,
          univers: informationsUnivers,
          est_proprietaire:
            id_user === req.session.userId
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Modifier un événement et, si demandées, remplacer ses associations avec des personnages.
  async function modifierEvenement(req, res, next) {
    try {
      const idEven = identifiantValide(req.params.idEven);

      if (idEven === null) {
        return res.status(400).json({
          error: "Identifiant d'événement invalide."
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
        "nom_even",
        "desc_even",
        "hist_even",
        "date_fictive",
        "ordre_chrono",
        "id_lieu",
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

      const validation = validerPersonnages(
        donnees.personnages
      );

      if (!validation.valide) {
        return res.status(400).json({
          error: validation.erreur
        });
      }

      const modifications = {};

      if ("nom_even" in donnees) {
        if (
          typeof donnees.nom_even !== "string" ||
          donnees.nom_even.trim().length === 0 ||
          donnees.nom_even.trim().length > 150
        ) {
          return res.status(400).json({
            error: "Le nom doit contenir entre 1 et 150 caractères."
          });
        }

        modifications.nom_even = donnees.nom_even.trim();
      }

      for (const champ of ["desc_even", "hist_even"]) {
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

      if ("date_fictive" in donnees) {
        const valeur = donnees.date_fictive;

        if (
          !validerTexteOptionnel(valeur) ||
          (
            typeof valeur === "string" &&
            valeur.length > 100
          )
        ) {
          return res.status(400).json({
            error: "La date fictive doit contenir au maximum 100 caractères."
          });
        }

        modifications.date_fictive =
          valeur?.trim() || null;
      }

      if ("ordre_chrono" in donnees) {
        const valeur = donnees.ordre_chrono;

        if (
          valeur !== null &&
          !Number.isSafeInteger(valeur)
        ) {
          return res.status(400).json({
            error: "L'ordre chronologique doit être un nombre entier."
          });
        }

        modifications.ordre_chrono = valeur;
      }

      const prisma = await getPrisma();

      const evenement = await prisma.evenement.findFirst({
        where: {
          id_even: idEven,
          univers: {
            is: {
              id_user: req.session.userId,
              date_archivage: null
            }
          }
        },
        select: {
          id_univers: true
        }
      });

      if (!evenement) {
        return res.status(404).json({
          error: "Événement introuvable."
        });
      }

      if ("id_lieu" in donnees) {
        const lieu = validerLieuOptionnel(
          donnees.id_lieu
        );

        if (!lieu.valide) {
          return res.status(400).json({
            error: "Identifiant de lieu invalide."
          });
        }

        const lieuExiste = await lieuAutorise(
          prisma,
          lieu.id,
          evenement.id_univers
        );

        if (!lieuExiste) {
          return res.status(400).json({
            error: "Le lieu sélectionné n'appartient pas à cet univers."
          });
        }

        modifications.id_lieu = lieu.id;
      }

      const personnagesExistent = await personnagesAutorises(
        prisma,
        validation.personnages,
        evenement.id_univers
      );

      if (!personnagesExistent) {
        return res.status(400).json({
          error: "Tous les personnages doivent appartenir à l'univers de l'événement."
        });
      }

      const whereEvenement = {
        id_even: idEven,
        univers: {
          is: {
            id_user: req.session.userId,
            date_archivage: null
          }
        }
      };

      // Ne pas toucher aux associations si la
      // propriété personnages n'est pas fournie.
      if (validation.personnages === undefined) {
        if (Object.keys(modifications).length === 0) {
          return res.status(400).json({
            error: "Aucune modification fournie."
          });
        }

        const resultat = await prisma.evenement.updateMany({
          where: whereEvenement,
          data: modifications
        });

        if (resultat.count === 0) {
          return res.status(404).json({
            error: "Événement introuvable."
          });
        }

      } else {
        // Remplacer les associations dans une transaction.
        // [] signifie retirer toutes les associations.
        const resultat = await prisma.$transaction(
          async (tx) => {
            let nombreEvenements = 1;

            if (Object.keys(modifications).length > 0) {
              const modification =
                await tx.evenement.updateMany({
                  where: whereEvenement,
                  data: modifications
                });

              nombreEvenements = modification.count;

            } else {
              // Confirmer que l'événement est encore
              // accessible avant de modifier ses liens.
              const existant = await tx.evenement.findFirst({
                where: whereEvenement,
                select: { id_even: true }
              });

              nombreEvenements = existant ? 1 : 0;
            }

            if (nombreEvenements === 0) {
              return { count: 0 };
            }

            await tx.pers_evenement.deleteMany({
              where: { id_even: idEven }
            });

            if (validation.personnages.length > 0) {
              await tx.pers_evenement.createMany({
                data: donneesAssociations(
                  validation.personnages,
                  idEven
                )
              });
            }

            return { count: nombreEvenements };
          }
        );

        if (resultat.count === 0) {
          return res.status(404).json({
            error: "Événement introuvable."
          });
        }
      }

      return res.status(200).json({
        message: "Événement modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer définitivement un événement.
  // Les associations sont supprimées en cascade.
  async function supprimerEvenement(req, res, next) {
    try {
      const idEven = identifiantValide(req.params.idEven);

      if (idEven === null) {
        return res.status(400).json({
          error: "Identifiant d'événement invalide."
        });
      }

      const prisma = await getPrisma();

      const resultat = await prisma.evenement.deleteMany({
        where: {
          id_even: idEven,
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
          error: "Événement introuvable."
        });
      }

      return res.status(200).json({
        message: "Événement supprimé avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerEvenements,
    listerTousEvenements,
    creerEvenement,
    consulterEvenement,
    modifierEvenement,
    supprimerEvenement
  };
}
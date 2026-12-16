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

  // Vérifier qu'un univers appartient à l'utilisateur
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

  // Vérifier qu'un lieu appartient au même univers
  // que l'événement.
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

  async function listerEvenements(req, res, next) {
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

      const evenements = await prisma.evenement.findMany({
        where: {
          id_univers: idUnivers
        },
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
      });

      return res.status(200).json({ evenements });

    } catch (error) {
      next(error);
    }
  }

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

      // Conserver les memes filtres pour le comptage
      // et la recuperation des evenements.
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

      // Compter les evenements et recuperer la page demandee.
      const [totalEvenements, evenements] = await Promise.all([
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

      const pageSuivante = evenements.length > taillePage;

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
        id_lieu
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
        (typeof date_fictive === "string" &&
          date_fictive.length > 100)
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

      const evenement = await prisma.evenement.create({
        data: {
          id_univers: idUnivers,
          id_lieu: lieu.id,
          nom_even: nom_even.trim(),
          desc_even: desc_even?.trim() ?? null,
          hist_even: hist_even?.trim() ?? null,
          date_fictive: date_fictive?.trim() || null,
          ordre_chrono: ordre_chrono ?? null
        },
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
      });

      return res.status(201).json({ evenement });

    } catch (error) {
      next(error);
    }
  }

  async function consulterEvenement(req, res, next) {
    try {
      const idEven = identifiantValide(req.params.idEven);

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
              id_user: req.session.userId,
              date_archivage: null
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
              nom_lieu: true
            }
          },
          univers: {
            select: {
              id_univers: true,
              nom_univers: true
            }
          }
        }
      });

      if (!evenement) {
        return res.status(404).json({
          error: "Événement introuvable."
        });
      }

      return res.status(200).json({ evenement });

    } catch (error) {
      next(error);
    }
  }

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
        "id_lieu"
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

          modifications[champ] = donnees[champ]?.trim() ?? null;
        }
      }

      if ("date_fictive" in donnees) {
        const valeur = donnees.date_fictive;

        if (
          !validerTexteOptionnel(valeur) ||
          (typeof valeur === "string" && valeur.length > 100)
        ) {
          return res.status(400).json({
            error: "La date fictive doit contenir au maximum 100 caractères."
          });
        }

        modifications.date_fictive = valeur?.trim() || null;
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
        const lieu = validerLieuOptionnel(donnees.id_lieu);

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

      const resultat = await prisma.evenement.updateMany({
        where: {
          id_even: idEven,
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
          error: "Événement introuvable."
        });
      }

      return res.status(200).json({
        message: "Événement modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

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
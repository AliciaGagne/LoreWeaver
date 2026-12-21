export function createPersEvenementsHandlers({ getPrisma }) {

  // Vérifier qu'un identifiant est un entier positif.
  function identifiantValide(valeur) {
    const id = Number(valeur);

    return Number.isSafeInteger(id) && id > 0
      ? id
      : null;
  }

  // Vérifier que le rôle est facultatif et valide.
  function validerRole(valeur) {
    return (
      valeur === undefined ||
      valeur === null ||
      (
        typeof valeur === "string" &&
        valeur.trim().length <= 100
      )
    );
  }

  // Transformer un rôle vide en null.
  function normaliserRole(valeur) {
    return typeof valeur === "string"
      ? valeur.trim() || null
      : null;
  }

  // Vérifier que le personnage et l'événement sont
  // accessibles et appartiennent au même univers actif.
  async function verifierAssociation(
    prisma,
    idPersonnage,
    idEvenement,
    idUser
  ) {
    const [personnage, evenement] = await Promise.all([
      prisma.personnage.findFirst({
        where: {
          id_pers: idPersonnage,
          univers: {
            is: {
              id_user: idUser,
              date_archivage: null
            }
          }
        },
        select: {
          id_univers: true
        }
      }),

      prisma.evenement.findFirst({
        where: {
          id_even: idEvenement,
          univers: {
            is: {
              id_user: idUser,
              date_archivage: null
            }
          }
        },
        select: {
          id_univers: true
        }
      })
    ]);

    if (!personnage || !evenement) {
      return {
        statut: 404,
        erreur: "Personnage ou événement introuvable."
      };
    }

    if (personnage.id_univers !== evenement.id_univers) {
      return {
        statut: 400,
        erreur: "Le personnage et l'événement doivent appartenir au même univers."
      };
    }

    return {
      statut: 200,
      erreur: null
    };
  }

  // Lister les personnages associés à un événement accessible.
  async function listerPersonnagesEvenement(req, res, next) {
    try {
      const idEvenement = identifiantValide(
        req.params.idEvenement
      );

      if (idEvenement === null) {
        return res.status(400).json({
          error: "Identifiant d'événement invalide."
        });
      }

      const prisma = await getPrisma();

      const filtreUnivers = {
        date_archivage: null,
        OR: [
          { id_user: req.session.userId },
          { est_public: true }
        ]
      };

      const evenement = await prisma.evenement.findFirst({
        where: {
          id_even: idEvenement,
          univers: {
            is: filtreUnivers
          }
        },
        select: {
          id_even: true,
          id_univers: true
        }
      });

      if (!evenement) {
        return res.status(404).json({
          error: "Événement introuvable."
        });
      }

      const associations = await prisma.pers_evenement.findMany({
        where: {
          id_even: idEvenement,

          evenement: {
            is: {
              id_univers: evenement.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          },

          personnage: {
            is: {
              id_univers: evenement.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          }
        },

        select: {
          id_pers: true,
          id_even: true,
          role_even: true,

          personnage: {
            select: {
              nom_pers: true
            }
          }
        },

        orderBy: {
          personnage: {
            nom_pers: "asc"
          }
        }
      });

      return res.status(200).json({ associations });

    } catch (error) {
      next(error);
    }
  }

  // Lister les événements associés à un personnage accessible.
  async function listerEvenementsPersonnage(req, res, next) {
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

      const filtreUnivers = {
        date_archivage: null,
        OR: [
          { id_user: req.session.userId },
          { est_public: true }
        ]
      };

      const personnage = await prisma.personnage.findFirst({
        where: {
          id_pers: idPersonnage,
          univers: {
            is: filtreUnivers
          }
        },
        select: {
          id_pers: true,
          id_univers: true
        }
      });

      if (!personnage) {
        return res.status(404).json({
          error: "Personnage introuvable."
        });
      }

      const associations = await prisma.pers_evenement.findMany({
        where: {
          id_pers: idPersonnage,

          personnage: {
            is: {
              id_univers: personnage.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          },

          evenement: {
            is: {
              id_univers: personnage.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          }
        },

        select: {
          id_pers: true,
          id_even: true,
          role_even: true,

          evenement: {
            select: {
              nom_even: true
            }
          }
        },

        orderBy: {
          evenement: {
            nom_even: "asc"
          }
        }
      });

      return res.status(200).json({ associations });

    } catch (error) {
      next(error);
    }
  }

  // Associer un personnage existant à un événement existant.
  async function creerAssociation(req, res, next) {
    try {
      const {
        id_pers,
        id_even,
        role_even
      } = req.body ?? {};

      const idPersonnage = identifiantValide(id_pers);
      const idEvenement = identifiantValide(id_even);

      if (idPersonnage === null || idEvenement === null) {
        return res.status(400).json({
          error: "Identifiant de personnage ou d'événement invalide."
        });
      }

      if (!validerRole(role_even)) {
        return res.status(400).json({
          error: "Le rôle doit être du texte de 100 caractères maximum."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idEvenement,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      try {
        const association = await prisma.pers_evenement.create({
          data: {
            id_pers: idPersonnage,
            id_even: idEvenement,
            role_even: normaliserRole(role_even)
          }
        });

        return res.status(201).json({ association });

      } catch (error) {
        // Prisma P2002 : contrainte d'unicité.
        if (error.code === "P2002") {
          return res.status(409).json({
            error: "Ce personnage est déjà associé à cet événement."
          });
        }

        throw error;
      }

    } catch (error) {
      next(error);
    }
  }

  // Modifier le rôle d'un personnage dans un événement.
  async function modifierAssociation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );

      const idEvenement = identifiantValide(
        req.params.idEvenement
      );

      if (idPersonnage === null || idEvenement === null) {
        return res.status(400).json({
          error: "Identifiant de personnage ou d'événement invalide."
        });
      }

      const donnees = req.body;

      if (
        !donnees ||
        typeof donnees !== "object" ||
        Array.isArray(donnees) ||
        !Object.prototype.hasOwnProperty.call(
          donnees,
          "role_even"
        ) ||
        Object.keys(donnees).some(
          (champ) => champ !== "role_even"
        )
      ) {
        return res.status(400).json({
          error: "Seul le rôle de l'association peut être modifié."
        });
      }

      if (!validerRole(donnees.role_even)) {
        return res.status(400).json({
          error: "Le rôle doit être du texte de 100 caractères maximum."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idEvenement,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      const resultat = await prisma.pers_evenement.updateMany({
        where: {
          id_pers: idPersonnage,
          id_even: idEvenement
        },
        data: {
          role_even: normaliserRole(donnees.role_even)
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Association introuvable."
        });
      }

      return res.status(200).json({
        message: "Rôle dans l'événement modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer une association sans supprimer les entités.
  async function supprimerAssociation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );

      const idEvenement = identifiantValide(
        req.params.idEvenement
      );

      if (idPersonnage === null || idEvenement === null) {
        return res.status(400).json({
          error: "Identifiant de personnage ou d'événement invalide."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idEvenement,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      const resultat = await prisma.pers_evenement.deleteMany({
        where: {
          id_pers: idPersonnage,
          id_even: idEvenement
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Association introuvable."
        });
      }

      return res.status(200).json({
        message: "Association supprimée avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerPersonnagesEvenement,
    listerEvenementsPersonnage,
    creerAssociation,
    modifierAssociation,
    supprimerAssociation
  };
}
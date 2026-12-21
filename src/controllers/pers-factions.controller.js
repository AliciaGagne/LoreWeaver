export function createPersFactionsHandlers({ getPrisma }) {
  function identifiantValide(valeur) {
    const id = Number(valeur);

    return Number.isSafeInteger(id) && id > 0
      ? id
      : null;
  }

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

  function normaliserRole(valeur) {
    return typeof valeur === "string"
      ? valeur.trim() || null
      : null;
  }

  // Vérifier l'accès à la faction et au personnage.
  async function verifierAssociation(
    prisma,
    idPersonnage,
    idFaction,
    idUser
  ) {
    const [personnage, faction] = await Promise.all([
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
        select: { id_univers: true }
      }),

      prisma.faction.findFirst({
        where: {
          id_faction: idFaction,
          univers: {
            is: {
              id_user: idUser,
              date_archivage: null
            }
          }
        },
        select: { id_univers: true }
      })
    ]);

    if (!personnage || !faction) {
      return {
        erreur: "Personnage ou faction introuvable.",
        statut: 404
      };
    }

    if (personnage.id_univers !== faction.id_univers) {
      return {
        erreur: "Le personnage et la faction doivent appartenir au même univers.",
        statut: 400
      };
    }

    return { erreur: null };
  }

  // Consulter les personnages d'une faction accessible.
  async function listerMembresFaction(req, res, next) {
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

      const filtreUnivers = {
        date_archivage: null,
        OR: [
          { id_user: req.session.userId },
          { est_public: true }
        ]
      };

      const faction = await prisma.faction.findFirst({
        where: {
          id_faction: idFaction,
          univers: {
            is: filtreUnivers
          }
        },
        select: {
          id_faction: true,
          id_univers: true
        }
      });

      if (!faction) {
        return res.status(404).json({
          error: "Faction introuvable."
        });
      }

      const associations = await prisma.pers_faction.findMany({
        where: {
          id_faction: idFaction,

          faction: {
            is: {
              id_univers: faction.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          },

          personnage: {
            is: {
              id_univers: faction.id_univers,
              univers: {
                is: filtreUnivers
              }
            }
          }
        },

        select: {
          id_pers: true,
          id_faction: true,
          role_faction: true,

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

  // Consulter les factions d'un personnage accessible.
  async function listerFactionsPersonnage(req, res, next) {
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

      const associations = await prisma.pers_faction.findMany({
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

          faction: {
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
          id_faction: true,
          role_faction: true,

          faction: {
            select: {
              nom_faction: true
            }
          }
        },

        orderBy: {
          faction: {
            nom_faction: "asc"
          }
        }
      });

      return res.status(200).json({ associations });

    } catch (error) {
      next(error);
    }
  }

  // Associer un personnage à une faction.
  async function creerAssociation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.body?.id_pers
      );

      const idFaction = identifiantValide(
        req.body?.id_faction
      );

      const role = req.body?.role_faction;

      if (
        idPersonnage === null ||
        idFaction === null ||
        !validerRole(role)
      ) {
        return res.status(400).json({
          error: "Données d'association invalides."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idFaction,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      try {
        const association = await prisma.pers_faction.create({
          data: {
            id_pers: idPersonnage,
            id_faction: idFaction,
            role_faction: normaliserRole(role)
          }
        });

        return res.status(201).json({ association });

      } catch (error) {
        if (error.code === "P2002") {
          return res.status(409).json({
            error: "Ce personnage appartient déjà à cette faction."
          });
        }

        throw error;
      }

    } catch (error) {
      next(error);
    }
  }

  // Modifier le rôle dans une faction.
  async function modifierAssociation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );
      const idFaction = identifiantValide(
        req.params.idFaction
      );

      if (
        idPersonnage === null ||
        idFaction === null ||
        !req.body ||
        !Object.hasOwn(req.body, "role_faction") ||
        !validerRole(req.body.role_faction)
      ) {
        return res.status(400).json({
          error: "Données de modification invalides."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idFaction,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      const resultat = await prisma.pers_faction.updateMany({
        where: {
          id_pers: idPersonnage,
          id_faction: idFaction
        },
        data: {
          role_faction: normaliserRole(req.body.role_faction)
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({
          error: "Association introuvable."
        });
      }

      return res.status(200).json({
        message: "Rôle modifié avec succès."
      });

    } catch (error) {
      next(error);
    }
  }

  // Retirer un personnage d'une faction.
  async function supprimerAssociation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(
        req.params.idPersonnage
      );
      const idFaction = identifiantValide(
        req.params.idFaction
      );

      if (
        idPersonnage === null ||
        idFaction === null
      ) {
        return res.status(400).json({
          error: "Identifiants invalides."
        });
      }

      const prisma = await getPrisma();

      const verification = await verifierAssociation(
        prisma,
        idPersonnage,
        idFaction,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      const resultat = await prisma.pers_faction.deleteMany({
        where: {
          id_pers: idPersonnage,
          id_faction: idFaction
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
    listerMembresFaction,
    listerFactionsPersonnage,
    creerAssociation,
    modifierAssociation,
    supprimerAssociation
  };
}

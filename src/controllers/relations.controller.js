export function createRelationsHandlers({ getPrisma }) {
  function identifiantValide(valeur) {
    if (
      typeof valeur !== "number" &&
      (typeof valeur !== "string" || !/^\d+$/.test(valeur))
    ) {
      return null;
    }

    const id = Number(valeur);

    return Number.isSafeInteger(id) && id > 0 && id <= 2147483647
      ? id
      : null;
  }

  function filtrePersonnageAccessible(idUser, idUnivers) {
    return {
      ...(idUnivers === undefined ? {} : { id_univers: idUnivers }),
      univers: {
        is: {
          id_user: idUser,
          date_archivage: null
        }
      }
    };
  }

  async function trouverPersonnage(prisma, idPersonnage, idUser) {
    return prisma.personnage.findFirst({
      where: {
        id_pers: idPersonnage,
        ...filtrePersonnageAccessible(idUser)
      },
      select: { id_univers: true }
    });
  }

  // Filtre réservé à la consultation des personnages.
  function filtrePersonnageConsultable(idUser, idUnivers) {
    return {
        ...(idUnivers === undefined
        ? {}
        : { id_univers: idUnivers }),

        univers: {
        is: {
            date_archivage: null,

            OR: [
            { id_user: idUser },
            { est_public: true }
            ]
        }
        }
    };
  }

  // Vérifier que les deux personnages appartiennent au même univers actif
  async function verifierPersonnages(prisma, idSource, idCible, idUser) {
    const [source, cible] = await Promise.all([
      trouverPersonnage(prisma, idSource, idUser),
      trouverPersonnage(prisma, idCible, idUser)
    ]);

    if (!source || !cible) {
      return {
        statut: 404,
        erreur: "Personnage source ou cible introuvable."
      };
    }

    if (source.id_univers !== cible.id_univers) {
      return {
        statut: 400,
        erreur: "Les personnages doivent appartenir au même univers."
      };
    }

    return { erreur: null };
  }

  // Une relation peut être consultée ou supprimée depuis ses deux extrémités
  function filtreRelationsPersonnage(idPersonnage, idUser, idUnivers) {
    const filtre = filtrePersonnageAccessible(idUser, idUnivers);

    return {
      OR: [
        { id_pers_source: idPersonnage },
        { id_pers_cible: idPersonnage }
      ],
      personnage_relation_id_pers_sourceTopersonnage: { is: filtre },
      personnage_relation_id_pers_cibleTopersonnage: { is: filtre }
    };
  }

  const selectionRelation = {
    id_relation: true,
    id_pers_source: true,
    id_pers_cible: true,
    type_relation: true,
    descr_relation: true,
    personnage_relation_id_pers_sourceTopersonnage: {
      select: { id_pers: true, nom_pers: true }
    },
    personnage_relation_id_pers_cibleTopersonnage: {
      select: { id_pers: true, nom_pers: true }
    }
  };

  // Simplifier les noms des relations Prisma
  function formaterRelation({
    personnage_relation_id_pers_sourceTopersonnage: source,
    personnage_relation_id_pers_cibleTopersonnage: cible,
    ...relation
  }) {
    return { ...relation, source, cible };
  }

  async function creerRelation(req, res, next) {
    try {
      const idSource = identifiantValide(req.params.idPersonnage);
      const idCible = identifiantValide(req.body?.id_pers_cible);
      const type = req.body?.type_relation;
      const description = req.body?.descr_relation;

      if (idSource === null || idCible === null) {
        return res.status(400).json({
          error: "Identifiant de personnage invalide."
        });
      }

      if (idSource === idCible) {
        return res.status(400).json({
          error: "Un personnage ne peut pas être associé à lui-même."
        });
      }

      if (
        typeof type !== "string" ||
        type.trim().length === 0 ||
        type.trim().length > 100
      ) {
        return res.status(400).json({
          error: "Le nom de la relation doit contenir entre 1 et 100 caractères."
        });
      }

      if (description != null && typeof description !== "string") {
        return res.status(400).json({
          error: "La description de la relation doit être du texte."
        });
      }

      const prisma = await getPrisma();
      const verification = await verifierPersonnages(
        prisma,
        idSource,
        idCible,
        req.session.userId
      );

      if (verification.erreur) {
        return res.status(verification.statut).json({
          error: verification.erreur
        });
      }

      try {
        const relation = await prisma.relation.create({
          data: {
            id_pers_source: idSource,
            id_pers_cible: idCible,
            type_relation: type.trim(),
            descr_relation: description?.trim() || null
          },
          select: selectionRelation
        });

        return res.status(201).json({
          relation: formaterRelation(relation)
        });
      } catch (error) {
        // P2002 : l'index unique relation_unique interdit les doublons.
        if (error.code === "P2002") {
          return res.status(409).json({
            error: "Cette relation existe déjà entre ces personnages."
          });
        }

        throw error;
      }
    } catch (error) {
      next(error);
    }
  }

  // Consulter les relations d'un personnage accessible.
  async function listerRelationsPersonnage(req, res, next) {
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
        const idUser = req.session.userId;

        const personnage = await prisma.personnage.findFirst({
        where: {
            id_pers: idPersonnage,
            ...filtrePersonnageConsultable(idUser)
        },

        select: {
            id_univers: true
        }
        });

        if (!personnage) {
        return res.status(404).json({
            error: "Personnage introuvable."
        });
        }

        // Les deux personnages doivent appartenir
        // au même univers accessible.
        const filtre = filtrePersonnageConsultable(
        idUser,
        personnage.id_univers
        );

        const relations = await prisma.relation.findMany({
        where: {
            OR: [
            { id_pers_source: idPersonnage },
            { id_pers_cible: idPersonnage }
            ],

            personnage_relation_id_pers_sourceTopersonnage: {
            is: filtre
            },

            personnage_relation_id_pers_cibleTopersonnage: {
            is: filtre
            }
        },

        select: selectionRelation,

        orderBy: {
            id_relation: "asc"
        }
        });

        return res.status(200).json({
        relations: relations.map(formaterRelation)
        });

    } catch (error) {
        next(error);
    }
  }

  async function supprimerRelation(req, res, next) {
    try {
      const idPersonnage = identifiantValide(req.params.idPersonnage);
      const idRelation = identifiantValide(req.params.idRelation);

      if (idPersonnage === null || idRelation === null) {
        return res.status(400).json({ error: "Identifiant invalide." });
      }

      const prisma = await getPrisma();
      const idUser = req.session.userId;
      const personnage = await trouverPersonnage(prisma, idPersonnage, idUser);

      if (!personnage) {
        return res.status(404).json({ error: "Personnage introuvable." });
      }

      const resultat = await prisma.relation.deleteMany({
        where: {
          id_relation: idRelation,
          ...filtreRelationsPersonnage(idPersonnage, idUser, personnage.id_univers)
        }
      });

      if (resultat.count === 0) {
        return res.status(404).json({ error: "Relation introuvable." });
      }

      return res.status(200).json({
        message: "Relation supprimée avec succès."
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    creerRelation,
    listerRelationsPersonnage,
    supprimerRelation
  };
}
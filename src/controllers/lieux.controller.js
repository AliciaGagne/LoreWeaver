export function createLieuxHandlers({ getPrisma }) {

  // GET /api/univers/:id/lieux
  async function listerLieux(req, res, next) {
    try {
      // 1. Valider l'identifiant de l'univers.
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      const prisma = await getPrisma();

      // 2. Vérifier que l'utilisateur est propriétaire d'un univers actif.
      const univers = await prisma.univers.findFirst({
        where: {
          id_univers: idUnivers,
          id_user: req.session.userId,
          date_archivage: null
        },
        select: {
          id_univers: true
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      // 3. Récupérer les lieux de l'univers.
      const lieux = await prisma.lieu.findMany({
        where: {
          id_univers: idUnivers
        },
        orderBy: {
          nom_lieu: "asc"
        },
        select: {
          id_lieu: true,
          id_univers: true,
          nom_lieu: true,
          desc_lieu: true,
          hist_lieu: true
        }
      });

      // 4. Retourner les résultats.
      return res.status(200).json({ lieux });

    } catch (error) {
      next(error);
    }
  }


  // POST /api/univers/:id/lieux
  async function creerLieu(req, res, next) {
    try {
      // 1. Valider l'identifiant de l'univers.
      const idUnivers = Number(req.params.id);

      if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
        return res.status(400).json({
          error: "Identifiant d'univers invalide."
        });
      }

      // 2. Récupérer les informations du lieu.
      const {
        nom_lieu,
        desc_lieu,
        hist_lieu
      } = req.body ?? {};

      // 3. Valider le nom obligatoire.
      if (
        typeof nom_lieu !== "string" ||
        nom_lieu.trim().length === 0 ||
        nom_lieu.trim().length > 150
      ) {
        return res.status(400).json({
          error: "Le nom du lieu doit contenir entre 1 et 150 caractères."
        });
      }

      // 4. Valider les champs facultatifs.
      for (const valeur of [desc_lieu, hist_lieu]) {
        if (
          valeur !== undefined &&
          valeur !== null &&
          typeof valeur !== "string"
        ) {
          return res.status(400).json({
            error: "La description et l'histoire doivent être du texte."
          });
        }
      }

      const prisma = await getPrisma();

      // 5. Vérifier que l'univers appartient à
      // l'utilisateur et qu'il n'est pas archivé.
      const univers = await prisma.univers.findFirst({
        where: {
          id_univers: idUnivers,
          id_user: req.session.userId,
          date_archivage: null
        },
        select: {
          id_univers: true
        }
      });

      if (!univers) {
        return res.status(404).json({
          error: "Univers introuvable."
        });
      }

      // 6. Créer le lieu dans cet univers.
      const lieu = await prisma.lieu.create({
        data: {
          id_univers: idUnivers,
          nom_lieu: nom_lieu.trim(),
          desc_lieu: desc_lieu?.trim() ?? null,
          hist_lieu: hist_lieu?.trim() ?? null
        },
        select: {
          id_lieu: true,
          id_univers: true,
          nom_lieu: true,
          desc_lieu: true,
          hist_lieu: true
        }
      });

      return res.status(201).json({ lieu });

    } catch (error) {
      next(error);
    }
  }

  return {
    listerLieux,
    creerLieu
  };
}
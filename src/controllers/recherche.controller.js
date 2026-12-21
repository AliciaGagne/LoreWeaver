export function createRechercheHandlers({ getPrisma }) {

  // GET /api/recherche?q=...
  async function rechercher(req, res, next) {
    try {

      // 1. Récupérer le texte recherché.
      const recherche = req.query.q;

      // 2. Valider le texte recherché.
      if (
        typeof recherche !== "string" ||
        recherche.trim().length === 0 ||
        recherche.trim().length > 150
      ) {
        return res.status(400).json({
          error: "La recherche doit contenir entre 1 et 150 caractères."
        });
      }

      const termeRecherche = recherche.trim();

      // 3. Définir les paramètres de recherche.
      const limiteResultats = 20;

      // 4. Construire le filtre de recherche des univers.
      const filtreUnivers = {
        date_archivage: null,

        AND: [
          // Vérifier la visibilité de l'univers.
          {
            OR: [
              { est_public: true },
              { id_user: req.session.userId }
            ]
          },

          // Vérifier la correspondance avec la recherche.
          {
            OR: [
              {
                nom_univers: {
                  contains: termeRecherche,
                  mode: "insensitive"
                }
              },
              {
                desc_univers: {
                  contains: termeRecherche,
                  mode: "insensitive"
                }
              }
            ]
          }
        ]
      };

      // 5. Accéder à Prisma.
      const prisma = await getPrisma();

      // 6. Rechercher les univers.
      const univers = await prisma.univers.findMany({
        where: filtreUnivers,

        select: {
          id_univers: true,
          nom_univers: true,
          desc_univers: true,
          est_public: true,

          utilisateur: {
            select: {
              id_user: true,
              nom_user: true
            }
          }
        },

        orderBy: {
          nom_univers: "asc"
        },

        take: limiteResultats
      });

      // 7. Rechercher les utilisateurs.
      const utilisateurs = await prisma.utilisateur.findMany({
        where: {
          nom_user: {
            contains: termeRecherche,
            mode: "insensitive"
          }
        },

        select: {
          id_user: true,
          nom_user: true
        },

        orderBy: {
          nom_user: "asc"
        },

        take: limiteResultats
      });

      // 8. Retourner les résultats.
      return res.status(200).json({
        univers,
        utilisateurs
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    rechercher
  };
}
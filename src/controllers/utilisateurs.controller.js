export function createUtilisateursHandlers({ getPrisma }) {

  // GET /api/utilisateurs/:idUtilisateur
  async function consulterProfilUtilisateur(req, res, next) {
    try {

      // 1. Récupérer et valider l'identifiant.
      const idUtilisateur = Number(req.params.idUtilisateur);

      if (
        !Number.isInteger(idUtilisateur) ||
        idUtilisateur <= 0 ||
        idUtilisateur > 2147483647
      ) {
        return res.status(400).json({
          error: "Identifiant d'utilisateur invalide."
        });
      }

      // 2. Accéder à Prisma.
      const prisma = await getPrisma();

      // 3. Rechercher l'utilisateur et ses univers publics.
      const utilisateur = await prisma.utilisateur.findUnique({
        where: {
          id_user: idUtilisateur
        },

        select: {
          id_user: true,
          nom_user: true,

          univers: {
            where: {
              est_public: true,
              date_archivage: null
            },

            select: {
              id_univers: true,
              nom_univers: true,
              desc_univers: true,
              est_public: true
            },

            orderBy: {
              nom_univers: "asc"
            }
          }
        }
      });

      // 4. Vérifier que l'utilisateur existe.
      if (!utilisateur) {
        return res.status(404).json({
          error: "Utilisateur introuvable."
        });
      }

      // 5. Séparer le profil de la liste des univers.
      const { univers, ...profil } = utilisateur;

      // 6. Retourner les informations publiques.
      return res.status(200).json({
        utilisateur: profil,
        univers
      });

    } catch (error) {
      next(error);
    }
  }

  return {
    consulterProfilUtilisateur
  };
}
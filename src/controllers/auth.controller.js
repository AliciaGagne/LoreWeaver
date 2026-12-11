export function createRegisterHandler({ prisma, hashPassword }) {
  return async function register(req, res) {
    const { nom_user, email, password } = req.body ?? {};

    // Verification des types
    if (
      typeof nom_user !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        error: "Informations d'inscription invalides."
      });
    }

    const nom = nom_user.trim();
    const courriel = email.trim().toLowerCase();

    // Validation du pseudonyme
    if (!/^[\p{L}\p{N}_-]{3,50}$/u.test(nom)) {
      return res.status(400).json({
        error: "Le pseudonyme doit contenir entre 3 et 50 caractères : lettres, chiffres, tirets ou underscores."
      });
    }

    // Validation de base de l'adresse courriel
    if (
      courriel.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel)
    ) {
      return res.status(400).json({
        error: "Adresse courriel invalide."
      });
    }

    // Politique initiale de mot de passe
    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 1024
    ) {
      return res.status(400).json({
        error: "Le mot de passe doit contenir au moins 8 caractères et ne pas dépasser 1024 octets."
      });
    }

    try {
      // Le mot de passe en clair n'est jamais stocke.
      const mdp_hash = await hashPassword(password);

      const utilisateur = await prisma.utilisateur.create({
        data: {
          nom_user: nom,
          email: courriel,
          mdp_hash
        },
        select: {
          id_user: true,
          nom_user: true,
          email: true
        }
      });

      return res.status(201).json({
        message: "Compte créé avec succès.",
        utilisateur
      });

    } catch (error) {
      // Violation d'un index UNIQUE PostgreSQL.
      if (
        error.code === "P2002" ||
        error.code === "23505" ||
        error.meta?.code === "23505"
      ) {
        return res.status(409).json({
          error: "Ce pseudonyme ou ce courriel est déjà utilisé."
        });
      }

      console.error("Erreur lors de l'inscription :", error);

      return res.status(500).json({
        error: "Une erreur interne est survenue."
      });
    }
  };
}

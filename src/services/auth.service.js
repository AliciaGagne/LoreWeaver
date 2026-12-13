export function createAuthService({ prisma, verifyPassword }) {

  async function verifierIdentifiants(email, password) {

    // Verification initiale des donnees
    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return null;
    }

    const courriel = email.trim().toLowerCase();

    if (
      courriel.length === 0 ||
      courriel.length > 255 ||
      password.length === 0 ||
      Buffer.byteLength(password, "utf8") > 1024
    ) {
      return null;
    }

    // Rechercher l'utilisateur avec Prisma
    const utilisateur = await prisma.utilisateur.findFirst({
      where: {
        email: courriel
      },
      select: {
        id_user: true,
        nom_user: true,
        email: true,
        mdp_hash: true
      }
    });

    // Aucun utilisateur trouve
    if (!utilisateur) {
      return null;
    }

    // Comparer le mot de passe au hash Argon2id
    const motDePasseValide = await verifyPassword(
      utilisateur.mdp_hash,
      password
    );

    if (!motDePasseValide) {
      return null;
    }

    // Ne jamais retourner le hash
    return {
      id_user: utilisateur.id_user,
      nom_user: utilisateur.nom_user,
      email: utilisateur.email
    };
  }

  return { verifierIdentifiants };
}

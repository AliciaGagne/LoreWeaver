/*
- Supprime définitivement un univers archivé.
- Suppression manuelle : fournir idUtilisateur.
- Suppression automatique : fournir dateLimite.
- Retourne true si l'univers a été supprimé, false si aucun univers admissible n'a été trouvé.
 */

export async function supprimerUniversArchive(
  prisma,
  { idUnivers, idUtilisateur, dateLimite }
) {
  if (!Number.isSafeInteger(idUnivers) || idUnivers <= 0) {
    throw new Error("Identifiant d'univers invalide.");
  }

  if (idUtilisateur === undefined && !(dateLimite instanceof Date)) {
    throw new Error("Une condition de suppression est obligatoire.");
  }

  const conditions = {
    id_univers: idUnivers,
    date_archivage: dateLimite instanceof Date
      ? { not: null, lte: dateLimite }
      : { not: null }
  };

  if (idUtilisateur !== undefined) {
    conditions.id_user = idUtilisateur;
  }

  return prisma.$transaction(async (tx) => {
    const univers = await tx.univers.findFirst({
      where: conditions,
      select: { id_univers: true }
    });

    if (!univers) {
      return false;
    }

    // Les relations des tables de liaison utilisent Cascade.
    await tx.evenement.deleteMany({
      where: { id_univers: idUnivers }
    });

    await tx.faction.deleteMany({
      where: { id_univers: idUnivers }
    });

    await tx.lieu.deleteMany({
      where: { id_univers: idUnivers }
    });

    await tx.personnage.deleteMany({
      where: { id_univers: idUnivers }
    });

    // Vérifier à nouveau les conditions au moment
    // de supprimer l'univers.
    const resultat = await tx.univers.deleteMany({
      where: conditions
    });

    if (resultat.count !== 1) {
      throw new Error(
        "La suppression de l'univers n'a pas abouti."
      );
    }

    return true;
  });
}

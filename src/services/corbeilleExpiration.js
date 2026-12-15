const SEPT_JOURS_MS = 7 * 24 * 60 * 60 * 1000;

// Retourne les univers archivés depuis au moins 7 jours.
export async function listerUniversExpires(prisma, maintenant = new Date()) {
  const dateLimite = new Date(
    maintenant.getTime() - SEPT_JOURS_MS
  );

  return prisma.univers.findMany({
    where: {
      date_archivage: {
        not: null,
        lte: dateLimite
      }
    },
    select: {
      id_univers: true,
      nom_univers: true,
      date_archivage: true
    },
    orderBy: {
      date_archivage: "asc"
    }
  });
}

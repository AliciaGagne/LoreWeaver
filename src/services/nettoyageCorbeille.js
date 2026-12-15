import { listerUniversExpires } from "./corbeilleExpiration.js";
import { supprimerUniversArchive } from "./suppressionUnivers.js";

const SEPT_JOURS_MS = 7 * 24 * 60 * 60 * 1000;

export async function nettoyerUniversExpires(
  prisma,
  { maintenant = new Date(), supprimer = false } = {}
) {
  const universExpires = await listerUniversExpires(
    prisma,
    maintenant
  );

  console.log(
    `${universExpires.length} univers expiré(s) trouvé(s).`
  );

  if (!supprimer) {
    console.log("Mode simulation : aucune suppression effectuée.");
    return { trouves: universExpires.length, supprimes: 0 };
  }

  const dateLimite = new Date(
    maintenant.getTime() - SEPT_JOURS_MS
  );

  let nombreSupprimes = 0;

  for (const univers of universExpires) {
    const suppressionEffectuee = await supprimerUniversArchive(
      prisma,
      {
        idUnivers: univers.id_univers,
        dateLimite
      }
    );

    if (suppressionEffectuee) {
      nombreSupprimes++;
    }
  }

  return {
    trouves: universExpires.length,
    supprimes: nombreSupprimes
  };
}
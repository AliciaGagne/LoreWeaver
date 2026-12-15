import "dotenv/config";

import { listerUniversExpires } from "../services/corbeilleExpiration.js";
import { supprimerUniversArchive } from "../services/suppressionUnivers.js";

const SEPT_JOURS_MS = 7 * 24 * 60 * 60 * 1000;

async function nettoyerUniversExpires(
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
    return;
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
      console.log(`Univers ${univers.id_univers} supprimé.`);
    }
  }

  console.log(
    `Nettoyage terminé : ${nombreSupprimes} univers supprimé(s).`
  );
}

async function main() {
  const supprimer = process.env.ACTIVER_NETTOYAGE === "true";

  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  try {
    await nettoyerUniversExpires(prisma, { supprimer });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Erreur lors du nettoyage :", error);
  process.exitCode = 1;
});

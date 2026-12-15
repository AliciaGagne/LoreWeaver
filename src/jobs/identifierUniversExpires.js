import "dotenv/config";

import { listerUniversExpires } from "../services/corbeilleExpiration.js";

async function main() {
  const { default: prisma } = await import("../config/prisma.js");

  try {
    const universExpires = await listerUniversExpires(prisma);

    console.log(
      `${universExpires.length} univers expiré(s) trouvé(s).`
    );

    for (const univers of universExpires) {
      console.log({
        id: univers.id_univers,
        nom: univers.nom_univers,
        archiveLe: univers.date_archivage
      });
    }

    console.log(
      "Mode vérification : aucune suppression effectuée."
    );

  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Erreur pendant la vérification :", error);
  process.exitCode = 1;
});
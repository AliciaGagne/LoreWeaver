import "dotenv/config";

import { nettoyerUniversExpires } from "../services/nettoyageCorbeille.js";

async function main() {
  const supprimer = process.env.ACTIVER_NETTOYAGE === "true";

  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  try {
    const resultat = await nettoyerUniversExpires(prisma, {
      supprimer
    });

    console.log(
      `Nettoyage terminé : ${resultat.supprimes} univers supprimé(s).`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Erreur lors du nettoyage :", error);
  process.exitCode = 1;
});
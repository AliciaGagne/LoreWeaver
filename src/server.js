
import app from "./app.js";
import prisma from "./config/prisma.js";

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Verifier que Prisma peut communiquer avec Neon
    await prisma.$queryRaw`SELECT 1`;

    console.log("Connexion Prisma a PostgreSQL reussie !");

    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(
        `Lore Weaver fonctionne sur le port ${PORT}`
      );
    });

    // Fermer proprement le serveur et Prisma
    async function shutdown() {
      console.log("Arret du serveur...");

      server.close(async () => {
        try {
          await prisma.$disconnect();
        } finally {
          process.exit(0);
        }
      });
    }

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);

  } catch (error) {
    console.error(
      "Erreur de connexion Prisma :",
      error
    );

    await prisma.$disconnect();
    process.exitCode = 1;
  }
}

startServer();

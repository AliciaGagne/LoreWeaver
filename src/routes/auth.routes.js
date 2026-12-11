import { Router } from "express";
import argon2 from "argon2";
import { createRegisterHandler } from "../controllers/auth.controller.js";

const router = Router();

// Desactiver l'inscription si elle n'est pas explicitement autorisee
router.use((req, res, next) => {
  if (process.env.ENABLE_REGISTRATION !== "true") {
    return res.status(503).json({
      error: "L'inscription n'est pas encore disponible."
    });
  }

  next();
});

// Route POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    // Chargement de Prisma au moment de la requete
    const { default: prisma } = await import(
      "../config/prisma.js"
    );

    const register = createRegisterHandler({
      prisma,
      hashPassword: (password) =>
        argon2.hash(password, {
          type: argon2.argon2id
        })
    });

    await register(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
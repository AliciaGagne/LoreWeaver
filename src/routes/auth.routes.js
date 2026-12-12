
import { Router } from "express";
import argon2 from "argon2";

import { authLimiter } from "../middlewares/authLimiter.js";
import { createRegisterHandler } from "../controllers/auth.controller.js";
import { createSessionHandlers } from "../controllers/session.controller.js";

const router = Router();

// Protection temporaire : sessions desactivees en production
function verifierSessionsActivees(req, res, next) {
  if (process.env.ENABLE_AUTH_SESSIONS !== "true") {
    return res.status(503).json({
      error: "L'authentification n'est pas encore disponible."
    });
  }

  next();
}

// Importation differee de Prisma
async function getPrisma() {
  const { default: prisma } = await import(
    "../config/prisma.js"
  );

  return prisma;
}

// Controleurs des sessions
const { login, me, logout } = createSessionHandlers({
  getPrisma,
  verifyPassword: (hash, password) =>
    argon2.verify(hash, password)
});

// POST /api/auth/register
router.post("/register", async (req, res, next) => {

  if (process.env.ENABLE_REGISTRATION !== "true") {
    return res.status(503).json({
      error: "L'inscription n'est pas encore disponible."
    });
  }

  try {
    const prisma = await getPrisma();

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

// POST /api/auth/login
router.post(
    "/login",
    verifierSessionsActivees,
    authLimiter,
    login
);

// GET /api/auth/me
router.get("/me", verifierSessionsActivees, me);

// POST /api/auth/logout
router.post("/logout", verifierSessionsActivees, logout);

export default router;

import { Router } from "express";
import argon2 from "argon2";
import { createRegisterHandler } from "../controllers/auth.controller.js";
import { createAuthService } from "../services/auth.service.js";

const router = Router();

// Protection temporaire pour le développement
function verifierSessionsActivees(req, res, next) {
  if (process.env.ENABLE_AUTH_SESSIONS !== "true") {
    return res.status(503).json({
      error: "L'authentification n'est pas encore disponible."
    });
  }

  next();
}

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

// POST /api/auth/login
router.post (
    "/login",
    verifierSessionsActivees,
    async (req,res, next) => {
        try {
            if (!req.session) {
                return res.status(503).json ({
                    error: "Les sessions ne sont pas configurées."
                });
            }

            const { email, password} = req.body ?? {};

            if (
                typeof email != "string" ||
                typeof password !== "string"
            ) {
                return res.status(400).json({
                    error: "Courriel et mot de passe requis."
                });
            }

            const { default: prisma } = await import (
                "../config/prisma.js"
            );

            const authService = createAuthService({
                prisma,
                verifyPassword: (hash, password) =>
                    argon2.verify(hash, password)
            });

            const utilisateur =
                await authService.verifierIdentifiants(
                    email,
                    password
                );
            
            if (!utilisateur) {
                return res.status(401).json ({
                    error: "Courriel ou mot de passe incorrect."
                });
            }

            //Générer un nouvel identifiant de session
            req.session.regenerate((error) => {
                if (error) {
                    return next(error);
                }

                //Ne conserver que l'identifiant de l'utilisateur.
                req.session.userId = utilisateur.id_user

                //Enregistrer la session avant la réponse HTTP.
                req.session.save((error) => {
                    if (error) {
                        return next(error);
                    }

                    return res.status(200).json ({
                        message: "Connexion réussie",
                        utilisateur
                    });
                });
            });
        }   catch (error) {
            next(error);
        }

    }
);

// GET /api/auth/me
router.get(
    "/me",
    verifierSessionsActivees,
    async (req, res, next) => {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json ({
                error: "Utilisateur non connecté."
            });
        }

        const { default: prisma } = await import (
            "../config/prisma.js"
        );
        
        const utilisateur = await prisma.utilisateur.findUnique({
            where: {
                id_user: req.session.userId
            },
            select: {
                id_user: true,
                nom_user: true,
                email: true
            }
        });

        if (!utilisateur) {
            return res.status(401).json({
                error: "Session invalide."
            });
        }

        return res.status(200).json({ utilisateur });
    } catch(error) {
        next(error);
    }
    }
);

// POST /api/auth/logout
router.post(
  "/logout",
  verifierSessionsActivees,
  (req, res, next) => {
    if (!req.session) {
      return res.status(503).json({
        error: "Les sessions ne sont pas configurées."
      });
    }

    req.session.destroy((error) => {
      if (error) {
        return next(error);
      }

      res.clearCookie("loreweaver.sid", {
        path: "/"
      });

      return res.status(200).json({
        message: "Déconnexion réussie."
      });
    });
  }
);

export default router;
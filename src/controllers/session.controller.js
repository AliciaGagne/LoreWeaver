import { createAuthService } from "../services/auth.service.js";
export function createSessionHandlers({ getPrisma, verifyPassword }) {

    async function login(req, res, next) {
        try {
            if (!req.session) {
                return res.status(503).json({
                    error : "Les sessions ne sont pas configurées."
                });
            }

            const { email, password } = req.body ?? {};

            if (
                typeof email !== "string" ||
                typeof password !== "string"
            ) {
                return res.status(400).json({
                    error: "Courriel et mot de passe requis."
                });
            }

            const prisma = await getPrisma();

            const authService = createAuthService({
                prisma, 
                verifyPassword
            });

            const utilisateur =
                await authService.verifierIdentifiants(email, password);
            
            if (!utilisateur) {
                return res.status(401).json({
                    error: "Courriel ou mot de passe incorrect."
                });
            }

            // Changer l'identifiant de session après connexion
            req.session.regenerate((error) => {
                if (error) return next(error);
                
                req.session.userId = utilisateur.id_user;

                req.session.save((error) => {
                    if (error) return next(error);

                    return res.status(200).json({
                        message: "Connexion réussie.",
                        utilisateur
                    });
                });
            });
        } catch (error) {
            next(error);
        }
    }

    async function me(req, res, next) {
        if(!req.session?.userId) {
            return res.status(401).json({
                error: "Utilisateur non connecté."
            });
        }

        try {
            const prisma = await getPrisma();

            const utilisateur = await prisma.utilisateur.findUnique({
                where : {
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
        } catch (error) {
            next(error);
        }
    }

    function logout(req, res, next) {
        if (!req.session) {
            return res.status(503).json({
                error: "Les sessions ne sont pas configurées."
            });
        }

        req.session.destroy((error) => {
            if (error) return next(error);

            res.clearCookie("loreweaver.sid", {
                path: "/"
            });

            return res.status(200).json({
                message: "Déconnexion réussie."
            });
        });
    }

    return { login, me, logout };
}
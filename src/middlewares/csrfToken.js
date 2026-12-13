import {
    randomBytes,
    timingSafeEqual
} from "node:crypto";
import { type } from "node:os";

const METHODES_PROTEGEES = new Set([
    "POST",
    "PUT",
    "PATCH",
    "DELETE"
]);

// Fournir un jeton lie a la session Express
export function fournirJetonCSRF(req,res, next) {
    if(!req.session) {
        return res.status(503).json({
            error: "Les sessions ne sont pas configurées"
        });
    }

    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }

    // Ne pas mettre le jeton en cache
    res.set("Cache-Control", "no-store")

    req.session.save((error) => {
        if(error) return next(error);

        return res.status(200).json({
            csrfToken: req.session.csrfToken
        });
    });
}

// Verifier le jeton sur les operations sensibles
export function verifierJetonCSRF(req, res, next) {
    if(!METHODES_PROTEGEES.has(req.method)) {
        return next();
    }

    const jetonAttendu = req.session?.csrfToken;
    const jetonRecu = req.get("X-CSRF-Token");

    if (
        typeof jetonAttendu !== "string" ||
        typeof jetonRecu !== "string"
    ) {
        return res.status(403).json({
            error: "Jeton CSRF manquant ou invalide."
        });
    }

    // Les jeton generes contiennent 64 caracteres hexadecimaux
    if(
        !/^[a-f0-9]{64}$/.test(jetonAttendu) ||
        !/^[a-f0-9]{64}$/.test(jetonRecu)
    ) {
        return res.status(403).json({
            error: "JetonCSRF manquant ou invalide."
        });
    }

    const identiques = timingSafeEqual(
        Buffer.from(jetonAttendu, "hex"),
        Buffer.from(jetonRecu, "hex")
    );

    if (!identiques) {
        return res.status(403).json({
            error: "Jeton CSRF manquant ou invalide."
        });
    }

    next();
}
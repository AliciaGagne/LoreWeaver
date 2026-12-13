import { rateLimit } from "express-rate-limit";

export const authLimiter = rateLimit ({
    windowMs: 15 * 60 * 1000,
    limit : 10,
    standardHeaders : "draft-7",
    legacyHeaders : false,
    skipFailedRequests : false,

    message: {
        error: "Trop de tentatives. Réessayez dans 15 minutes."
    }
});
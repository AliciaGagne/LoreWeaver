import "dotenv/config";

import session from "express-session";
import connectPgSimple from "connect-pg-simple";

const PgSession = connectPgSimple(session);

export function creerMiddlewareSession() {
  const secret = process.env.SESSION_SECRET;
  const databaseUrl = process.env.DATABASE_URL;

  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error(
      "SESSION_SECRET doit contenir au moins 32 octets."
    );
  }

  if (!databaseUrl) {
    throw new Error("DATABASE_URL est manquant.");
  }

  const production = process.env.NODE_ENV === "production";

  const store = new PgSession({
    conString: databaseUrl,
    tableName: "session",
    createTableIfMissing: false,
    pruneSessionInterval: 60 * 15
  });

  return session({
    store,
    name: "loreweaver.sid",
    secret,
    resave: false,
    saveUninitialized: false,
    rolling: false,

    cookie: {
      httpOnly: true,
      secure: production,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  });
}
const METHODES_PROTEGEES = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE"
]);

export function creerProtectionCSRF(originesAutorisees) {
  const origines = new Set(
    originesAutorisees
      .split(",")
      .map((origine) => origine.trim())
      .filter(Boolean)
  );

  return function csrfProtection(req, res, next) {
    // Les requetes de lecture ne modifient pas les donnees.
    if (!METHODES_PROTEGEES.has(req.method)) {
      return next();
    }

    // Origine transmise par le navigateur.
    const origine = req.get("Origin");

    // Refuser les origines absentes ou inconnues.
    if (!origine || !origines.has(origine)) {
      return res.status(403).json({
        error: "Requete refusee : origine non autorisee."
      });
    }

    next();
  };
}
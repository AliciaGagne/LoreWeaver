export function exigerAuthentification(req, res, next) {
  const userId = req.session?.userId;

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return res.status(401).json({
      error: "Vous devez être connecté pour effectuer cette action."
    });
  }

  next();
}
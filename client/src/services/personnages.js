import { obtenirJetonCSRF } from "./auth.js";

// Lire les réponses HTTP et gérer les erreurs.
async function lireReponse(reponse) {
  const donnees = await reponse.json().catch(() => null);

  if (!reponse.ok) {
    throw new Error(
      donnees?.error ??
      donnees?.message ??
      `Erreur HTTP ${reponse.status}`
    );
  }

  return donnees;
}

// GET /api/univers/:id/personnages
export async function listerPersonnages(idUnivers) {
  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/personnages`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// GET /api/personnages?page=1&univers=2
export async function listerTousPersonnages(
  page = 1,
  idUnivers = null
) {
  const parametres = new URLSearchParams({
    page: String(page)
  });

  if (idUnivers) {
    parametres.set("univers", String(idUnivers));
  }

  const reponse = await fetch(
    `/api/personnages?${parametres.toString()}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// GET /api/personnages/:idPersonnage
export async function obtenirPersonnage(idPersonnage) {
  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// POST /api/univers/:id/personnages
export async function creerPersonnage(idUnivers, formulaire) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/personnages`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify(formulaire)
    }
  );

  return lireReponse(reponse);
}

// PATCH /api/personnages/:idPersonnage
export async function modifierPersonnage(
  idPersonnage,
  modifications
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify(modifications)
    }
  );

  return lireReponse(reponse);
}

// DELETE /api/personnages/:idPersonnage
export async function supprimerPersonnage(idPersonnage) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}`,
    {
      method: "DELETE",
      credentials: "same-origin",
      headers: {
        "X-CSRF-Token": jetonCSRF
      }
    }
  );

  return lireReponse(reponse);
}
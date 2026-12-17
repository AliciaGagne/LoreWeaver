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

// POST /api/univers/:id/factions
export async function creerFaction(idUnivers, formulaire) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/factions`,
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

// GET /api/univers/:id/factions
export async function listerFactions(idUnivers) {
  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/factions`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// GET /api/factions?page=1&univers=2
export async function listerToutesFactions(page = 1, idUnivers = null) {
  const parametres = new URLSearchParams({
    page: String(page)
  });

  if (idUnivers) {
    parametres.set("univers", String(idUnivers));
  }

  const reponse = await fetch(
    `/api/factions?${parametres.toString()}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// GET /api/factions/:idFaction
export async function obtenirFaction(idFaction) {
  const reponse = await fetch(
    `/api/factions/${encodeURIComponent(idFaction)}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// PATCH /api/factions/:idFaction
export async function modifierFaction(idFaction, modifications) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/factions/${encodeURIComponent(idFaction)}`,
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

// DELETE /api/factions/:idFaction
export async function supprimerFaction(idFaction) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/factions/${encodeURIComponent(idFaction)}`,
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
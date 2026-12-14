import { obtenirJetonCSRF } from "./auth.js";

// Lire une reponse HTTP, meme lorsqu'elle ne contient pas de JSON.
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

// GET /api/univers
export async function obtenirMesUnivers() {
  const reponse = await fetch("/api/univers", {
    method: "GET",
    credentials: "same-origin"
  });

  return lireReponse(reponse);
}

// POST /api/univers
export async function creerUnivers(formulaire) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch("/api/univers", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": jetonCSRF
    },
    body: JSON.stringify(formulaire)
  });

  return lireReponse(reponse);
}


export async function obtenirUnivers(id) {
  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(id)}`,
    {
      method: "GET",
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// PATCH /api/univers/:id
export async function modifierUnivers(id, modifications) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(id)}`,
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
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

// POST /api/univers/:id/lieux
export async function creerLieu(idUnivers, formulaire) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/lieux`,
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

export async function listerLieux(idUnivers) {
  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/lieux`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function listerTousLieux(page = 1) {
  const reponse = await fetch(
    `/api/lieux?page=${encodeURIComponent(page)}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function obtenirLieu(idLieu) {
  const reponse = await fetch(
    `/api/lieux/${encodeURIComponent(idLieu)}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function modifierLieu(idLieu, modifications) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/lieux/${encodeURIComponent(idLieu)}`,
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

export async function supprimerLieu(idLieu) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/lieux/${encodeURIComponent(idLieu)}`,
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
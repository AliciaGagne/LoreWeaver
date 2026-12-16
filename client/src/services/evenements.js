import { obtenirJetonCSRF } from "./auth.js";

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

export async function creerEvenement(idUnivers, formulaire) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/evenements`,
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

export async function listerEvenements(idUnivers) {
  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(idUnivers)}/evenements`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function listerTousEvenements(page = 1, idUnivers) {
  const parametres = new URLSearchParams({
    page: String(page)
  });

  if (idUnivers !== undefined && idUnivers !== null) {
    parametres.set("univers", String(idUnivers));
  }

  const reponse = await fetch(
    `/api/evenements?${parametres.toString()}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function obtenirEvenement(idEven) {
  const reponse = await fetch(
    `/api/evenements/${encodeURIComponent(idEven)}`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

export async function modifierEvenement(idEven, modifications) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/evenements/${encodeURIComponent(idEven)}`,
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

export async function supprimerEvenement(idEven) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/evenements/${encodeURIComponent(idEven)}`,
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

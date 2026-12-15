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

// POST /api/univers/:id/archiver
export async function archiverUnivers(id) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/univers/${encodeURIComponent(id)}/archiver`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "X-CSRF-Token": jetonCSRF
      }
    }
  );

  return lireReponse(reponse);
}

  // GET /api/univers/corbeille
  export async function obtenirUniversArchives() {
    const reponse = await fetch("/api/univers/corbeille", {
      method: "GET",
      credentials: "same-origin"
    });

    return lireReponse(reponse);
  }

  // POST /api/univers/:id/restaurer
  export async function restaurerUnivers(id) {
    const jetonCSRF = await obtenirJetonCSRF();

    const reponse = await fetch(
      `/api/univers/${encodeURIComponent(id)}/restaurer`,
      {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "X-CSRF-Token": jetonCSRF
        }
      }
    );

    return lireReponse(reponse);
  }

  // DELETE /api/univers/:id/definitif
  export async function supprimerUniversDefinitivement(id) {
    const jetonCSRF = await obtenirJetonCSRF();

    const reponse = await fetch(
      `/api/univers/${encodeURIComponent(id)}/definitif`,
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

export async function listerUnivers() {
  const reponse = await fetch("/api/univers", {
    credentials: "same-origin"
  });

  const donnees = await reponse.json().catch(() => null);

  if (!reponse.ok) {
    throw new Error(
      donnees?.error ?? "Impossible de récupérer les univers."
    );
  }

  return donnees;
}

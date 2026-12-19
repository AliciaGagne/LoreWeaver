import { obtenirJetonCSRF } from "./auth.js";

// Lire la réponse de l'API et gérer les erreurs.
async function traiterReponse(reponse) {
  const donnees = await reponse.json();

  if (!reponse.ok) {
    throw new Error(
      donnees.error || "Une erreur est survenue."
    );
  }

  return donnees;
}

// Consulter les relations d'un personnage.
export async function listerRelationsPersonnage(idPersonnage) {
  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}/relations`,
    {
      credentials: "same-origin"
    }
  );

  return traiterReponse(reponse);
}

// Créer une relation orientée entre deux personnages.
export async function creerRelation(idPersonnage, donnees) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}/relations`,
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify(donnees)
    }
  );

  return traiterReponse(reponse);
}

// Supprimer une relation sans supprimer les personnages.
export async function supprimerRelation(idPersonnage, idRelation) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}/relations/${encodeURIComponent(idRelation)}`,
    {
      method: "DELETE",
      credentials: "same-origin",
      headers: {
        "X-CSRF-Token": jetonCSRF
      }
    }
  );

  return traiterReponse(reponse);
}

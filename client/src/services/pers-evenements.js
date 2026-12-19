import { obtenirJetonCSRF } from "./auth.js";

// Lire la réponse de l'API et gérer les erreurs.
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

// Lister les personnages associés à un événement.
export async function listerPersonnagesEvenement(idEvenement) {
  const reponse = await fetch(
    `/api/evenements/${encodeURIComponent(idEvenement)}/personnages`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// Lister les événements associés à un personnage.
export async function listerEvenementsPersonnage(idPersonnage) {
  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}/evenements`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// Associer un personnage existant à un événement existant.
export async function creerAssociationEvenement(
  idPersonnage,
  idEvenement,
  roleEvenement = null
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    "/api/associations/personnages-evenements",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify({
        id_pers: idPersonnage,
        id_even: idEvenement,
        role_even: roleEvenement
      })
    }
  );

  return lireReponse(reponse);
}

// Modifier le rôle d'un personnage dans un événement.
export async function modifierAssociationEvenement(
  idPersonnage,
  idEvenement,
  roleEvenement
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/associations/personnages-evenements/${encodeURIComponent(idPersonnage)}/${encodeURIComponent(idEvenement)}`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify({
        role_even: roleEvenement
      })
    }
  );

  return lireReponse(reponse);
}

// Retirer un personnage d'un événement.
// Ni le personnage ni l'événement ne sont supprimés.
export async function supprimerAssociationEvenement(
  idPersonnage,
  idEvenement
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/associations/personnages-evenements/${encodeURIComponent(idPersonnage)}/${encodeURIComponent(idEvenement)}`,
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
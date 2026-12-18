import { obtenirJetonCSRF } from "./auth.js";

// Lire les réponses de l'API et gérer les erreurs.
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

// Lister les personnages associés à une faction.
export async function listerMembresFaction(idFaction) {
  const reponse = await fetch(
    `/api/factions/${encodeURIComponent(idFaction)}/personnages`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// Lister les factions associées à un personnage.
export async function listerFactionsPersonnage(idPersonnage) {
  const reponse = await fetch(
    `/api/personnages/${encodeURIComponent(idPersonnage)}/factions`,
    {
      credentials: "same-origin"
    }
  );

  return lireReponse(reponse);
}

// Créer une association entre un personnage et une faction.
export async function creerAssociation(
  idPersonnage,
  idFaction,
  roleFaction = null
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    "/api/associations/personnages-factions",
    {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify({
        id_pers: idPersonnage,
        id_faction: idFaction,
        role_faction: roleFaction
      })
    }
  );

  return lireReponse(reponse);
}

// Modifier le rôle d'un personnage dans une faction.
export async function modifierAssociation(
  idPersonnage,
  idFaction,
  roleFaction
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/associations/personnages-factions/${encodeURIComponent(idPersonnage)}/${encodeURIComponent(idFaction)}`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": jetonCSRF
      },
      body: JSON.stringify({
        role_faction: roleFaction
      })
    }
  );

  return lireReponse(reponse);
}

// Supprimer l'association sans supprimer les entités.
export async function supprimerAssociation(
  idPersonnage,
  idFaction
) {
  const jetonCSRF = await obtenirJetonCSRF();

  const reponse = await fetch(
    `/api/associations/personnages-factions/${encodeURIComponent(idPersonnage)}/${encodeURIComponent(idFaction)}`,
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
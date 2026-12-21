// Consulter le profil public d'un utilisateur.
export async function obtenirProfilUtilisateur(idUtilisateur) {

  // Valider l'identifiant.
  const id = Number(idUtilisateur);

  if (
    !Number.isInteger(id) ||
    id <= 0 ||
    id > 2147483647
  ) {
    throw new Error(
      "Identifiant d'utilisateur invalide."
    );
  }

  // Envoyer la requête au serveur.
  const reponse = await fetch(
    `/api/utilisateurs/${id}`,
    {
      method: "GET",
      credentials: "same-origin"
    }
  );

  // Récupérer les données retournées.
  const donnees = await reponse.json();

  // Vérifier si la requête a échoué.
  if (!reponse.ok) {
    throw new Error(
      donnees.error ||
      "Impossible de consulter le profil utilisateur."
    );
  }

  return donnees;
}
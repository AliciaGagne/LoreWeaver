// Rechercher des univers et des utilisateurs.
export async function rechercher(termeRecherche) {

  // Valider le terme de recherche.
  if (
    typeof termeRecherche !== "string" ||
    termeRecherche.trim().length === 0 ||
    termeRecherche.trim().length > 150
  ) {
    throw new Error(
      "La recherche doit contenir entre 1 et 150 caractères."
    );
  }

  // Construire les paramètres de la requête.
  const parametres = new URLSearchParams({
    q: termeRecherche.trim()
  });

  // Envoyer la requête au serveur.
  const reponse = await fetch(
    `/api/recherche?${parametres.toString()}`,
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
      donnees.error || "Impossible d'effectuer la recherche."
    );
  }

  // Retourner les résultats.
  return donnees;
}
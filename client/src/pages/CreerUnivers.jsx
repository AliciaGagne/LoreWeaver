import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { creerUnivers } from "../services/univers.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function CreerUnivers() {
  const navigate = useNavigate();
  const { utilisateur, chargement: chargementAuth } = useAuth();

  // Un seul etat pour les champs du formulaire.
  const [formulaire, setFormulaire] = useState({
    nom_univers: "",
    desc_univers: "",
    histoire_univers: "",
    est_public: false
  });

  // Etats concernant le fonctionnement du formulaire.
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  function modifierChamp(e) {
    const { name, value, type, checked } = e.target;

    setFormulaire((precedent) => ({
      ...precedent,
      [name]: type === "checkbox" ? checked : value
    }));
  }

  async function soumettreFormulaire(e) {
    e.preventDefault();
    setErreur("");

    if (!formulaire.nom_univers.trim()) {
      setErreur("Le nom de l'univers est obligatoire.");
      return;
    }

    if (formulaire.nom_univers.trim().length > 150) {
      setErreur("Le nom ne peut pas dépasser 150 caractères.");
      return;
    }

    setChargement(true);

    try {
      await creerUnivers(formulaire);

      // Retourner vers la liste apres la creation.
      navigate("/mes-univers", { replace: true });

    } catch (error) {
      setErreur(
        error.message || "Impossible de créer l'univers."
      );

    } finally {
      setChargement(false);
    }
  }

  if (chargementAuth) {
    return <main><p>Chargement...</p></main>;
  }

  if (!utilisateur) {
    return (
      <main>
        <h2>Créer un univers</h2>
        <p>Vous devez être connecté pour créer un univers.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h2>Créer un univers</h2>

      <p>
        Donnez vie à un nouveau monde fictif.
      </p>

      <form onSubmit={soumettreFormulaire}>
        <div>
          <label htmlFor="nom_univers">
            Nom de l'univers *
          </label>

          <input
            id="nom_univers"
            name="nom_univers"
            type="text"
            maxLength={150}
            value={formulaire.nom_univers}
            onChange={modifierChamp}
            required
          />
        </div>

        <div>
          <label htmlFor="desc_univers">
            Description
          </label>

          <textarea
            id="desc_univers"
            name="desc_univers"
            value={formulaire.desc_univers}
            onChange={modifierChamp}
            rows={4}
          />
        </div>

        <div>
          <label htmlFor="histoire_univers">
            Histoire de l'univers
          </label>

          <textarea
            id="histoire_univers"
            name="histoire_univers"
            value={formulaire.histoire_univers}
            onChange={modifierChamp}
            rows={6}
          />
        </div>

        <div>
          <label htmlFor="est_public">
            <input
              id="est_public"
              name="est_public"
              type="checkbox"
              checked={formulaire.est_public}
              onChange={modifierChamp}
            />
            Rendre cet univers public
          </label>
        </div>

        <p>
          {formulaire.est_public
            ? "Cet univers sera public."
            : "Cet univers sera privé par défaut."}
        </p>

        {erreur && (
          <p role="alert">{erreur}</p>
        )}

        <button type="submit" disabled={chargement}>
          {chargement
            ? "Création en cours..."
            : "Créer l'univers"}
        </button>

        <p>
          <Link to="/mes-univers">Annuler</Link>
        </p>
      </form>
    </main>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../contexts/AuthContext.jsx";
import {
  obtenirUnivers,
  modifierUnivers
} from "../services/univers.js";

export default function ModifierUnivers() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du formulaire
  const [formulaire, setFormulaire] = useState({
    nom_univers: "",
    desc_univers: "",
    histoire_univers: "",
    est_public: false
  });

  // Données originales pour détecter les changements
  const [donneesInitiales, setDonneesInitiales] = useState(null);

  // États de chargement et d'erreur
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Charger les informations de l'univers
  useEffect(() => {
    if (chargementAuth) {
      return;
    }

    if (!utilisateur) {
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerUnivers() {
      setChargement(true);
      setErreur("");
      setDonneesInitiales(null);

      try {
        const donnees = await obtenirUnivers(id);
        const univers = donnees.univers;

        if (!univers.est_proprietaire) {
          throw new Error(
            "Vous n'êtes pas autorisé à modifier cet univers."
          );
        }

        const valeurs = {
          nom_univers: univers.nom_univers,
          desc_univers: univers.desc_univers ?? "",
          histoire_univers: univers.histoire_univers ?? "",
          est_public: univers.est_public
        };

        if (actif) {
          setFormulaire(valeurs);
          setDonneesInitiales(valeurs);
        }
      } catch (error) {
        if (actif) {
          setErreur(error.message);
        }
      } finally {
        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerUnivers();

    return () => {
      actif = false;
    };
  }, [id, utilisateur, chargementAuth]);

  // Mettre à jour le champ modifié
  function modifierChamp(event) {
    const { name, value, type, checked } = event.target;

    setFormulaire((precedent) => ({
      ...precedent,
      [name]: type === "checkbox" ? checked : value
    }));
  }

  // Enregistrer les modifications
  async function soumettreFormulaire(event) {
    event.preventDefault();
    setErreur("");

    if (!donneesInitiales || enregistrement) {
      return;
    }

    if (
      !formulaire.nom_univers.trim() ||
      formulaire.nom_univers.trim().length > 150
    ) {
      setErreur("Le nom doit contenir entre 1 et 150 caractères.");
      return;
    }

    // Comparer les valeurs actuelles aux valeurs initiales
    const modifications = {};

    for (const champ of Object.keys(formulaire)) {
      if (formulaire[champ] !== donneesInitiales[champ]) {
        modifications[champ] = formulaire[champ];
      }
    }

    // Aucune requête PATCH si rien n'a changé
    if (Object.keys(modifications).length === 0) {
      setErreur("Aucune modification à enregistrer.");
      return;
    }

    setEnregistrement(true);

    try {
      await modifierUnivers(id, modifications);

      // Retourner aux détails après l'enregistrement
      navigate(`/univers/${id}`, { replace: true });
    } catch (error) {
      setErreur(error.message);
    } finally {
      setEnregistrement(false);
    }
  }

  // Vérification de la session
  if (chargementAuth) {
    return (
      <main>
        <p>Vérification de la connexion...</p>
      </main>
    );
  }

  if (!utilisateur) {
    return (
      <main>
        <h2>Accès réservé</h2>
        <p>
          Vous devez être connecté pour modifier un univers.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/univers/${id}`}>
          Retour aux détails de l'univers
        </Link>
      </p>

      <h2>Modifier un univers</h2>

      {chargement && <p>Chargement de l'univers...</p>}

      {erreur && <p role="alert">{erreur}</p>}

      {!chargement && donneesInitiales && (
        <form onSubmit={soumettreFormulaire}>
          <div>
            <label htmlFor="nom_univers">
              Nom de l'univers
            </label>
            <input
              id="nom_univers"
              name="nom_univers"
              type="text"
              maxLength={150}
              required
              value={formulaire.nom_univers}
              onChange={modifierChamp}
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

          <button type="submit" disabled={enregistrement}>
            {enregistrement
              ? "Enregistrement..."
              : "Enregistrer les modifications"}
          </button>
        </form>
      )}
    </main>
  );
}

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerLieu } from "../services/lieux.js";

export default function CreerLieu() {
  // L'identifiant de l'univers provient de l'URL.
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du nouveau lieu.
  const [nomLieu, setNomLieu] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  async function gererSoumission(event) {
    event.preventDefault();

    if (enregistrement) return;

    setErreur("");

    // Validation avant l'envoi.
    if (
      nomLieu.trim().length === 0 ||
      nomLieu.trim().length > 150
    ) {
      setErreur(
        "Le nom du lieu doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      const formulaire = {
        nom_lieu: nomLieu.trim(),
        desc_lieu: description.trim() || null,
        hist_lieu: histoire.trim() || null
      };

      await creerLieu(id, formulaire);

      // Retourner aux détails de l'univers.
      navigate(`/univers/${id}`);

    } catch (error) {
      setErreur(error.message);

    } finally {
      setEnregistrement(false);
    }
  }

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
        <p>Vous devez être connecté pour créer un lieu.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer un lieu</h1>

      <p>
        <Link to={`/univers/${id}`}>
          Retour à l'univers
        </Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="nom-lieu">
            Nom du lieu *
          </label>

          <input
            id="nom-lieu"
            type="text"
            value={nomLieu}
            onChange={(event) =>
              setNomLieu(event.target.value)
            }
            maxLength={150}
            required
          />
        </div>

        <div>
          <label htmlFor="description-lieu">
            Description
          </label>

          <textarea
            id="description-lieu"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            rows={4}
          />
        </div>

        <div>
          <label htmlFor="histoire-lieu">
            Histoire du lieu
          </label>

          <textarea
            id="histoire-lieu"
            value={histoire}
            onChange={(event) =>
              setHistoire(event.target.value)
            }
            rows={6}
          />
        </div>

        {erreur && (
          <p role="alert">{erreur}</p>
        )}

        <button
          type="submit"
          disabled={enregistrement}
        >
          {enregistrement
            ? "Création en cours..."
            : "Créer le lieu"}
        </button>
      </form>
    </main>
  );
}
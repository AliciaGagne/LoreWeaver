import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirLieu,
  modifierLieu
} from "../services/lieux.js";

export default function ModifierLieu() {
  const { idLieu } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du lieu.
  const [nomLieu, setNomLieu] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // Etats de chargement et d'enregistrement.
  const [chargement, setChargement] = useState(true);
  const [lieuCharge, setLieuCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes selon l'operation.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger les informations du lieu.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setLieuCharge(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerLieu() {
      setChargement(true);
      setLieuCharge(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      try {
        const donnees = await obtenirLieu(idLieu);

        if (actif) {
          setNomLieu(donnees.lieu.nom_lieu);
          setDescription(donnees.lieu.desc_lieu ?? "");
          setHistoire(donnees.lieu.hist_lieu ?? "");

          // Les donnees ont ete chargees correctement.
          setLieuCharge(true);
        }

      } catch (error) {
        if (actif) {
          setErreurChargement(error.message);
        }

      } finally {
        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerLieu();

    return () => {
      actif = false;
    };
  }, [idLieu, utilisateur, chargementAuth]);

  // Enregistrer les modifications.
  async function gererSoumission(event) {
    event.preventDefault();

    // Eviter un envoi pendant le chargement
    // ou lorsqu'un enregistrement est deja en cours.
    if (
      enregistrement ||
      chargement ||
      !lieuCharge
    ) {
      return;
    }

    setErreurEnregistrement("");

    // Validation du nom.
    if (
      nomLieu.trim().length === 0 ||
      nomLieu.trim().length > 150
    ) {
      setErreurEnregistrement(
        "Le nom du lieu doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await modifierLieu(idLieu, {
        nom_lieu: nomLieu.trim(),
        desc_lieu: description.trim() || null,
        hist_lieu: histoire.trim() || null
      });

      // Retourner a la fiche du lieu apres succes.
      navigate(`/lieux/${idLieu}`);

    } catch (error) {
      // Garder les champs remplis en cas d'echec.
      setErreurEnregistrement(error.message);

    } finally {
      setEnregistrement(false);
    }
  }

  // Attendre la verification de la session.
  if (chargementAuth) {
    return (
      <main>
        <p>Vérification de la connexion...</p>
      </main>
    );
  }

  // Refuser l'acces aux utilisateurs non connectes.
  if (!utilisateur) {
    return (
      <main>
        <h2>Accès réservé</h2>
        <p>Vous devez être connecté pour modifier ce lieu.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/lieux/${idLieu}`}>
          Retour au lieu
        </Link>
      </p>

      <h1>Modifier un lieu</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && lieuCharge && (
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

          {erreurEnregistrement && (
            <p role="alert">
              Erreur d'enregistrement :
              {" "}
              {erreurEnregistrement}
            </p>
          )}

          <button
            type="submit"
            disabled={enregistrement}
          >
            {enregistrement
              ? "Enregistrement..."
              : "Enregistrer les modifications"}
          </button>
        </form>
      )}
    </main>
  );
}
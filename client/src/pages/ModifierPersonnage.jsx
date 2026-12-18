import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  modifierPersonnage
} from "../services/personnages.js";

export default function ModifierPersonnage() {
  const { idPersonnage } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du personnage.
  const [nomPersonnage, setNomPersonnage] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // États de chargement et d'enregistrement.
  const [chargement, setChargement] = useState(true);
  const [personnageCharge, setPersonnageCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes selon l'opération.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger les informations du personnage.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnageCharge(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerPersonnage() {
      setChargement(true);
      setPersonnageCharge(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      try {
        const donnees = await obtenirPersonnage(idPersonnage);

        if (actif) {
          setNomPersonnage(donnees.personnage.nom_pers);
          setDescription(donnees.personnage.desc_pers ?? "");
          setHistoire(donnees.personnage.hist_pers ?? "");

          setPersonnageCharge(true);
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

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Enregistrer les modifications.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargement ||
      !personnageCharge
    ) {
      return;
    }

    setErreurEnregistrement("");

    // Validation du nom.
    if (
      nomPersonnage.trim().length === 0 ||
      nomPersonnage.trim().length > 150
    ) {
      setErreurEnregistrement(
        "Le nom du personnage doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await modifierPersonnage(idPersonnage, {
        nom_pers: nomPersonnage.trim(),
        desc_pers: description.trim() || null,
        hist_pers: histoire.trim() || null
      });

      // Retourner à la fiche du personnage après succès.
      navigate(`/personnages/${idPersonnage}`);

    } catch (error) {
      // Garder les champs remplis en cas d'échec.
      setErreurEnregistrement(error.message);

    } finally {
      setEnregistrement(false);
    }
  }

  // Attendre la vérification de la session.
  if (chargementAuth) {
    return (
      <main>
        <p>Vérification de la connexion...</p>
      </main>
    );
  }

  // Refuser l'accès aux utilisateurs non connectés.
  if (!utilisateur) {
    return (
      <main>
        <h2>Accès réservé</h2>
        <p>
          Vous devez être connecté pour modifier ce personnage.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/personnages/${idPersonnage}`}>
          Retour au personnage
        </Link>
      </p>

      <h1>Modifier un personnage</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && personnageCharge && (
        <form onSubmit={gererSoumission}>
          <div>
            <label htmlFor="nom-personnage">
              Nom du personnage *
            </label>

            <input
              id="nom-personnage"
              type="text"
              value={nomPersonnage}
              onChange={(event) =>
                setNomPersonnage(event.target.value)
              }
              maxLength={150}
              required
            />
          </div>

          <div>
            <label htmlFor="description-personnage">
              Description
            </label>

            <textarea
              id="description-personnage"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={4}
            />
          </div>

          <div>
            <label htmlFor="histoire-personnage">
              Histoire du personnage
            </label>

            <textarea
              id="histoire-personnage"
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

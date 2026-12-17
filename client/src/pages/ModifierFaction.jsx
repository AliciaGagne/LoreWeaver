import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirFaction,
  modifierFaction
} from "../services/factions.js";

export default function ModifierFaction() {
  const { idFaction } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations de la faction.
  const [nomFaction, setNomFaction] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // États de chargement et d'enregistrement.
  const [chargement, setChargement] = useState(true);
  const [factionChargee, setFactionChargee] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes selon l'opération.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger les informations de la faction.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setFactionChargee(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerFaction() {
      setChargement(true);
      setFactionChargee(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      try {
        const donnees = await obtenirFaction(idFaction);

        if (actif) {
          setNomFaction(donnees.faction.nom_faction);
          setDescription(donnees.faction.desc_faction ?? "");
          setHistoire(donnees.faction.hist_faction ?? "");

          setFactionChargee(true);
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

    chargerFaction();

    return () => {
      actif = false;
    };
  }, [idFaction, utilisateur, chargementAuth]);

  // Enregistrer les modifications.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargement ||
      !factionChargee
    ) {
      return;
    }

    setErreurEnregistrement("");

    // Validation du nom.
    if (
      nomFaction.trim().length === 0 ||
      nomFaction.trim().length > 150
    ) {
      setErreurEnregistrement(
        "Le nom de la faction doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await modifierFaction(idFaction, {
        nom_faction: nomFaction.trim(),
        desc_faction: description.trim() || null,
        hist_faction: histoire.trim() || null
      });

      // Retourner à la fiche de la faction après succès.
      navigate(`/factions/${idFaction}`);

    } catch (error) {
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
          Vous devez être connecté pour modifier cette faction.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/factions/${idFaction}`}>
          Retour à la faction
        </Link>
      </p>

      <h1>Modifier une faction</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && factionChargee && (
        <form onSubmit={gererSoumission}>
          <div>
            <label htmlFor="nom-faction">
              Nom de la faction *
            </label>

            <input
              id="nom-faction"
              type="text"
              value={nomFaction}
              onChange={(event) =>
                setNomFaction(event.target.value)
              }
              maxLength={150}
              required
            />
          </div>

          <div>
            <label htmlFor="description-faction">
              Description
            </label>

            <textarea
              id="description-faction"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={4}
            />
          </div>

          <div>
            <label htmlFor="histoire-faction">
              Histoire de la faction
            </label>

            <textarea
              id="histoire-faction"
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
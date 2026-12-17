import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate
} from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirFaction,
  supprimerFaction
} from "../services/factions.js";

export default function DetailsFaction() {
  const { idFaction } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [faction, setFaction] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  // Charger les informations de la faction.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setFaction(null);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerFaction() {
      setChargement(true);
      setErreur("");
      setFaction(null);

      try {
        const donnees = await obtenirFaction(idFaction);

        if (actif) {
          setFaction(donnees.faction);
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

    chargerFaction();

    return () => {
      actif = false;
    };
  }, [idFaction, utilisateur, chargementAuth]);

  // Supprimer définitivement la faction après confirmation.
  async function gererSuppression() {
    if (suppression || !faction) return;

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer la faction "${faction.nom_faction}" ?\n\n` +
      "Cette action est définitive. Les associations entre cette faction et les personnages seront également supprimées."
    );

    if (!confirmation) return;

    setSuppression(true);
    setErreurSuppression("");

    try {
      await supprimerFaction(idFaction);

      navigate("/factions", {
        state: {
          message: `La faction "${faction.nom_faction}" a été supprimée avec succès.`
        }
      });
    } catch (error) {
      setErreurSuppression(error.message);
    } finally {
      setSuppression(false);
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
        <p>
          Vous devez être connecté pour consulter cette faction.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to="/factions">Retour à mes factions</Link>
      </p>

      {chargement && <p>Chargement de la faction...</p>}

      {erreur && (
        <p role="alert">Erreur : {erreur}</p>
      )}

      {!chargement && !erreur && !faction && (
        <p>Faction introuvable.</p>
      )}

      {!chargement && !erreur && faction && (
        <article>
          <h1>{faction.nom_faction}</h1>

          <p>
            <Link to={`/factions/${faction.id_faction}/modifier`}>
              Modifier la faction
            </Link>
          </p>

          <p>
            <strong>Univers :</strong>{" "}
            <Link to={`/univers/${faction.id_univers}`}>
              {faction.univers.nom_univers}
            </Link>
          </p>

          <section>
            <h2>Description</h2>
            <p>
              {faction.desc_faction ||
                "Aucune description pour cette faction."}
            </p>
          </section>

          {faction.hist_faction && (
            <section>
              <h2>Histoire de la faction</h2>
              <p>{faction.hist_faction}</p>
            </section>
          )}

          <section>
            <h2>Suppression</h2>

            {erreurSuppression && (
              <p role="alert">
                Erreur lors de la suppression :
                {" "}
                {erreurSuppression}
              </p>
            )}

            <button
              type="button"
              onClick={gererSuppression}
              disabled={suppression}
            >
              {suppression
                ? "Suppression en cours..."
                : "Supprimer cette faction"}
            </button>
          </section>
        </article>
      )}
    </main>
  );
}
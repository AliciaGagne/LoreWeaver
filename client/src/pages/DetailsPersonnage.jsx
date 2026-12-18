import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate
} from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  supprimerPersonnage
} from "../services/personnages.js";

export default function DetailsPersonnage() {
  const { idPersonnage } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [personnage, setPersonnage] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  // Charger les informations du personnage.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnage(null);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerPersonnage() {
      setChargement(true);
      setErreur("");
      setPersonnage(null);

      try {
        const donnees = await obtenirPersonnage(idPersonnage);

        if (actif) {
          setPersonnage(donnees.personnage);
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

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Supprimer le personnage après confirmation.
  async function gererSuppression() {
    if (suppression || !personnage) return;

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer le personnage "${personnage.nom_pers}" ?\n\n` +
      "Cette action est définitive. Ses associations avec les événements, les factions et ses relations seront également supprimées."
    );

    if (!confirmation) return;

    setSuppression(true);
    setErreurSuppression("");

    try {
      await supprimerPersonnage(idPersonnage);

      navigate("/personnages", {
        state: {
          message: `Le personnage "${personnage.nom_pers}" a été supprimé avec succès.`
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
          Vous devez être connecté pour consulter ce personnage.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to="/personnages">
          Retour à mes personnages
        </Link>
      </p>

      {chargement && (
        <p>Chargement du personnage...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && !personnage && (
        <p>Personnage introuvable.</p>
      )}

      {!chargement && !erreur && personnage && (
        <article>
          <h1>{personnage.nom_pers}</h1>

          <p>
            <Link
              to={`/univers/${personnage.id_univers}`}
            >
              {personnage.univers.nom_univers}
            </Link>
          </p>

          <p>
            <Link
              to={`/personnages/${personnage.id_pers}/modifier`}
            >
              Modifier le personnage
            </Link>
          </p>

          <section>
            <h2>Description</h2>

            <p>
              {personnage.desc_pers ||
                "Aucune description pour ce personnage."}
            </p>
          </section>

          {personnage.hist_pers && (
            <section>
              <h2>Histoire du personnage</h2>
              <p>{personnage.hist_pers}</p>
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
                : "Supprimer ce personnage"}
            </button>
          </section>
        </article>
      )}
    </main>
  );
}
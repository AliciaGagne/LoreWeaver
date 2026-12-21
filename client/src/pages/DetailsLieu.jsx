import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirLieu,
  supprimerLieu
} from "../services/lieux.js";

export default function DetailsLieu() {
  const { idLieu } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [lieu, setLieu] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  const estProprietaire =
    lieu?.est_proprietaire === true;

  // Charger les informations du lieu.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setLieu(null);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerLieu() {
      setChargement(true);
      setErreur("");
      setErreurSuppression("");
      setLieu(null);

      try {
        const donnees = await obtenirLieu(idLieu);

        if (actif) {
          if (!donnees.lieu) {
            throw new Error("Lieu introuvable.");
          }

          setLieu(donnees.lieu);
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

    chargerLieu();

    return () => {
      actif = false;
    };
  }, [idLieu, utilisateur, chargementAuth]);

  // Supprimer le lieu après confirmation.
  async function gererSuppression() {
    if (suppression || !lieu || !estProprietaire) {
      return;
    }

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer le lieu "${lieu.nom_lieu}" ?\n\n` +
      "Cette action est définitive. Les événements associés à ce lieu seront conservés, mais ne seront plus liés à celui-ci."
    );

    if (!confirmation) return;

    setSuppression(true);
    setErreurSuppression("");

    try {
      await supprimerLieu(idLieu);

      navigate("/lieux", {
        state: {
          message: `Le lieu "${lieu.nom_lieu}" a été supprimé avec succès.`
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
          Vous devez être connecté pour consulter ce lieu.
        </p>

        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        {lieu && !estProprietaire ? (
          <Link to={`/univers/${lieu.id_univers}`}>
            Retour à l'univers
          </Link>
        ) : (
          <Link to="/lieux">
            Retour à mes lieux
          </Link>
        )}
      </p>

      {chargement && (
        <p>Chargement du lieu...</p>
      )}

      {erreur && (
        <p role="alert">Erreur : {erreur}</p>
      )}

      {!chargement && !erreur && lieu && (
        <article>
          <h1>{lieu.nom_lieu}</h1>

          {estProprietaire && (
            <p>
              <Link to={`/lieux/${lieu.id_lieu}/modifier`}>
                Modifier le lieu
              </Link>
            </p>
          )}

          <p>
            <strong>Univers :</strong>{" "}

            <Link to={`/univers/${lieu.id_univers}`}>
              {lieu.univers.nom_univers}
            </Link>
          </p>

          {/* Description toujours affichée. */}
          <section>
            <h2>Description</h2>

            <p>
              {lieu.desc_lieu?.trim() ||
                "Aucune description pour ce lieu."}
            </p>
          </section>

          {/* Histoire facultative. */}
          {lieu.hist_lieu?.trim() && (
            <section>
              <h2>Histoire du lieu</h2>
              <p>{lieu.hist_lieu}</p>
            </section>
          )}

          {/* Suppression réservée au propriétaire. */}
          {estProprietaire && (
            <section>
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
                  : "Supprimer ce lieu"}
              </button>
            </section>
          )}
        </article>
      )}
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirFaction,
  supprimerFaction
} from "../services/factions.js";

import {
  listerMembresFaction
} from "../services/pers-factions.js";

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

  // Personnages associés.
  const [associations, setAssociations] = useState([]);
  const [chargementMembres, setChargementMembres] =
    useState(true);
  const [erreurMembres, setErreurMembres] = useState("");

  // Suppression de la faction.
  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  const estProprietaire =
    faction?.est_proprietaire === true;

  // Charger la faction et ses membres.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setFaction(null);
      setAssociations([]);
      setChargement(false);
      setChargementMembres(false);
      return;
    }

    let actif = true;

    async function chargerFaction() {
      setChargement(true);
      setChargementMembres(true);

      setErreur("");
      setErreurMembres("");
      setErreurSuppression("");

      setFaction(null);
      setAssociations([]);

      try {
        const donnees = await obtenirFaction(idFaction);

        if (!actif) return;

        if (!donnees.faction) {
          throw new Error("Faction introuvable.");
        }

        setFaction(donnees.faction);

      } catch (error) {
        if (actif) {
          setErreur(error.message);
          setChargementMembres(false);
        }

        return;

      } finally {
        if (actif) {
          setChargement(false);
        }
      }

      // Charger les membres de la faction.
      try {
        const donnees = await listerMembresFaction(idFaction);

        if (!Array.isArray(donnees.associations)) {
          throw new Error(
            "Format de la liste des associations inattendu."
          );
        }

        if (actif) {
          setAssociations(donnees.associations);
        }

      } catch (error) {
        if (actif) {
          setErreurMembres(error.message);
        }

      } finally {
        if (actif) {
          setChargementMembres(false);
        }
      }
    }

    chargerFaction();

    return () => {
      actif = false;
    };
  }, [idFaction, utilisateur, chargementAuth]);

  // Supprimer la faction après confirmation.
  async function gererSuppression() {
    if (suppression || !faction || !estProprietaire) {
      return;
    }

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer la faction "${faction.nom_faction}" ?\n\n` +
      "Cette action est définitive. Les associations entre cette faction et les personnages seront également supprimées, mais les personnages seront conservés."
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
        {faction && !estProprietaire ? (
          <Link to={`/univers/${faction.id_univers}`}>
            Retour à l'univers
          </Link>
        ) : (
          <Link to="/factions">
            Retour à mes factions
          </Link>
        )}
      </p>

      {chargement && (
        <p>Chargement de la faction...</p>
      )}

      {erreur && (
        <p role="alert">Erreur : {erreur}</p>
      )}

      {!chargement && !erreur && faction && (
        <article>
          <h1>{faction.nom_faction}</h1>

          {estProprietaire && (
            <p>
              <Link
                to={`/factions/${faction.id_faction}/modifier`}
              >
                Modifier la faction
              </Link>
            </p>
          )}

          <p>
            <strong>Univers :</strong>{" "}

            <Link to={`/univers/${faction.id_univers}`}>
              {faction.univers.nom_univers}
            </Link>
          </p>

          {/* Description toujours affichée. */}
          <section>
            <h2>Description</h2>

            <p>
              {faction.desc_faction?.trim() ||
                "Aucune description pour cette faction."}
            </p>
          </section>

          {/* Histoire facultative. */}
          {faction.hist_faction?.trim() && (
            <section>
              <h2>Histoire de la faction</h2>
              <p>{faction.hist_faction}</p>
            </section>
          )}

          {/* Chargement des membres. */}
          {chargementMembres && (
            <p>Chargement des personnages...</p>
          )}

          {erreurMembres && (
            <p role="alert">
              Erreur lors du chargement des personnages :
              {" "}
              {erreurMembres}
            </p>
          )}

          {/* Afficher les membres seulement s'ils existent. */}
          {!chargementMembres &&
            !erreurMembres &&
            associations.length > 0 && (
              <section>
                <h2>Personnages associés</h2>

                <ul className="liste-elements">
                  {associations.map((association) => (
                    <li
                      key={association.id_pers}
                      className="carte-element"
                    >
                      <h3>
                        <Link
                          to={`/personnages/${association.id_pers}`}
                        >
                          {association.personnage.nom_pers}
                        </Link>
                      </h3>

                      {association.role_faction?.trim() && (
                        <p>
                          <strong>Rôle :</strong>{" "}
                          {association.role_faction}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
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
                  : "Supprimer cette faction"}
              </button>
            </section>
          )}
        </article>
      )}
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  supprimerPersonnage
} from "../services/personnages.js";

import {
  listerFactionsPersonnage
} from "../services/pers-factions.js";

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

  // Factions associées au personnage.
  const [associations, setAssociations] = useState([]);
  const [chargementFactions, setChargementFactions] = useState(true);
  const [erreurFactions, setErreurFactions] = useState("");

  // Suppression du personnage.
  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  // Charger les informations du personnage et ses factions.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnage(null);
      setAssociations([]);
      setChargement(false);
      setChargementFactions(false);
      return;
    }

    let actif = true;

    async function chargerPersonnage() {
      setChargement(true);
      setChargementFactions(true);

      setErreur("");
      setErreurFactions("");

      setPersonnage(null);
      setAssociations([]);

      try {
        const donnees = await obtenirPersonnage(idPersonnage);

        if (!actif) return;

        setPersonnage(donnees.personnage);

      } catch (error) {
        if (actif) {
          setErreur(error.message);
          setChargementFactions(false);
        }

        return;

      } finally {
        if (actif) {
          setChargement(false);
        }
      }

      // Charger les factions uniquement si le personnage existe.
      try {
        const donnees = await listerFactionsPersonnage(idPersonnage);

        if (actif) {
          setAssociations(donnees.associations);
        }

      } catch (error) {
        if (actif) {
          setErreurFactions(error.message);
        }

      } finally {
        if (actif) {
          setChargementFactions(false);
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
      "Cette action est définitive. Ses associations avec les événements, les factions et ses relations seront également supprimées, mais les factions et événements eux-mêmes seront conservés."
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
              to={`/personnages/${personnage.id_pers}/modifier`}
            >
              Modifier le personnage
            </Link>
          </p>

          <p>
            <strong>Univers :</strong>{" "}
            <Link to={`/univers/${personnage.id_univers}`}>
              {personnage.univers.nom_univers}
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
            <h2>Factions associées</h2>

            {chargementFactions && (
              <p>Chargement des factions...</p>
            )}

            {erreurFactions && (
              <p role="alert">
                Erreur lors du chargement des factions :
                {" "}
                {erreurFactions}
              </p>
            )}

            {!chargementFactions && !erreurFactions && (
              <>
                {associations.length === 0 ? (
                  <p>
                    Ce personnage n'appartient à aucune faction.
                  </p>
                ) : (
                  <ul className="liste-elements">
                    {associations.map((association) => (
                      <li
                        key={association.id_faction}
                        className="carte-element"
                      >
                        <h3>
                          <Link
                            to={`/factions/${association.id_faction}`}
                          >
                            {association.faction.nom_faction}
                          </Link>
                        </h3>

                        {association.role_faction && (
                          <p>
                            <strong>Rôle :</strong>{" "}
                            {association.role_faction}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </section>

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
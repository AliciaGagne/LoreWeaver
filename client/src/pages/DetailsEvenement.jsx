import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirEvenement,
  supprimerEvenement
} from "../services/evenements.js";

import {
  listerPersonnagesEvenement
} from "../services/pers-evenements.js";

export default function DetailsEvenement() {
  const { idEven } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations générales de l'événement.
  const [evenement, setEvenement] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Personnages associés à l'événement.
  const [associations, setAssociations] = useState([]);
  const [chargementPersonnages, setChargementPersonnages] =
    useState(true);
  const [erreurPersonnages, setErreurPersonnages] =
    useState("");

  // Suppression de l'événement.
  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  // Charger l'événement et ses personnages associés.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setEvenement(null);
      setAssociations([]);
      setChargement(false);
      setChargementPersonnages(false);
      return;
    }

    let actif = true;

    async function chargerEvenement() {
      setChargement(true);
      setChargementPersonnages(true);

      setErreur("");
      setErreurPersonnages("");

      setEvenement(null);
      setAssociations([]);

      // Charger les informations générales.
      try {
        const donnees = await obtenirEvenement(idEven);

        if (!actif) return;

        if (!donnees.evenement) {
          throw new Error("Événement introuvable.");
        }

        setEvenement(donnees.evenement);

      } catch (error) {
        if (actif) {
          setErreur(error.message);
          setChargementPersonnages(false);
        }

        return;

      } finally {
        if (actif) {
          setChargement(false);
        }
      }

      // Charger les personnages associés.
      try {
        const donnees = await listerPersonnagesEvenement(
          idEven
        );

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
          setErreurPersonnages(error.message);
        }

      } finally {
        if (actif) {
          setChargementPersonnages(false);
        }
      }
    }

    chargerEvenement();

    return () => {
      actif = false;
    };
  }, [idEven, utilisateur, chargementAuth]);

  // Supprimer l'événement après confirmation.
  async function gererSuppression() {
    if (suppression || !evenement) return;

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer l'événement "${evenement.nom_even}" ?\n\n` +
      "Cette action est définitive. Les associations avec les personnages seront supprimées, mais les personnages eux-mêmes seront conservés."
    );

    if (!confirmation) return;

    setSuppression(true);
    setErreurSuppression("");

    try {
      await supprimerEvenement(idEven);

      navigate(`/univers/${evenement.id_univers}`, {
        state: {
          message: `L'événement "${evenement.nom_even}" a été supprimé avec succès.`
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
          Vous devez être connecté pour consulter cet événement.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      {chargement && (
        <p>Chargement de l'événement...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && !evenement && (
        <p>Événement introuvable.</p>
      )}

      {!chargement && !erreur && evenement && (
        <article>
          <p>
            <Link to={`/univers/${evenement.id_univers}`}>
              Retour à l'univers
            </Link>
          </p>

          <h1>{evenement.nom_even}</h1>

          <p>
            <Link
              to={`/evenements/${evenement.id_even}/modifier`}
            >
              Modifier l'événement
            </Link>
          </p>

          {/* Univers de l'événement. */}
          <section>
            <h2>Univers</h2>

            <p>
              <Link
                to={`/univers/${evenement.univers.id_univers}`}
              >
                {evenement.univers.nom_univers}
              </Link>
            </p>
          </section>

          {/* Lieu associé, s'il existe. */}
          {evenement.lieu && (
            <section>
              <h2>Lieu associé</h2>

              <p>
                <Link to={`/lieux/${evenement.lieu.id_lieu}`}>
                  {evenement.lieu.nom_lieu}
                </Link>
              </p>
            </section>
          )}

          {/* Description de l'événement. */}
          <section>
            <h2>Description</h2>

            <p>
              {evenement.desc_even ||
                "Aucune description pour cet événement."}
            </p>
          </section>

          {/* Histoire facultative. */}
          {evenement.hist_even && (
            <section>
              <h2>Histoire</h2>

              <p>{evenement.hist_even}</p>
            </section>
          )}

          {/* Informations chronologiques. */}
          {(evenement.date_fictive ||
            (
              evenement.ordre_chrono !== null &&
              evenement.ordre_chrono !== undefined
            )) && (
            <section>
              <h2>Chronologie</h2>

              {evenement.date_fictive && (
                <p>
                  <strong>Date fictive :</strong>{" "}
                  {evenement.date_fictive}
                </p>
              )}

              {evenement.ordre_chrono !== null &&
                evenement.ordre_chrono !== undefined && (
                  <p>
                    <strong>Ordre chronologique :</strong>{" "}
                    {evenement.ordre_chrono}
                  </p>
                )}
            </section>
          )}

          {/* Consultation des personnages associés. */}
          <section aria-labelledby="titre-personnages-evenement">
            <h2 id="titre-personnages-evenement">
              Personnages associés
            </h2>

            {chargementPersonnages && (
              <p>Chargement des personnages...</p>
            )}

            {erreurPersonnages && (
              <p role="alert">
                Erreur lors du chargement des personnages :
                {" "}
                {erreurPersonnages}
              </p>
            )}

            {!chargementPersonnages &&
              !erreurPersonnages && (
                <>
                  {associations.length === 0 ? (
                    <p>
                      Aucun personnage associé à cet événement.
                    </p>
                  ) : (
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

                          {association.role_even && (
                            <p>
                              <strong>
                                Rôle dans l'événement :
                              </strong>
                              {" "}
                              {association.role_even}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
          </section>

          {/* Suppression de l'événement. */}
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
                : "Supprimer cet événement"}
            </button>
          </section>
        </article>
      )}
    </main>
  );
}
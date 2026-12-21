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

import {
  listerEvenementsPersonnage
} from "../services/pers-evenements.js";

import {
  listerRelationsPersonnage
} from "../services/relations.js";

export default function DetailsPersonnage() {
  const { idPersonnage } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du personnage.
  const [personnage, setPersonnage] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Factions associées.
  const [factions, setFactions] = useState([]);
  const [chargementFactions, setChargementFactions] = useState(true);
  const [erreurFactions, setErreurFactions] = useState("");

  // Événements associés.
  const [evenements, setEvenements] = useState([]);
  const [chargementEvenements, setChargementEvenements] =
    useState(true);
  const [erreurEvenements, setErreurEvenements] = useState("");

  // Relations entre personnages.
  const [relations, setRelations] = useState([]);
  const [chargementRelations, setChargementRelations] =
    useState(true);
  const [erreurRelations, setErreurRelations] = useState("");

  // Suppression du personnage.
  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] = useState("");

  const estProprietaire =
    personnage?.est_proprietaire === true;

  // Charger le personnage et ses associations.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnage(null);
      setChargement(false);
      return;
    }

    let actif = true;

    // Charger une liste d'associations et gérer ses erreurs.
    async function chargerListe(
      service,
      propriete,
      definirListe,
      definirErreur,
      definirChargement
    ) {
      try {
        const donnees = await service(idPersonnage);

        if (!Array.isArray(donnees[propriete])) {
          throw new Error("Format de réponse inattendu.");
        }

        if (actif) {
          definirListe(donnees[propriete]);
        }

      } catch (error) {
        if (actif) {
          definirErreur(error.message);
        }

      } finally {
        if (actif) {
          definirChargement(false);
        }
      }
    }

    async function chargerPersonnage() {
      setChargement(true);
      setChargementFactions(true);
      setChargementEvenements(true);
      setChargementRelations(true);

      setErreur("");
      setErreurFactions("");
      setErreurEvenements("");
      setErreurRelations("");
      setErreurSuppression("");

      setPersonnage(null);
      setFactions([]);
      setEvenements([]);
      setRelations([]);

      try {
        const donnees = await obtenirPersonnage(idPersonnage);

        if (!actif) return;

        if (!donnees.personnage) {
          throw new Error("Personnage introuvable.");
        }

        setPersonnage(donnees.personnage);

      } catch (error) {
        if (actif) {
          setErreur(error.message);
          setChargementFactions(false);
          setChargementEvenements(false);
          setChargementRelations(false);
        }

        return;

      } finally {
        if (actif) {
          setChargement(false);
        }
      }

      // Charger les trois types d'associations.
      await Promise.all([
        chargerListe(
          listerFactionsPersonnage,
          "associations",
          setFactions,
          setErreurFactions,
          setChargementFactions
        ),

        chargerListe(
          listerEvenementsPersonnage,
          "associations",
          setEvenements,
          setErreurEvenements,
          setChargementEvenements
        ),

        chargerListe(
          listerRelationsPersonnage,
          "relations",
          setRelations,
          setErreurRelations,
          setChargementRelations
        )
      ]);
    }

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Supprimer le personnage après confirmation.
  async function gererSuppression() {
    if (suppression || !personnage || !estProprietaire) {
      return;
    }

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer le personnage "${personnage.nom_pers}" ?\n\n` +
      "Cette action est définitive. Ses associations et ses relations seront également supprimées, mais les autres entités seront conservées."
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
        {personnage && !estProprietaire ? (
          <Link to={`/univers/${personnage.id_univers}`}>
            Retour à l'univers
          </Link>
        ) : (
          <Link to="/personnages">
            Retour à mes personnages
          </Link>
        )}
      </p>

      {chargement && (
        <p>Chargement du personnage...</p>
      )}

      {erreur && (
        <p role="alert">Erreur : {erreur}</p>
      )}

      {!chargement && !erreur && personnage && (
        <article>
          <h1>{personnage.nom_pers}</h1>

          {estProprietaire && (
            <p>
              <Link
                to={`/personnages/${personnage.id_pers}/modifier`}
              >
                Modifier le personnage
              </Link>
            </p>
          )}

          <p>
            <strong>Univers :</strong>{" "}

            <Link to={`/univers/${personnage.id_univers}`}>
              {personnage.univers.nom_univers}
            </Link>
          </p>

          {/* Description toujours affichée. */}
          <section>
            <h2>Description</h2>

            <p>
              {personnage.desc_pers?.trim() ||
                "Aucune description pour ce personnage."}
            </p>
          </section>

          {/* Histoire facultative. */}
          {personnage.hist_pers?.trim() && (
            <section>
              <h2>Histoire</h2>
              <p>{personnage.hist_pers}</p>
            </section>
          )}

          {/* Factions associées. */}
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

          {!chargementFactions &&
            !erreurFactions &&
            factions.length > 0 && (
              <section>
                <h2>Factions associées</h2>

                <ul className="liste-elements">
                  {factions.map((association) => (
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

          {/* Événements associés. */}
          {chargementEvenements && (
            <p>Chargement des événements...</p>
          )}

          {erreurEvenements && (
            <p role="alert">
              Erreur lors du chargement des événements :
              {" "}
              {erreurEvenements}
            </p>
          )}

          {!chargementEvenements &&
            !erreurEvenements &&
            evenements.length > 0 && (
              <section>
                <h2>Événements associés</h2>

                <ul className="liste-elements">
                  {evenements.map((association) => (
                    <li
                      key={association.id_even}
                      className="carte-element"
                    >
                      <h3>
                        <Link
                          to={`/evenements/${association.id_even}`}
                        >
                          {association.evenement.nom_even}
                        </Link>
                      </h3>

                      {association.role_even?.trim() && (
                        <p>
                          <strong>Rôle :</strong>{" "}
                          {association.role_even}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

          {/* Relations entre personnages. */}
          {chargementRelations && (
            <p>Chargement des relations...</p>
          )}

          {erreurRelations && (
            <p role="alert">
              Erreur lors du chargement des relations :
              {" "}
              {erreurRelations}
            </p>
          )}

          {!chargementRelations &&
            !erreurRelations &&
            relations.length > 0 && (
              <section>
                <h2>Relations entre personnages</h2>

                <ul className="liste-elements">
                  {relations.map((relation) => (
                    <li
                      key={relation.id_relation}
                      className="carte-element"
                    >
                      <p>
                        <Link
                          to={`/personnages/${relation.id_pers_source}`}
                        >
                          {relation.source.nom_pers}
                        </Link>

                        {" → "}

                        <strong>
                          {relation.type_relation}
                        </strong>

                        {" → "}

                        <Link
                          to={`/personnages/${relation.id_pers_cible}`}
                        >
                          {relation.cible.nom_pers}
                        </Link>
                      </p>

                      {relation.descr_relation?.trim() && (
                        <p>{relation.descr_relation}</p>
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
                  : "Supprimer ce personnage"}
              </button>
            </section>
          )}
        </article>
      )}
    </main>
  );
}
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

  // Informations générales du personnage.
  const [personnage, setPersonnage] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Factions associées au personnage.
  const [associationsFactions, setAssociationsFactions] =
    useState([]);
  const [chargementFactions, setChargementFactions] =
    useState(true);
  const [erreurFactions, setErreurFactions] = useState("");

  // Événements associés au personnage.
  const [associationsEvenements, setAssociationsEvenements] =
    useState([]);
  const [chargementEvenements, setChargementEvenements] =
    useState(true);
  const [erreurEvenements, setErreurEvenements] = useState("");

  // Relations avec les autres personnages.
  const [relations, setRelations] = useState([]);
  const [chargementRelations, setChargementRelations] =
    useState(true);
  const [erreurRelations, setErreurRelations] = useState("");

  // Suppression du personnage.
  const [suppression, setSuppression] = useState(false);
  const [erreurSuppression, setErreurSuppression] =
    useState("");

  // Charger le personnage et ses associations.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnage(null);
      setAssociationsFactions([]);
      setAssociationsEvenements([]);
      setRelations([]);

      setChargement(false);
      setChargementFactions(false);
      setChargementEvenements(false);
      setChargementRelations(false);
      return;
    }

    let actif = true;

    async function chargerPersonnage() {
      setChargement(true);
      setChargementFactions(true);
      setChargementEvenements(true);
      setChargementRelations(true);

      setErreur("");
      setErreurFactions("");
      setErreurEvenements("");
      setErreurRelations("");

      setPersonnage(null);
      setAssociationsFactions([]);
      setAssociationsEvenements([]);
      setRelations([]);

      // Charger les informations générales du personnage.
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

      // Chaque liste est chargée indépendamment :
      // une erreur n'empêche pas les autres de s'afficher.
      async function chargerFactions() {
        try {
          const donnees = await listerFactionsPersonnage(
            idPersonnage
          );

          if (!Array.isArray(donnees.associations)) {
            throw new Error(
              "Format de la liste des factions inattendu."
            );
          }

          if (actif) {
            setAssociationsFactions(donnees.associations);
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

      async function chargerEvenements() {
        try {
          const donnees = await listerEvenementsPersonnage(
            idPersonnage
          );

          if (!Array.isArray(donnees.associations)) {
            throw new Error(
              "Format de la liste des événements inattendu."
            );
          }

          if (actif) {
            setAssociationsEvenements(donnees.associations);
          }

        } catch (error) {
          if (actif) {
            setErreurEvenements(error.message);
          }

        } finally {
          if (actif) {
            setChargementEvenements(false);
          }
        }
      }

      async function chargerRelations() {
        try {
          const donnees = await listerRelationsPersonnage(
            idPersonnage
          );

          if (!Array.isArray(donnees.relations)) {
            throw new Error(
              "Format de la liste des relations inattendu."
            );
          }

          if (actif) {
            setRelations(donnees.relations);
          }

        } catch (error) {
          if (actif) {
            setErreurRelations(error.message);
          }

        } finally {
          if (actif) {
            setChargementRelations(false);
          }
        }
      }

      await Promise.all([
        chargerFactions(),
        chargerEvenements(),
        chargerRelations()
      ]);
    }

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Le sens d'une relation est conservé :
  // A -> B est différent de B -> A.
  const relationsSortantes = relations.filter(
    (relation) =>
      relation.id_pers_source === Number(idPersonnage)
  );

  const relationsEntrantes = relations.filter(
    (relation) =>
      relation.id_pers_cible === Number(idPersonnage)
  );

  // Supprimer le personnage après confirmation.
  async function gererSuppression() {
    if (suppression || !personnage) return;

    const confirmation = window.confirm(
      `Êtes-vous certain de vouloir supprimer le personnage "${personnage.nom_pers}" ?\n\n` +
      "Cette action est définitive. Ses associations avec les événements, les factions et ses relations seront également supprimées, mais les autres personnages, factions et événements seront conservés."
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

          {/* Description du personnage. */}
          <section>
            <h2>Description</h2>

            <p>
              {personnage.desc_pers ||
                "Aucune description pour ce personnage."}
            </p>
          </section>

          {/* Histoire du personnage. */}
          {personnage.hist_pers && (
            <section>
              <h2>Histoire du personnage</h2>
              <p>{personnage.hist_pers}</p>
            </section>
          )}

          {/* Factions du personnage. */}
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
                {associationsFactions.length === 0 ? (
                  <p>
                    Ce personnage n'appartient à aucune faction.
                  </p>
                ) : (
                  <ul className="liste-elements">
                    {associationsFactions.map((association) => (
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

          {/* Événements du personnage. */}
          <section>
            <h2>Événements associés</h2>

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

            {!chargementEvenements && !erreurEvenements && (
              <>
                {associationsEvenements.length === 0 ? (
                  <p>
                    Ce personnage n'est associé à aucun événement.
                  </p>
                ) : (
                  <ul className="liste-elements">
                    {associationsEvenements.map((association) => (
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

                        {association.role_even && (
                          <p>
                            <strong>Rôle dans l'événement :</strong>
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

          {/* Relations entre personnages. */}
          <section aria-labelledby="titre-relations-personnage">
            <h2 id="titre-relations-personnage">
              Relations entre personnages
            </h2>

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

            {!chargementRelations && !erreurRelations && (
              <>
                {relations.length === 0 && (
                  <p>
                    Ce personnage n'a aucune relation
                    avec un autre personnage.
                  </p>
                )}

                {/* Relations où le personnage est la source. */}
                <section aria-labelledby="relations-sortantes">
                  <h3 id="relations-sortantes">
                    Relations sortantes
                  </h3>

                  <p>
                    Relations définies depuis ce personnage
                    vers d'autres personnages.
                  </p>

                  {relationsSortantes.length === 0 ? (
                    <p>Aucune relation sortante.</p>
                  ) : (
                    <ul className="liste-elements">
                      {relationsSortantes.map((relation) => (
                        <li
                          key={relation.id_relation}
                          className="carte-element"
                        >
                          <h4>
                            <Link
                              to={`/personnages/${relation.id_pers_cible}`}
                            >
                              {relation.cible.nom_pers}
                            </Link>
                          </h4>

                          <p>
                            <strong>Type de relation :</strong>
                            {" "}
                            {relation.type_relation}
                          </p>

                          {relation.descr_relation && (
                            <p>
                              <strong>Description :</strong>
                              {" "}
                              {relation.descr_relation}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Relations où le personnage est la cible. */}
                <section aria-labelledby="relations-entrantes">
                  <h3 id="relations-entrantes">
                    Relations entrantes
                  </h3>

                  <p>
                    Relations définies depuis d'autres personnages
                    vers ce personnage.
                  </p>

                  {relationsEntrantes.length === 0 ? (
                    <p>Aucune relation entrante.</p>
                  ) : (
                    <ul className="liste-elements">
                      {relationsEntrantes.map((relation) => (
                        <li
                          key={relation.id_relation}
                          className="carte-element"
                        >
                          <h4>
                            <Link
                              to={`/personnages/${relation.id_pers_source}`}
                            >
                              {relation.source.nom_pers}
                            </Link>
                          </h4>

                          <p>
                            <strong>Type de relation :</strong>
                            {" "}
                            {relation.type_relation}
                          </p>

                          {relation.descr_relation && (
                            <p>
                              <strong>Description :</strong>
                              {" "}
                              {relation.descr_relation}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </section>

          {/* Suppression du personnage. */}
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
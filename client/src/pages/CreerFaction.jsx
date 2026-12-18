import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerFaction } from "../services/factions.js";
import { listerUnivers } from "../services/univers.js";
import { listerPersonnages } from "../services/personnages.js";

export default function CreerFaction() {
  const navigate = useNavigate();
  const [parametres] = useSearchParams();

  const universPreselectionne = parametres.get("univers");

  const { utilisateur, chargement: chargementAuth } = useAuth();

  // Univers disponibles.
  const [univers, setUnivers] = useState([]);
  const [idUnivers, setIdUnivers] = useState(
    universPreselectionne ?? ""
  );
  const [chargementUnivers, setChargementUnivers] = useState(true);

  // Informations de la faction.
  const [nomFaction, setNomFaction] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // Personnages de l'univers.
  const [personnages, setPersonnages] = useState([]);
  const [chargementPersonnages, setChargementPersonnages] =
    useState(false);
  const [erreurPersonnages, setErreurPersonnages] = useState("");

  // Associations sélectionnées.
  const [associations, setAssociations] = useState([]);

  // Informations du personnage à ajouter.
  const [idPersonnageAjouter, setIdPersonnageAjouter] =
    useState("");
  const [rolePersonnageAjouter, setRolePersonnageAjouter] =
    useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Charger les univers actifs.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setUnivers([]);
      setChargementUnivers(false);
      return;
    }

    let actif = true;

    async function chargerUnivers() {
      setChargementUnivers(true);
      setErreur("");

      try {
        const donnees = await listerUnivers();

        if (!Array.isArray(donnees.univers)) {
          throw new Error(
            "Format de la liste des univers inattendu."
          );
        }

        if (actif) {
          setUnivers(donnees.univers);
        }

      } catch (error) {
        if (actif) {
          setErreur(error.message);
        }

      } finally {
        if (actif) {
          setChargementUnivers(false);
        }
      }
    }

    chargerUnivers();

    return () => {
      actif = false;
    };
  }, [utilisateur, chargementAuth]);

  // Charger les personnages de l'univers sélectionné.
  useEffect(() => {
    let actif = true;

    setPersonnages([]);
    setAssociations([]);
    setIdPersonnageAjouter("");
    setRolePersonnageAjouter("");
    setErreurPersonnages("");

    if (chargementAuth || !utilisateur || !idUnivers) {
      setChargementPersonnages(false);
      return;
    }

    async function chargerPersonnages() {
      setChargementPersonnages(true);

      try {
        const donnees = await listerPersonnages(idUnivers);

        if (!Array.isArray(donnees.personnages)) {
          throw new Error(
            "Format de la liste des personnages inattendu."
          );
        }

        if (actif) {
          setPersonnages(donnees.personnages);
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

    chargerPersonnages();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Personnages qui ne sont pas encore sélectionnés.
  const personnagesDisponibles = personnages.filter(
    (personnage) =>
      !associations.some(
        (association) =>
          association.id_pers === personnage.id_pers
      )
  );

  // Ajouter un personnage avec son rôle.
  function ajouterPersonnage() {
    const id = Number(idPersonnageAjouter);

    const personnage = personnagesDisponibles.find(
      (element) => element.id_pers === id
    );

    if (!personnage) return;

    if (rolePersonnageAjouter.trim().length > 100) {
      setErreur(
        "Le rôle ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setAssociations((precedentes) => [
      ...precedentes,
      {
        id_pers: personnage.id_pers,
        role_faction: rolePersonnageAjouter.trim()
      }
    ]);

    // Réinitialiser les champs pour le prochain personnage.
    setIdPersonnageAjouter("");
    setRolePersonnageAjouter("");
    setErreur("");
  }

  // Retirer un personnage de la sélection.
  function retirerPersonnage(idPersonnage) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_pers !== idPersonnage
      )
    );
  }

  // Modifier le rôle d'un personnage déjà sélectionné.
  function modifierRole(idPersonnage, role) {
    setAssociations((precedentes) =>
      precedentes.map((association) =>
        association.id_pers === idPersonnage
          ? {
              ...association,
              role_faction: role
            }
          : association
      )
    );
  }

  // Enregistrer la faction et ses associations.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers ||
      chargementPersonnages ||
      erreurPersonnages
    ) {
      return;
    }

    setErreur("");

    const id = Number(idUnivers);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Veuillez sélectionner un univers.");
      return;
    }

    if (
      nomFaction.trim().length === 0 ||
      nomFaction.trim().length > 150
    ) {
      setErreur(
        "Le nom de la faction doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    if (
      associations.some(
        (association) =>
          association.role_faction.trim().length > 100
      )
    ) {
      setErreur(
        "Le rôle ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await creerFaction(id, {
        nom_faction: nomFaction.trim(),
        desc_faction: description.trim() || null,
        hist_faction: histoire.trim() || null,

        personnages: associations.map((association) => ({
          id_pers: association.id_pers,
          role_faction:
            association.role_faction.trim() || null
        }))
      });

      navigate(
        `/factions?univers=${encodeURIComponent(id)}`
      );

    } catch (error) {
      setErreur(error.message);

    } finally {
      setEnregistrement(false);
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
          Vous devez être connecté pour créer une faction.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer une faction</h1>

      <p>
        <Link to="/factions">
          Retour à mes factions
        </Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="univers-faction">
            Univers *
          </label>

          <select
            id="univers-faction"
            value={idUnivers}
            onChange={(event) =>
              setIdUnivers(event.target.value)
            }
            required
            disabled={chargementUnivers || enregistrement}
          >
            <option value="">
              Sélectionner un univers
            </option>

            {univers.map((element) => (
              <option
                key={element.id_univers}
                value={element.id_univers}
              >
                {element.nom_univers}
              </option>
            ))}
          </select>
        </div>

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

        <section aria-labelledby="titre-membres-faction">
          <h2 id="titre-membres-faction">
            Personnages associés
          </h2>

          <p>
            Personnages qui feront partie de cette faction
            après sa création.
          </p>

          {associations.length === 0 ? (
            <p>Aucun personnage sélectionné.</p>
          ) : (
            <ul className="liste-elements">
              {associations.map((association) => {
                const personnage = personnages.find(
                  (element) =>
                    element.id_pers === association.id_pers
                );

                return (
                  <li
                    key={association.id_pers}
                    className="carte-element"
                  >
                    <h3>
                      {personnage?.nom_pers ??
                        "Personnage introuvable"}
                    </h3>

                    <div>
                      <label
                        htmlFor={`role-${association.id_pers}`}
                      >
                        Rôle dans la faction
                      </label>

                      <input
                        id={`role-${association.id_pers}`}
                        type="text"
                        value={association.role_faction}
                        maxLength={100}
                        disabled={enregistrement}
                        onChange={(event) =>
                          modifierRole(
                            association.id_pers,
                            event.target.value
                          )
                        }
                        placeholder="Ex. : Cheffe, membre"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={enregistrement}
                      onClick={() =>
                        retirerPersonnage(association.id_pers)
                      }
                    >
                      Retirer
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="titre-ajouter-personnage">
          <h2 id="titre-ajouter-personnage">
            Ajouter un personnage
          </h2>

          <p>
            Choisissez un personnage et précisez sa fonction
            avant de l'ajouter à la faction.
          </p>

          {!idUnivers && (
            <p>
              Sélectionnez un univers pour afficher
              ses personnages.
            </p>
          )}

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

          {idUnivers &&
            !chargementPersonnages &&
            !erreurPersonnages &&
            personnagesDisponibles.length === 0 && (
              <p>
                Aucun autre personnage disponible.
              </p>
            )}

          {idUnivers &&
            !chargementPersonnages &&
            !erreurPersonnages &&
            personnagesDisponibles.length > 0 && (
              <div>
                <div>
                  <label htmlFor="personnage-ajouter">
                    Personnage
                  </label>

                  <select
                    id="personnage-ajouter"
                    value={idPersonnageAjouter}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setIdPersonnageAjouter(event.target.value)
                    }
                  >
                    <option value="">
                      Sélectionner un personnage
                    </option>

                    {personnagesDisponibles.map((personnage) => (
                      <option
                        key={personnage.id_pers}
                        value={personnage.id_pers}
                      >
                        {personnage.nom_pers}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="role-personnage-ajouter">
                    Rôle dans la faction (facultatif)
                  </label>

                  <input
                    id="role-personnage-ajouter"
                    type="text"
                    value={rolePersonnageAjouter}
                    maxLength={100}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setRolePersonnageAjouter(event.target.value)
                    }
                    placeholder="Ex. : Cheffe, membre, éclaireur"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement ||
                    !idPersonnageAjouter
                  }
                  onClick={ajouterPersonnage}
                >
                  Ajouter le personnage
                </button>
              </div>
            )}
        </section>

        {erreur && (
          <p role="alert">
            Erreur : {erreur}
          </p>
        )}

        {!chargementUnivers &&
          univers.length === 0 &&
          !erreur && (
            <p>
              Vous devez créer un univers avant de pouvoir
              y ajouter des factions.
              {" "}
              <Link to="/univers/creer">
                Créer un univers
              </Link>
            </p>
          )}

        <button
          type="submit"
          disabled={
            enregistrement ||
            chargementUnivers ||
            chargementPersonnages ||
            Boolean(erreurPersonnages) ||
            univers.length === 0
          }
        >
          {enregistrement
            ? "Création en cours..."
            : "Créer la faction"}
        </button>
      </form>
    </main>
  );
}
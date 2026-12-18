import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerPersonnage } from "../services/personnages.js";
import { listerUnivers } from "../services/univers.js";
import { listerFactions } from "../services/factions.js";

export default function CreerPersonnage() {
  const navigate = useNavigate();

  const [parametres] = useSearchParams();
  const universInitial = parametres.get("univers") ?? "";

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Univers disponibles.
  const [univers, setUnivers] = useState([]);
  const [idUnivers, setIdUnivers] = useState(universInitial);
  const [chargementUnivers, setChargementUnivers] = useState(true);

  // Informations du personnage.
  const [nomPersonnage, setNomPersonnage] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // Factions disponibles dans l'univers.
  const [factions, setFactions] = useState([]);
  const [chargementFactions, setChargementFactions] =
    useState(false);
  const [erreurFactions, setErreurFactions] = useState("");

  // Factions associées au personnage.
  const [associations, setAssociations] = useState([]);

  // Champs pour ajouter une faction.
  const [idFactionAjouter, setIdFactionAjouter] = useState("");
  const [roleFactionAjouter, setRoleFactionAjouter] = useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Charger les univers actifs de l'utilisateur.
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
        const liste = donnees.univers;

        if (!Array.isArray(liste)) {
          throw new Error(
            "Format de la liste des univers inattendu."
          );
        }

        if (actif) {
          setUnivers(liste);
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

  // Charger les factions de l'univers sélectionné.
  useEffect(() => {
    let actif = true;

    setFactions([]);
    setAssociations([]);
    setIdFactionAjouter("");
    setRoleFactionAjouter("");
    setErreurFactions("");

    if (chargementAuth || !utilisateur || !idUnivers) {
      setChargementFactions(false);
      return;
    }

    async function chargerFactions() {
      setChargementFactions(true);

      try {
        const donnees = await listerFactions(idUnivers);

        if (!Array.isArray(donnees.factions)) {
          throw new Error(
            "Format de la liste des factions inattendu."
          );
        }

        if (actif) {
          setFactions(donnees.factions);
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

    chargerFactions();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Factions qui ne sont pas encore associées.
  const factionsDisponibles = factions.filter(
    (faction) =>
      !associations.some(
        (association) =>
          association.id_faction === faction.id_faction
      )
  );

  // Ajouter une faction avec la fonction du personnage.
  function ajouterFaction() {
    const id = Number(idFactionAjouter);

    const faction = factionsDisponibles.find(
      (element) => element.id_faction === id
    );

    if (!faction) return;

    if (roleFactionAjouter.trim().length > 100) {
      setErreur(
        "La fonction dans une faction ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setAssociations((precedentes) => [
      ...precedentes,
      {
        id_faction: faction.id_faction,
        role_faction: roleFactionAjouter.trim()
      }
    ]);

    // Réinitialiser les champs pour l'ajout suivant.
    setIdFactionAjouter("");
    setRoleFactionAjouter("");
    setErreur("");
  }

  // Retirer une faction de la sélection.
  function retirerFaction(idFaction) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_faction !== idFaction
      )
    );
  }

  // Modifier la fonction du personnage dans une faction.
  function modifierRole(idFaction, role) {
    setAssociations((precedentes) =>
      precedentes.map((association) =>
        association.id_faction === idFaction
          ? {
              ...association,
              role_faction: role
            }
          : association
      )
    );
  }

  // Enregistrer le personnage et ses factions.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers ||
      chargementFactions ||
      erreurFactions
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
      nomPersonnage.trim().length === 0 ||
      nomPersonnage.trim().length > 150
    ) {
      setErreur(
        "Le nom du personnage doit contenir entre 1 et 150 caractères."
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
        "La fonction dans une faction ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await creerPersonnage(id, {
        nom_pers: nomPersonnage.trim(),
        desc_pers: description.trim() || null,
        hist_pers: histoire.trim() || null,

        factions: associations.map((association) => ({
          id_faction: association.id_faction,
          role_faction:
            association.role_faction.trim() || null
        }))
      });

      navigate(
        `/personnages?univers=${encodeURIComponent(id)}`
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
          Vous devez être connecté pour créer un personnage.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer un personnage</h1>

      <p>
        <Link to="/personnages">
          Retour à mes personnages
        </Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="univers-personnage">
            Univers *
          </label>

          <select
            id="univers-personnage"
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
          <label htmlFor="nom-personnage">
            Nom du personnage *
          </label>

          <input
            id="nom-personnage"
            type="text"
            value={nomPersonnage}
            onChange={(event) =>
              setNomPersonnage(event.target.value)
            }
            maxLength={150}
            required
          />
        </div>

        <div>
          <label htmlFor="description-personnage">
            Description
          </label>

          <textarea
            id="description-personnage"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            rows={4}
          />
        </div>

        <div>
          <label htmlFor="histoire-personnage">
            Histoire du personnage
          </label>

          <textarea
            id="histoire-personnage"
            value={histoire}
            onChange={(event) =>
              setHistoire(event.target.value)
            }
            rows={6}
          />
        </div>

        <section aria-labelledby="titre-factions-personnage">
          <h2 id="titre-factions-personnage">
            Factions associées
          </h2>

          <p>
            Factions auxquelles appartiendra ce personnage
            après sa création.
          </p>

          {associations.length === 0 ? (
            <p>Aucune faction sélectionnée.</p>
          ) : (
            <ul className="liste-elements">
              {associations.map((association) => {
                const faction = factions.find(
                  (element) =>
                    element.id_faction === association.id_faction
                );

                return (
                  <li
                    key={association.id_faction}
                    className="carte-element"
                  >
                    <h3>
                      {faction?.nom_faction ??
                        "Faction introuvable"}
                    </h3>

                    <div>
                      <label
                        htmlFor={`role-faction-${association.id_faction}`}
                      >
                        Fonction dans la faction
                      </label>

                      <input
                        id={`role-faction-${association.id_faction}`}
                        type="text"
                        value={association.role_faction}
                        maxLength={100}
                        disabled={enregistrement}
                        onChange={(event) =>
                          modifierRole(
                            association.id_faction,
                            event.target.value
                          )
                        }
                        placeholder="Ex. : Cheffe, membre, éclaireur"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={enregistrement}
                      onClick={() =>
                        retirerFaction(association.id_faction)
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

        <section aria-labelledby="titre-ajouter-faction">
          <h2 id="titre-ajouter-faction">
            Ajouter une faction
          </h2>

          <p>
            Sélectionnez une faction et précisez la fonction
            du personnage avant de l'ajouter.
          </p>

          {!idUnivers && (
            <p>
              Sélectionnez un univers pour afficher
              ses factions.
            </p>
          )}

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

          {idUnivers &&
            !chargementFactions &&
            !erreurFactions &&
            factionsDisponibles.length === 0 && (
              <p>
                Aucune autre faction disponible.
              </p>
            )}

          {idUnivers &&
            !chargementFactions &&
            !erreurFactions &&
            factionsDisponibles.length > 0 && (
              <div>
                <div>
                  <label htmlFor="faction-ajouter">
                    Faction
                  </label>

                  <select
                    id="faction-ajouter"
                    value={idFactionAjouter}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setIdFactionAjouter(event.target.value)
                    }
                  >
                    <option value="">
                      Sélectionner une faction
                    </option>

                    {factionsDisponibles.map((faction) => (
                      <option
                        key={faction.id_faction}
                        value={faction.id_faction}
                      >
                        {faction.nom_faction}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="role-faction-ajouter">
                    Fonction dans la faction (facultatif)
                  </label>

                  <input
                    id="role-faction-ajouter"
                    type="text"
                    value={roleFactionAjouter}
                    maxLength={100}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setRoleFactionAjouter(event.target.value)
                    }
                    placeholder="Ex. : Capitaine, membre, conseillère"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement ||
                    !idFactionAjouter
                  }
                  onClick={ajouterFaction}
                >
                  Ajouter la faction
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
              Vous devez créer un univers avant
              de pouvoir y ajouter des personnages.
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
            chargementFactions ||
            Boolean(erreurFactions) ||
            univers.length === 0
          }
        >
          {enregistrement
            ? "Création en cours..."
            : "Créer le personnage"}
        </button>
      </form>
    </main>
  );
}
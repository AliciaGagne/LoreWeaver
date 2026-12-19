import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerPersonnage } from "../services/personnages.js";
import { listerUnivers } from "../services/univers.js";
import { listerFactions } from "../services/factions.js";
import { listerEvenements } from "../services/evenements.js";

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

  // Factions disponibles et sélectionnées.
  const [factions, setFactions] = useState([]);
  const [chargementFactions, setChargementFactions] =
    useState(false);
  const [erreurFactions, setErreurFactions] = useState("");
  const [associations, setAssociations] = useState([]);
  const [idFactionAjouter, setIdFactionAjouter] = useState("");
  const [roleFactionAjouter, setRoleFactionAjouter] = useState("");

  // Événements disponibles et sélectionnés.
  const [evenements, setEvenements] = useState([]);
  const [chargementEvenements, setChargementEvenements] =
    useState(false);
  const [erreurEvenements, setErreurEvenements] = useState("");
  const [associationsEvenements, setAssociationsEvenements] =
    useState([]);
  const [idEvenementAjouter, setIdEvenementAjouter] = useState("");
  const [roleEvenementAjouter, setRoleEvenementAjouter] =
    useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Charger les univers de l'utilisateur.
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

        if (actif) setUnivers(donnees.univers);
      } catch (error) {
        if (actif) setErreur(error.message);
      } finally {
        if (actif) setChargementUnivers(false);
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

        if (actif) setFactions(donnees.factions);
      } catch (error) {
        if (actif) setErreurFactions(error.message);
      } finally {
        if (actif) setChargementFactions(false);
      }
    }

    chargerFactions();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Charger les événements de l'univers sélectionné.
  useEffect(() => {
    let actif = true;

    setEvenements([]);
    setAssociationsEvenements([]);
    setIdEvenementAjouter("");
    setRoleEvenementAjouter("");
    setErreurEvenements("");

    if (chargementAuth || !utilisateur || !idUnivers) {
      setChargementEvenements(false);
      return;
    }

    async function chargerEvenements() {
      setChargementEvenements(true);

      try {
        const donnees = await listerEvenements(idUnivers);

        if (!Array.isArray(donnees.evenements)) {
          throw new Error(
            "Format de la liste des événements inattendu."
          );
        }

        if (actif) setEvenements(donnees.evenements);
      } catch (error) {
        if (actif) setErreurEvenements(error.message);
      } finally {
        if (actif) setChargementEvenements(false);
      }
    }

    chargerEvenements();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Factions qui ne sont pas encore sélectionnées.
  const factionsDisponibles = factions.filter(
    (faction) =>
      !associations.some(
        (association) =>
          association.id_faction === faction.id_faction
      )
  );

  // Événements qui ne sont pas encore sélectionnés.
  const evenementsDisponibles = evenements.filter(
    (evenement) =>
      !associationsEvenements.some(
        (association) =>
          association.id_even === evenement.id_even
      )
  );

  // Ajouter une faction.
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

    setIdFactionAjouter("");
    setRoleFactionAjouter("");
    setErreur("");
  }

  function retirerFaction(idFaction) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) => association.id_faction !== idFaction
      )
    );
  }

  function modifierRoleFaction(idFaction, role) {
    setAssociations((precedentes) =>
      precedentes.map((association) =>
        association.id_faction === idFaction
          ? { ...association, role_faction: role }
          : association
      )
    );
  }

  // Ajouter un événement et son rôle facultatif.
  function ajouterEvenement() {
    const id = Number(idEvenementAjouter);

    const evenement = evenementsDisponibles.find(
      (element) => element.id_even === id
    );

    if (!evenement) {
      setErreur("Veuillez sélectionner un événement.");
      return;
    }

    if (roleEvenementAjouter.trim().length > 100) {
      setErreur(
        "Le rôle dans un événement ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setAssociationsEvenements((precedentes) => [
      ...precedentes,
      {
        id_even: evenement.id_even,
        role_even: roleEvenementAjouter.trim()
      }
    ]);

    setIdEvenementAjouter("");
    setRoleEvenementAjouter("");
    setErreur("");
  }

  function retirerEvenement(idEvenement) {
    setAssociationsEvenements((precedentes) =>
      precedentes.filter(
        (association) => association.id_even !== idEvenement
      )
    );
  }

  function modifierRoleEvenement(idEvenement, role) {
    setAssociationsEvenements((precedentes) =>
      precedentes.map((association) =>
        association.id_even === idEvenement
          ? { ...association, role_even: role }
          : association
      )
    );
  }

  // Enregistrer le personnage, ses factions et événements.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers ||
      chargementFactions ||
      chargementEvenements ||
      erreurFactions ||
      erreurEvenements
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

    if (
      associationsEvenements.some(
        (association) =>
          association.role_even.trim().length > 100
      )
    ) {
      setErreur(
        "Le rôle dans un événement ne peut pas dépasser 100 caractères."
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
          role_faction: association.role_faction.trim() || null
        })),

        evenements: associationsEvenements.map((association) => ({
          id_even: association.id_even,
          role_even: association.role_even.trim() || null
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
          <label htmlFor="univers-personnage">Univers *</label>
          <select
            id="univers-personnage"
            value={idUnivers}
            onChange={(event) =>
              setIdUnivers(event.target.value)
            }
            required
            disabled={chargementUnivers || enregistrement}
          >
            <option value="">Sélectionner un univers</option>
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
            disabled={enregistrement}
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
            disabled={enregistrement}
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
            disabled={enregistrement}
          />
        </div>

        {/* Factions associées. */}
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
                      {faction?.nom_faction ?? "Faction introuvable"}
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
                          modifierRoleFaction(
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
          <h2 id="titre-ajouter-faction">Ajouter une faction</h2>
          <p>
            Sélectionnez une faction et précisez sa fonction
            avant de l'ajouter.
          </p>

          {!idUnivers && (
            <p>Sélectionnez un univers pour afficher ses factions.</p>
          )}
          {chargementFactions && <p>Chargement des factions...</p>}
          {erreurFactions && (
            <p role="alert">
              Erreur lors du chargement des factions :
              {" "}{erreurFactions}
            </p>
          )}
          {idUnivers && !chargementFactions &&
            !erreurFactions && factionsDisponibles.length === 0 && (
              <p>Aucune autre faction disponible.</p>
            )}

          {idUnivers && !chargementFactions &&
            !erreurFactions && factionsDisponibles.length > 0 && (
              <div>
                <div>
                  <label htmlFor="faction-ajouter">Faction</label>
                  <select
                    id="faction-ajouter"
                    value={idFactionAjouter}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setIdFactionAjouter(event.target.value)
                    }
                  >
                    <option value="">Sélectionner une faction</option>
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
                  disabled={enregistrement || !idFactionAjouter}
                  onClick={ajouterFaction}
                >
                  Ajouter la faction
                </button>
              </div>
            )}
        </section>

        {/* Événements associés. */}
        <section aria-labelledby="titre-evenements-personnage">
          <h2 id="titre-evenements-personnage">
            Événements associés
          </h2>
          <p>
            Événements auxquels participera ce personnage
            après sa création.
          </p>

          {associationsEvenements.length === 0 ? (
            <p>Aucun événement sélectionné.</p>
          ) : (
            <ul className="liste-elements">
              {associationsEvenements.map((association) => {
                const evenement = evenements.find(
                  (element) =>
                    element.id_even === association.id_even
                );

                return (
                  <li
                    key={association.id_even}
                    className="carte-element"
                  >
                    <h3>
                      {evenement?.nom_even ?? "Événement introuvable"}
                    </h3>

                    <div>
                      <label
                        htmlFor={`role-even-${association.id_even}`}
                      >
                        Rôle dans l'événement
                      </label>
                      <input
                        id={`role-even-${association.id_even}`}
                        type="text"
                        value={association.role_even}
                        maxLength={100}
                        disabled={enregistrement}
                        onChange={(event) =>
                          modifierRoleEvenement(
                            association.id_even,
                            event.target.value
                          )
                        }
                        placeholder="Ex. : Commandante, témoin"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={enregistrement}
                      onClick={() =>
                        retirerEvenement(association.id_even)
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

        <section aria-labelledby="titre-ajouter-evenement">
          <h2 id="titre-ajouter-evenement">
            Ajouter un événement
          </h2>
          <p>
            Sélectionnez un événement et indiquez le rôle
            du personnage avant de l'ajouter.
          </p>

          {!idUnivers && (
            <p>
              Sélectionnez un univers pour afficher ses événements.
            </p>
          )}
          {chargementEvenements && (
            <p>Chargement des événements...</p>
          )}
          {erreurEvenements && (
            <p role="alert">
              Erreur lors du chargement des événements :
              {" "}{erreurEvenements}
            </p>
          )}
          {idUnivers && !chargementEvenements &&
            !erreurEvenements &&
            evenementsDisponibles.length === 0 && (
              <p>Aucun autre événement disponible.</p>
            )}

          {idUnivers && !chargementEvenements &&
            !erreurEvenements &&
            evenementsDisponibles.length > 0 && (
              <div>
                <div>
                  <label htmlFor="evenement-ajouter">
                    Événement
                  </label>
                  <select
                    id="evenement-ajouter"
                    value={idEvenementAjouter}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setIdEvenementAjouter(event.target.value)
                    }
                  >
                    <option value="">
                      Sélectionner un événement
                    </option>
                    {evenementsDisponibles.map((evenement) => (
                      <option
                        key={evenement.id_even}
                        value={evenement.id_even}
                      >
                        {evenement.nom_even}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="role-evenement-ajouter">
                    Rôle dans l'événement (facultatif)
                  </label>
                  <input
                    id="role-evenement-ajouter"
                    type="text"
                    value={roleEvenementAjouter}
                    maxLength={100}
                    disabled={enregistrement}
                    onChange={(event) =>
                      setRoleEvenementAjouter(event.target.value)
                    }
                    placeholder="Ex. : Éclaireur, invitée"
                  />
                </div>

                <button
                  type="button"
                  disabled={enregistrement || !idEvenementAjouter}
                  onClick={ajouterEvenement}
                >
                  Ajouter l'événement
                </button>
              </div>
            )}
        </section>

        {erreur && (
          <p role="alert">Erreur : {erreur}</p>
        )}

        {!chargementUnivers &&
          univers.length === 0 &&
          !erreur && (
            <p>
              Vous devez créer un univers avant de pouvoir
              y ajouter des personnages.{" "}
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
            chargementEvenements ||
            Boolean(erreurFactions) ||
            Boolean(erreurEvenements) ||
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
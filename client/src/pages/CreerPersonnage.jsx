import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  creerPersonnage,
  listerPersonnages
} from "../services/personnages.js";

import { listerUnivers } from "../services/univers.js";
import { listerFactions } from "../services/factions.js";
import { listerEvenements } from "../services/evenements.js";
import { creerRelation } from "../services/relations.js";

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
  const [chargementFactions, setChargementFactions] = useState(false);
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

  // Personnages disponibles pour les relations.
  const [personnagesUnivers, setPersonnagesUnivers] = useState([]);
  const [chargementPersonnages, setChargementPersonnages] =
    useState(false);
  const [erreurPersonnages, setErreurPersonnages] = useState("");

  // Relations à créer.
  const [relations, setRelations] = useState([]);
  const [idCibleAjouter, setIdCibleAjouter] = useState("");
  const [typeRelationAjouter, setTypeRelationAjouter] = useState("");
  const [
    descriptionRelationAjouter,
    setDescriptionRelationAjouter
  ] = useState("");
  const [erreurRelations, setErreurRelations] = useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  // Éviter une seconde création si les relations
  // échouent après la création du personnage.
  const [idPersonnageCree, setIdPersonnageCree] = useState(null);

  // Charger les univers.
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

  // Charger les personnages existants de l'univers.
  useEffect(() => {
    let actif = true;

    setPersonnagesUnivers([]);
    setRelations([]);
    setIdCibleAjouter("");
    setTypeRelationAjouter("");
    setDescriptionRelationAjouter("");
    setErreurRelations("");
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
          setPersonnagesUnivers(donnees.personnages);
        }
      } catch (error) {
        if (actif) setErreurPersonnages(error.message);
      } finally {
        if (actif) setChargementPersonnages(false);
      }
    }

    chargerPersonnages();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Factions encore disponibles.
  const factionsDisponibles = factions.filter(
    (faction) =>
      !associations.some(
        (association) =>
          association.id_faction === faction.id_faction
      )
  );

  // Événements encore disponibles.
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

    if (!faction) {
      setErreur("Veuillez sélectionner une faction.");
      return;
    }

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
        (association) =>
          association.id_faction !== idFaction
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

  // Ajouter un événement.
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

  // Ajouter une relation à la sélection locale.
  function ajouterRelation() {
    setErreurRelations("");

    const idCible = Number(idCibleAjouter);

    const personnageCible = personnagesUnivers.find(
      (personnage) => personnage.id_pers === idCible
    );

    if (!personnageCible) {
      setErreurRelations(
        "Veuillez sélectionner un personnage valide."
      );
      return;
    }

    const type = typeRelationAjouter.trim();

    // Validation du nom de la relation.
    // Le bouton reste cliquable si le champ est vide
    // afin de permettre l'affichage de cette erreur.
    if (type.length === 0) {
      setErreurRelations(
        "Veuillez saisir un nom pour la relation."
      );
      return;
    }

    if (type.length > 100) {
      setErreurRelations(
        "Le nom de la relation ne peut pas dépasser 100 caractères."
      );
      return;
    }

    // Plusieurs types sont permis pour une même cible,
    // mais chaque combinaison cible + type est unique.
    const doublon = relations.some(
      (relation) =>
        relation.id_pers_cible === idCible &&
        relation.type_relation === type
    );

    if (doublon) {
      setErreurRelations(
        "Cette relation est déjà sélectionnée pour ce personnage."
      );
      return;
    }

    setRelations((precedentes) => [
      ...precedentes,
      {
        id_pers_cible: idCible,
        type_relation: type,
        descr_relation:
          descriptionRelationAjouter.trim() || null
      }
    ]);

    setIdCibleAjouter("");
    setTypeRelationAjouter("");
    setDescriptionRelationAjouter("");
    setErreurRelations("");
  }

  // Retirer une relation avant l'enregistrement.
  function retirerRelation(idCible, type) {
    setRelations((precedentes) =>
      precedentes.filter(
        (relation) =>
          !(
            relation.id_pers_cible === idCible &&
            relation.type_relation === type
          )
      )
    );
  }

  // Enregistrer le personnage et ses associations.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      idPersonnageCree !== null ||
      chargementUnivers ||
      chargementFactions ||
      chargementEvenements ||
      chargementPersonnages ||
      erreurFactions ||
      erreurEvenements ||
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

    let nouvelId = null;

    try {
      // Première étape : créer le personnage
      // avec ses factions et événements.
      const donnees = await creerPersonnage(id, {
        nom_pers: nomPersonnage.trim(),
        desc_pers: description.trim() || null,
        hist_pers: histoire.trim() || null,

        factions: associations.map((association) => ({
          id_faction: association.id_faction,
          role_faction:
            association.role_faction.trim() || null
        })),

        evenements: associationsEvenements.map(
          (association) => ({
            id_even: association.id_even,
            role_even: association.role_even.trim() || null
          })
        )
      });

      nouvelId = donnees.personnage.id_pers;
      setIdPersonnageCree(nouvelId);

      // Deuxième étape : créer les relations.
      for (const relation of relations) {
        await creerRelation(nouvelId, {
          id_pers_cible: relation.id_pers_cible,
          type_relation: relation.type_relation,
          descr_relation: relation.descr_relation
        });
      }

      navigate(`/personnages/${nouvelId}`);

    } catch (error) {
      if (nouvelId !== null) {
        setErreur(
          "Le personnage a été créé, mais au moins une relation " +
          "n'a pas pu être enregistrée : " +
          error.message +
          " Consultez sa fiche pour vérifier les relations enregistrées."
        );
      } else {
        setErreur(error.message);
      }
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
        {/* Univers */}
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
            disabled={
              chargementUnivers ||
              enregistrement ||
              idPersonnageCree !== null
            }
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

        {/* Nom du personnage */}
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
            disabled={
              enregistrement ||
              idPersonnageCree !== null
            }
          />
        </div>

        {/* Description */}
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
            disabled={
              enregistrement ||
              idPersonnageCree !== null
            }
          />
        </div>

        {/* Histoire */}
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
            disabled={
              enregistrement ||
              idPersonnageCree !== null
            }
          />
        </div>

        {/* Factions associées */}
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
                        disabled={
                          enregistrement ||
                          idPersonnageCree !== null
                        }
                        onChange={(event) =>
                          modifierRoleFaction(
                            association.id_faction,
                            event.target.value
                          )
                        }
                        placeholder="Ex. : Cheffe, membre"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={
                        enregistrement ||
                        idPersonnageCree !== null
                      }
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

        {/* Ajouter une faction */}
        <section aria-labelledby="titre-ajouter-faction">
          <h2 id="titre-ajouter-faction">
            Ajouter une faction
          </h2>

          {!idUnivers && (
            <p>
              Sélectionnez un univers pour afficher ses factions.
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
              <p>Aucune autre faction disponible.</p>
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
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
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
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
                    onChange={(event) =>
                      setRoleFactionAjouter(event.target.value)
                    }
                    placeholder="Ex. : Capitaine, membre"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement ||
                    idPersonnageCree !== null ||
                    !idFactionAjouter
                  }
                  onClick={ajouterFaction}
                >
                  Ajouter la faction
                </button>
              </div>
            )}
        </section>

        {/* Événements associés */}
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
                      {evenement?.nom_even ??
                        "Événement introuvable"}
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
                        disabled={
                          enregistrement ||
                          idPersonnageCree !== null
                        }
                        onChange={(event) =>
                          modifierRoleEvenement(
                            association.id_even,
                            event.target.value
                          )
                        }
                        placeholder="Ex. : Éclaireur, invitée"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={
                        enregistrement ||
                        idPersonnageCree !== null
                      }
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

        {/* Ajouter un événement */}
        <section aria-labelledby="titre-ajouter-evenement">
          <h2 id="titre-ajouter-evenement">
            Ajouter un événement
          </h2>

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
              {" "}
              {erreurEvenements}
            </p>
          )}

          {idUnivers &&
            !chargementEvenements &&
            !erreurEvenements &&
            evenementsDisponibles.length === 0 && (
              <p>Aucun autre événement disponible.</p>
            )}

          {idUnivers &&
            !chargementEvenements &&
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
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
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
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
                    onChange={(event) =>
                      setRoleEvenementAjouter(event.target.value)
                    }
                    placeholder="Ex. : Commandante, témoin"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement ||
                    idPersonnageCree !== null ||
                    !idEvenementAjouter
                  }
                  onClick={ajouterEvenement}
                >
                  Ajouter l'événement
                </button>
              </div>
            )}
        </section>

        {/* Relations entre personnages */}
        <section aria-labelledby="titre-relations-personnage">
          <h2 id="titre-relations-personnage">
            Relations entre personnages
          </h2>

          <p>
            Créez des relations depuis ce nouveau personnage
            vers des personnages existants de son univers.
          </p>

          {relations.length === 0 ? (
            <p>Aucune relation sélectionnée.</p>
          ) : (
            <ul className="liste-elements">
              {relations.map((relation) => {
                const cible = personnagesUnivers.find(
                  (personnage) =>
                    personnage.id_pers === relation.id_pers_cible
                );

                return (
                  <li
                    key={
                      `${relation.id_pers_cible}-` +
                      relation.type_relation
                    }
                    className="carte-element"
                  >
                    <h3>
                      {cible?.nom_pers ??
                        "Personnage introuvable"}
                    </h3>

                    <p>
                      <strong>Type de relation :</strong>{" "}
                      {relation.type_relation}
                    </p>

                    {relation.descr_relation && (
                      <p>
                        <strong>Description :</strong>{" "}
                        {relation.descr_relation}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={
                        enregistrement ||
                        idPersonnageCree !== null
                      }
                      onClick={() =>
                        retirerRelation(
                          relation.id_pers_cible,
                          relation.type_relation
                        )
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

        {/* Ajouter une relation */}
        <section aria-labelledby="titre-ajouter-relation">
          <h2 id="titre-ajouter-relation">
            Ajouter une relation
          </h2>

          {!idUnivers && (
            <p>
              Sélectionnez un univers pour afficher
              les personnages disponibles.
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
            personnagesUnivers.length === 0 && (
              <p>
                Aucun autre personnage n'existe encore
                dans cet univers.
              </p>
            )}

          {idUnivers &&
            !chargementPersonnages &&
            !erreurPersonnages &&
            personnagesUnivers.length > 0 && (
              <div>
                <div>
                  <label htmlFor="personnage-cible">
                    Personnage cible
                  </label>

                  <select
                    id="personnage-cible"
                    value={idCibleAjouter}
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
                    onChange={(event) =>
                      setIdCibleAjouter(event.target.value)
                    }
                  >
                    <option value="">
                      Sélectionner un personnage
                    </option>

                    {personnagesUnivers.map((personnage) => (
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
                  <label htmlFor="type-relation">
                    Type de relation *
                  </label>

                  <input
                    id="type-relation"
                    type="text"
                    maxLength={100}
                    value={typeRelationAjouter}
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
                    onChange={(event) => {
                      setTypeRelationAjouter(event.target.value);
                      setErreurRelations("");
                    }}
                    placeholder="Ex. : Frère, Ennemi, Ami"
                    aria-invalid={Boolean(erreurRelations)}
                    aria-describedby={
                      erreurRelations
                        ? "erreur-type-relation"
                        : undefined
                    }
                  />
                </div>

                <div>
                  <label htmlFor="description-relation">
                    Description (facultative)
                  </label>

                  <textarea
                    id="description-relation"
                    value={descriptionRelationAjouter}
                    disabled={
                      enregistrement ||
                      idPersonnageCree !== null
                    }
                    onChange={(event) =>
                      setDescriptionRelationAjouter(
                        event.target.value
                      )
                    }
                    rows={3}
                  />
                </div>

                {/* Erreur de validation de la relation */}
                {erreurRelations && (
                  <p id="erreur-type-relation" role="alert">
                    Erreur : {erreurRelations}
                  </p>
                )}

                <button
                  type="button"
                  disabled={
                    enregistrement ||
                    idPersonnageCree !== null ||
                    !idCibleAjouter
                  }
                  onClick={ajouterRelation}
                >
                  Ajouter la relation
                </button>
              </div>
            )}
        </section>

        {/* Erreurs d'enregistrement */}
        {erreur && (
          <p role="alert">
            Erreur : {erreur}
          </p>
        )}

        {/* Accès au personnage en cas d'échec partiel */}
        {idPersonnageCree !== null && (
          <p>
            <Link to={`/personnages/${idPersonnageCree}`}>
              Consulter le personnage créé
            </Link>
            {" — "}
            <Link
              to={`/personnages/${idPersonnageCree}/modifier`}
            >
              Modifier ses relations
            </Link>
          </p>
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
            idPersonnageCree !== null ||
            chargementUnivers ||
            chargementFactions ||
            chargementEvenements ||
            chargementPersonnages ||
            Boolean(erreurFactions) ||
            Boolean(erreurEvenements) ||
            Boolean(erreurPersonnages) ||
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
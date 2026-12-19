import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  modifierPersonnage,
  listerPersonnages
} from "../services/personnages.js";

import { listerFactions } from "../services/factions.js";
import { listerEvenements } from "../services/evenements.js";

import {
  listerFactionsPersonnage
} from "../services/pers-factions.js";

import {
  listerEvenementsPersonnage
} from "../services/pers-evenements.js";

import {
  listerRelationsPersonnage,
  creerRelation,
  supprimerRelation
} from "../services/relations.js";

export default function ModifierPersonnage() {
  const { idPersonnage } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations du personnage.
  const [nomPersonnage, setNomPersonnage] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // Factions disponibles et associations existantes.
  const [factions, setFactions] = useState([]);
  const [associations, setAssociations] = useState([]);
  const [idFactionAjouter, setIdFactionAjouter] = useState("");
  const [roleFactionAjouter, setRoleFactionAjouter] =
    useState("");

  // Événements disponibles et associations existantes.
  const [evenements, setEvenements] = useState([]);
  const [associationsEvenements, setAssociationsEvenements] =
    useState([]);
  const [idEvenementAjouter, setIdEvenementAjouter] =
    useState("");
  const [roleEvenementAjouter, setRoleEvenementAjouter] =
    useState("");

  // Relations entre personnages.
  const [personnagesUnivers, setPersonnagesUnivers] = useState([]);
  const [relationsInitiales, setRelationsInitiales] = useState([]);
  const [relationsSelectionnees, setRelationsSelectionnees] =
    useState([]);

  const [idCibleAjouter, setIdCibleAjouter] = useState("");
  const [typeRelationAjouter, setTypeRelationAjouter] =
    useState("");
  const [
    descriptionRelationAjouter,
    setDescriptionRelationAjouter
  ] = useState("");

  const [erreurRelations, setErreurRelations] = useState("");

  // États du formulaire.
  const [chargement, setChargement] = useState(true);
  const [personnageCharge, setPersonnageCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger le personnage et ses associations.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setPersonnageCharge(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerPersonnage() {
      setChargement(true);
      setPersonnageCharge(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      setFactions([]);
      setAssociations([]);
      setEvenements([]);
      setAssociationsEvenements([]);
      setPersonnagesUnivers([]);
      setRelationsInitiales([]);
      setRelationsSelectionnees([]);

      setIdFactionAjouter("");
      setRoleFactionAjouter("");
      setIdEvenementAjouter("");
      setRoleEvenementAjouter("");
      setIdCibleAjouter("");
      setTypeRelationAjouter("");
      setDescriptionRelationAjouter("");
      setErreurRelations("");

      try {
        const donneesPersonnage =
          await obtenirPersonnage(idPersonnage);

        const personnage = donneesPersonnage.personnage;

        if (!personnage) {
          throw new Error("Personnage introuvable.");
        }

        const [
          donneesFactions,
          donneesAssociationsFactions,
          donneesEvenements,
          donneesAssociationsEvenements,
          donneesPersonnagesUnivers,
          donneesRelations
        ] = await Promise.all([
          listerFactions(personnage.id_univers),
          listerFactionsPersonnage(idPersonnage),
          listerEvenements(personnage.id_univers),
          listerEvenementsPersonnage(idPersonnage),
          listerPersonnages(personnage.id_univers),
          listerRelationsPersonnage(idPersonnage)
        ]);

        if (
          !Array.isArray(donneesFactions.factions) ||
          !Array.isArray(donneesAssociationsFactions.associations) ||
          !Array.isArray(donneesEvenements.evenements) ||
          !Array.isArray(donneesAssociationsEvenements.associations) ||
          !Array.isArray(donneesPersonnagesUnivers.personnages) ||
          !Array.isArray(donneesRelations.relations)
        ) {
          throw new Error(
            "Format des données d'association inattendu."
          );
        }

        const factionsDisponibles = donneesFactions.factions;
        const evenementsDisponibles =
          donneesEvenements.evenements;

        const factionsExistantes =
          donneesAssociationsFactions.associations.map(
            (association) => ({
              id_faction: association.id_faction,
              role_faction: association.role_faction ?? ""
            })
          );

        const evenementsExistants =
          donneesAssociationsEvenements.associations.map(
            (association) => ({
              id_even: association.id_even,
              role_even: association.role_even ?? ""
            })
          );

        // Vérifier les associations de l'univers.
        const idsFactions = new Set(
          factionsDisponibles.map(
            (faction) => faction.id_faction
          )
        );

        const idsEvenements = new Set(
          evenementsDisponibles.map(
            (evenement) => evenement.id_even
          )
        );

        if (
          factionsExistantes.some(
            (association) =>
              !idsFactions.has(association.id_faction)
          ) ||
          evenementsExistants.some(
            (association) =>
              !idsEvenements.has(association.id_even)
          )
        ) {
          throw new Error(
            "Certaines associations sont invalides pour cet univers."
          );
        }

        if (!actif) return;

        setNomPersonnage(personnage.nom_pers);
        setDescription(personnage.desc_pers ?? "");
        setHistoire(personnage.hist_pers ?? "");

        setFactions(factionsDisponibles);
        setAssociations(factionsExistantes);

        setEvenements(evenementsDisponibles);
        setAssociationsEvenements(evenementsExistants);

        setPersonnagesUnivers(
          donneesPersonnagesUnivers.personnages
        );

        setRelationsInitiales(donneesRelations.relations);
        setRelationsSelectionnees(donneesRelations.relations);

        setPersonnageCharge(true);
      } catch (error) {
        if (actif) setErreurChargement(error.message);
      } finally {
        if (actif) setChargement(false);
      }
    }

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Factions non encore associées.
  const factionsDisponibles = factions.filter(
    (faction) =>
      !associations.some(
        (association) =>
          association.id_faction === faction.id_faction
      )
  );

  // Événements non encore associés.
  const evenementsDisponibles = evenements.filter(
    (evenement) =>
      !associationsEvenements.some(
        (association) =>
          association.id_even === evenement.id_even
      )
  );

  // Relations orientées.
  const idSource = Number(idPersonnage);

  const relationsSortantes = relationsSelectionnees.filter(
    (relation) => relation.id_pers_source === idSource
  );

  const relationsEntrantes = relationsSelectionnees.filter(
    (relation) => relation.id_pers_cible === idSource
  );

  // Ajouter une relation localement.
  function ajouterRelation() {
    setErreurRelations("");

    const idCible = Number(idCibleAjouter);

    const cible = personnagesUnivers.find(
      (element) => element.id_pers === idCible
    );

    if (!cible || idCible === idSource) {
      setErreurRelations(
        "Sélectionnez un autre personnage de cet univers."
      );
      return;
    }

    const type = typeRelationAjouter.trim();

    // Validation explicite du nom obligatoire.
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

    // Éviter un doublon exact A -> B.
    if (
      relationsSelectionnees.some(
        (relation) =>
          relation.id_pers_source === idSource &&
          relation.id_pers_cible === idCible &&
          relation.type_relation === type
      )
    ) {
      setErreurRelations(
        "Cette relation existe déjà pour ces deux personnages."
      );
      return;
    }

    const cleLocale =
      `nouvelle-${Date.now()}-${Math.random()}`;

    setRelationsSelectionnees((precedentes) => [
      ...precedentes,
      {
        id_relation: cleLocale,
        id_pers_source: idSource,
        id_pers_cible: idCible,
        type_relation: type,
        descr_relation:
          descriptionRelationAjouter.trim() || null,
        source: {
          id_pers: idSource,
          nom_pers: nomPersonnage
        },
        cible: {
          id_pers: cible.id_pers,
          nom_pers: cible.nom_pers
        }
      }
    ]);

    setIdCibleAjouter("");
    setTypeRelationAjouter("");
    setDescriptionRelationAjouter("");
    setErreurRelations("");
  }

  // Retirer une relation localement.
  function retirerRelation(idRelation) {
    setRelationsSelectionnees((precedentes) =>
      precedentes.filter(
        (relation) =>
          relation.id_relation !== idRelation
      )
    );

    setErreurRelations("");
  }

  // Ajouter une faction.
  function ajouterFaction() {
    const id = Number(idFactionAjouter);

    const faction = factionsDisponibles.find(
      (element) => element.id_faction === id
    );

    if (!faction) {
      setErreurEnregistrement(
        "Veuillez sélectionner une faction."
      );
      return;
    }

    if (roleFactionAjouter.trim().length > 100) {
      setErreurEnregistrement(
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
    setErreurEnregistrement("");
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
      setErreurEnregistrement(
        "Veuillez sélectionner un événement."
      );
      return;
    }

    if (roleEvenementAjouter.trim().length > 100) {
      setErreurEnregistrement(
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
    setErreurEnregistrement("");
  }

  function retirerEvenement(idEvenement) {
    setAssociationsEvenements((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_even !== idEvenement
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

  // Enregistrer le personnage et ses associations.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargement ||
      !personnageCharge
    ) {
      return;
    }

    setErreurEnregistrement("");

    if (
      nomPersonnage.trim().length === 0 ||
      nomPersonnage.trim().length > 150
    ) {
      setErreurEnregistrement(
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
      setErreurEnregistrement(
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
      setErreurEnregistrement(
        "Le rôle dans un événement ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      // Enregistrer le personnage, les factions
      // et les événements.
      await modifierPersonnage(idPersonnage, {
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

      // Identifier les relations supprimées.
      const relationsRetirees = relationsInitiales.filter(
        (relation) =>
          !relationsSelectionnees.some(
            (selection) =>
              selection.id_relation === relation.id_relation
          )
      );

      // Identifier les nouvelles relations.
      const relationsAjoutees = relationsSelectionnees.filter(
        (relation) =>
          typeof relation.id_relation === "string"
      );

      // Supprimer les relations retirées.
      for (const relation of relationsRetirees) {
        await supprimerRelation(
          idPersonnage,
          relation.id_relation
        );
      }

      // Créer les relations ajoutées.
      for (const relation of relationsAjoutees) {
        await creerRelation(idPersonnage, {
          id_pers_cible: relation.id_pers_cible,
          type_relation: relation.type_relation,
          descr_relation: relation.descr_relation
        });
      }

      navigate(`/personnages/${idPersonnage}`);

    } catch (error) {
      // Certaines opérations peuvent avoir réussi.
      try {
        const donnees = await listerRelationsPersonnage(
          idPersonnage
        );

        if (Array.isArray(donnees.relations)) {
          setRelationsInitiales(donnees.relations);
          setRelationsSelectionnees(donnees.relations);
        }
      } catch {
        // Préserver l'erreur initiale.
      }

      setErreurEnregistrement(
        `${error.message} Certaines modifications ont pu être ` +
        "enregistrées. Vérifiez les relations avant de réessayer."
      );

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
          Vous devez être connecté pour modifier ce personnage.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/personnages/${idPersonnage}`}>
          Retour au personnage
        </Link>
      </p>

      <h1>Modifier un personnage</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && personnageCharge && (
        <form onSubmit={gererSoumission}>
          {/* Nom */}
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
              disabled={enregistrement}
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
              disabled={enregistrement}
            />
          </div>

          {/* Factions associées */}
          <section aria-labelledby="titre-factions-personnage">
            <h2 id="titre-factions-personnage">
              Factions associées
            </h2>

            <p>
              Ajoutez ou retirez des factions et modifiez
              la fonction du personnage dans chacune.
            </p>

            {associations.length === 0 ? (
              <p>
                Ce personnage n'appartient à aucune faction.
              </p>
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

          {/* Ajouter une faction */}
          <section aria-labelledby="titre-ajouter-faction">
            <h2 id="titre-ajouter-faction">
              Ajouter une faction
            </h2>

            <p>
              Sélectionnez une faction et saisissez
              la fonction du personnage avant de l'ajouter.
            </p>

            {factionsDisponibles.length === 0 ? (
              <p>Aucune autre faction disponible.</p>
            ) : (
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
                    placeholder="Ex. : Capitaine, membre"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement || !idFactionAjouter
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
              Ajoutez ou retirez des événements et modifiez
              le rôle du personnage dans chacun.
            </p>

            {associationsEvenements.length === 0 ? (
              <p>
                Ce personnage n'est associé à aucun événement.
              </p>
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
                          disabled={enregistrement}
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

          {/* Ajouter un événement */}
          <section aria-labelledby="titre-ajouter-evenement">
            <h2 id="titre-ajouter-evenement">
              Ajouter un événement
            </h2>

            <p>
              Sélectionnez un événement et précisez
              le rôle du personnage avant de l'ajouter.
            </p>

            {evenementsDisponibles.length === 0 ? (
              <p>Aucun autre événement disponible.</p>
            ) : (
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
                    placeholder="Ex. : Commandante, témoin"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement || !idEvenementAjouter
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
              Les ajouts et retraits seront enregistrés
              lorsque vous cliquerez sur
              « Enregistrer les modifications ».
            </p>

            <h3>Relations sortantes</h3>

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
                      <strong>Relation :</strong>{" "}
                      {relation.type_relation}
                    </p>

                    {relation.descr_relation && (
                      <p>{relation.descr_relation}</p>
                    )}

                    <button
                      type="button"
                      disabled={enregistrement}
                      onClick={() =>
                        retirerRelation(relation.id_relation)
                      }
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <h3>Relations entrantes</h3>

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
                      <strong>Relation :</strong>{" "}
                      {relation.type_relation}
                    </p>

                    {relation.descr_relation && (
                      <p>{relation.descr_relation}</p>
                    )}

                    <button
                      type="button"
                      disabled={enregistrement}
                      onClick={() =>
                        retirerRelation(relation.id_relation)
                      }
                    >
                      Retirer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Ajouter une relation */}
          <section aria-labelledby="titre-ajouter-relation">
            <h3 id="titre-ajouter-relation">
              Ajouter une relation sortante
            </h3>

            <p>
              La relation sera créée depuis ce personnage
              vers le personnage sélectionné.
            </p>

            <div>
              <label htmlFor="cible-relation">
                Personnage cible
              </label>

              <select
                id="cible-relation"
                value={idCibleAjouter}
                disabled={enregistrement}
                onChange={(event) =>
                  setIdCibleAjouter(event.target.value)
                }
              >
                <option value="">
                  Sélectionner un personnage
                </option>

                {personnagesUnivers
                  .filter(
                    (personnage) =>
                      personnage.id_pers !== idSource
                  )
                  .map((personnage) => (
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
                Nom de la relation *
              </label>

              <input
                id="type-relation"
                type="text"
                maxLength={100}
                value={typeRelationAjouter}
                disabled={enregistrement}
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
                disabled={enregistrement}
                onChange={(event) =>
                  setDescriptionRelationAjouter(
                    event.target.value
                  )
                }
                rows={3}
              />
            </div>

            {/* Erreur propre aux relations */}
            {erreurRelations && (
              <p id="erreur-type-relation" role="alert">
                Erreur : {erreurRelations}
              </p>
            )}

            <button
              type="button"
              disabled={
                enregistrement ||
                !idCibleAjouter
              }
              onClick={ajouterRelation}
            >
              Ajouter la relation
            </button>
          </section>

          {/* Erreurs d'enregistrement */}
          {erreurEnregistrement && (
            <p role="alert">
              Erreur d'enregistrement :{" "}
              {erreurEnregistrement}
            </p>
          )}

          {/* Enregistrement final */}
          <button
            type="submit"
            disabled={enregistrement}
          >
            {enregistrement
              ? "Enregistrement..."
              : "Enregistrer les modifications"}
          </button>
        </form>
      )}
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  modifierPersonnage
} from "../services/personnages.js";

import { listerFactions } from "../services/factions.js";
import { listerEvenements } from "../services/evenements.js";

import {
  listerFactionsPersonnage
} from "../services/pers-factions.js";

import {
  listerEvenementsPersonnage
} from "../services/pers-evenements.js";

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

  // États du formulaire.
  const [chargement, setChargement] = useState(true);
  const [personnageCharge, setPersonnageCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger le personnage, les factions, les événements
  // et toutes ses associations.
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

      setIdFactionAjouter("");
      setRoleFactionAjouter("");
      setIdEvenementAjouter("");
      setRoleEvenementAjouter("");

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
          donneesAssociationsEvenements
        ] = await Promise.all([
          listerFactions(personnage.id_univers),
          listerFactionsPersonnage(idPersonnage),
          listerEvenements(personnage.id_univers),
          listerEvenementsPersonnage(idPersonnage)
        ]);

        if (
          !Array.isArray(donneesFactions.factions) ||
          !Array.isArray(donneesAssociationsFactions.associations) ||
          !Array.isArray(donneesEvenements.evenements) ||
          !Array.isArray(donneesAssociationsEvenements.associations)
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

        // Vérifier que toutes les associations
        // correspondent à l'univers du personnage.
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

  // Factions qui ne sont pas encore associées.
  const factionsDisponibles = factions.filter(
    (faction) =>
      !associations.some(
        (association) =>
          association.id_faction === faction.id_faction
      )
  );

  // Événements qui ne sont pas encore associés.
  const evenementsDisponibles = evenements.filter(
    (evenement) =>
      !associationsEvenements.some(
        (association) =>
          association.id_even === evenement.id_even
      )
  );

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

      navigate(`/personnages/${idPersonnage}`);

    } catch (error) {
      setErreurEnregistrement(error.message);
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

          <section aria-labelledby="titre-ajouter-faction">
            <h2 id="titre-ajouter-faction">
              Ajouter une faction
            </h2>
            <p>
              Sélectionnez une faction et saisissez la fonction
              du personnage avant de l'ajouter.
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

          <section aria-labelledby="titre-ajouter-evenement">
            <h2 id="titre-ajouter-evenement">
              Ajouter un événement
            </h2>
            <p>
              Sélectionnez un événement et précisez le rôle
              du personnage avant de l'ajouter.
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
                  disabled={enregistrement || !idEvenementAjouter}
                  onClick={ajouterEvenement}
                >
                  Ajouter l'événement
                </button>
              </div>
            )}
          </section>

          {erreurEnregistrement && (
            <p role="alert">
              Erreur d'enregistrement :
              {" "}
              {erreurEnregistrement}
            </p>
          )}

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
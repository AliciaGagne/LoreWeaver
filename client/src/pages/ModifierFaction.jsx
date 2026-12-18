import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirFaction,
  modifierFaction
} from "../services/factions.js";

import { listerPersonnages } from "../services/personnages.js";
import { listerMembresFaction } from "../services/pers-factions.js";

export default function ModifierFaction() {
  const { idFaction } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations de la faction.
  const [nomFaction, setNomFaction] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  // Personnages et associations.
  const [personnages, setPersonnages] = useState([]);
  const [associations, setAssociations] = useState([]);

  // Informations du personnage à ajouter.
  const [idPersonnageAjouter, setIdPersonnageAjouter] =
    useState("");
  const [rolePersonnageAjouter, setRolePersonnageAjouter] =
    useState("");

  // États de chargement et d'enregistrement.
  const [chargement, setChargement] = useState(true);
  const [factionChargee, setFactionChargee] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes selon l'opération.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger la faction, les personnages et les associations.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setFactionChargee(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerFaction() {
      setChargement(true);
      setFactionChargee(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      setPersonnages([]);
      setAssociations([]);
      setIdPersonnageAjouter("");
      setRolePersonnageAjouter("");

      try {
        const donneesFaction = await obtenirFaction(idFaction);
        const faction = donneesFaction.faction;

        const [
          donneesPersonnages,
          donneesAssociations
        ] = await Promise.all([
          listerPersonnages(faction.id_univers),
          listerMembresFaction(idFaction)
        ]);

        if (
          !Array.isArray(donneesPersonnages.personnages) ||
          !Array.isArray(donneesAssociations.associations)
        ) {
          throw new Error(
            "Format des données d'association inattendu."
          );
        }

        const personnagesDisponibles =
          donneesPersonnages.personnages;

        const associationsExistantes =
          donneesAssociations.associations.map(
            (association) => ({
              id_pers: association.id_pers,
              role_faction: association.role_faction ?? ""
            })
          );

        // Vérifier que les associations correspondent
        // aux personnages disponibles dans cet univers.
        const identifiants = new Set(
          personnagesDisponibles.map(
            (personnage) => personnage.id_pers
          )
        );

        if (
          associationsExistantes.some(
            (association) =>
              !identifiants.has(association.id_pers)
          )
        ) {
          throw new Error(
            "Certaines associations sont invalides pour cet univers."
          );
        }

        if (actif) {
          setNomFaction(faction.nom_faction);
          setDescription(faction.desc_faction ?? "");
          setHistoire(faction.hist_faction ?? "");

          setPersonnages(personnagesDisponibles);
          setAssociations(associationsExistantes);
          setFactionChargee(true);
        }

      } catch (error) {
        if (actif) {
          setErreurChargement(error.message);
        }

      } finally {
        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerFaction();

    return () => {
      actif = false;
    };
  }, [idFaction, utilisateur, chargementAuth]);

  // Personnages non encore associés à cette faction.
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
      setErreurEnregistrement(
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

    // Réinitialiser les champs après l'ajout.
    setIdPersonnageAjouter("");
    setRolePersonnageAjouter("");
    setErreurEnregistrement("");
  }

  // Retirer un personnage de la faction.
  function retirerPersonnage(idPersonnage) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_pers !== idPersonnage
      )
    );
  }

  // Modifier le rôle d'un personnage déjà associé.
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

  // Enregistrer les modifications.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargement ||
      !factionChargee
    ) {
      return;
    }

    setErreurEnregistrement("");

    if (
      nomFaction.trim().length === 0 ||
      nomFaction.trim().length > 150
    ) {
      setErreurEnregistrement(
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
      setErreurEnregistrement(
        "Le rôle ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await modifierFaction(idFaction, {
        nom_faction: nomFaction.trim(),
        desc_faction: description.trim() || null,
        hist_faction: histoire.trim() || null,

        personnages: associations.map((association) => ({
          id_pers: association.id_pers,
          role_faction:
            association.role_faction.trim() || null
        }))
      });

      navigate(`/factions/${idFaction}`);

    } catch (error) {
      setErreurEnregistrement(error.message);

    } finally {
      setEnregistrement(false);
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
          Vous devez être connecté pour modifier cette faction.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/factions/${idFaction}`}>
          Retour à la faction
        </Link>
      </p>

      <h1>Modifier une faction</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && factionChargee && (
        <form onSubmit={gererSoumission}>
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
              Ajoutez ou retirez des personnages et modifiez
              leur rôle dans cette faction.
            </p>

            {associations.length === 0 ? (
              <p>
                Aucun personnage associé à cette faction.
              </p>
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
              Sélectionnez le personnage et précisez sa
              fonction avant de l'ajouter à cette faction.
            </p>

            {personnagesDisponibles.length === 0 ? (
              <p>
                Aucun autre personnage disponible.
              </p>
            ) : (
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
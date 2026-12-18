import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirPersonnage,
  modifierPersonnage
} from "../services/personnages.js";

import { listerFactions } from "../services/factions.js";
import {
  listerFactionsPersonnage
} from "../services/pers-factions.js";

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

  // Informations de la faction à ajouter.
  const [idFactionAjouter, setIdFactionAjouter] = useState("");
  const [roleFactionAjouter, setRoleFactionAjouter] =
    useState("");

  // États du formulaire.
  const [chargement, setChargement] = useState(true);
  const [personnageCharge, setPersonnageCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes selon l'opération.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger le personnage, les factions et les associations.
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
      setIdFactionAjouter("");
      setRoleFactionAjouter("");

      try {
        // Récupérer le personnage.
        const donneesPersonnage =
          await obtenirPersonnage(idPersonnage);

        const personnage = donneesPersonnage.personnage;

        // Charger les factions de son univers
        // et ses associations existantes.
        const [
          donneesFactions,
          donneesAssociations
        ] = await Promise.all([
          listerFactions(personnage.id_univers),
          listerFactionsPersonnage(idPersonnage)
        ]);

        if (
          !Array.isArray(donneesFactions.factions) ||
          !Array.isArray(donneesAssociations.associations)
        ) {
          throw new Error(
            "Format des données d'association inattendu."
          );
        }

        const factionsDisponibles =
          donneesFactions.factions;

        const associationsExistantes =
          donneesAssociations.associations.map(
            (association) => ({
              id_faction: association.id_faction,
              role_faction: association.role_faction ?? ""
            })
          );

        // Vérifier que les associations correspondent
        // bien aux factions de cet univers.
        const identifiants = new Set(
          factionsDisponibles.map(
            (faction) => faction.id_faction
          )
        );

        if (
          associationsExistantes.some(
            (association) =>
              !identifiants.has(association.id_faction)
          )
        ) {
          throw new Error(
            "Certaines associations sont invalides pour cet univers."
          );
        }

        if (actif) {
          setNomPersonnage(personnage.nom_pers);
          setDescription(personnage.desc_pers ?? "");
          setHistoire(personnage.hist_pers ?? "");

          setFactions(factionsDisponibles);
          setAssociations(associationsExistantes);

          setPersonnageCharge(true);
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

    chargerPersonnage();

    return () => {
      actif = false;
    };
  }, [idPersonnage, utilisateur, chargementAuth]);

  // Factions non encore associées au personnage.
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

    // Réinitialiser les champs après l'ajout.
    setIdFactionAjouter("");
    setRoleFactionAjouter("");
    setErreurEnregistrement("");
  }

  // Retirer une faction de la liste.
  function retirerFaction(idFaction) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_faction !== idFaction
      )
    );
  }

  // Modifier la fonction dans une faction existante.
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

  // Enregistrer les modifications.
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
        }))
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
              Sélectionnez une faction et saisissez la fonction
              du personnage avant de l'ajouter.
            </p>

            {factionsDisponibles.length === 0 ? (
              <p>
                Aucune autre faction disponible.
              </p>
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
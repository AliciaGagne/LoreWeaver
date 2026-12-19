import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirEvenement,
  modifierEvenement
} from "../services/evenements.js";

import { listerLieux } from "../services/lieux.js";
import { listerPersonnages } from "../services/personnages.js";

import {
  listerPersonnagesEvenement
} from "../services/pers-evenements.js";

export default function ModifierEvenement() {
  const { idEven } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Informations de l'événement.
  const [idUnivers, setIdUnivers] = useState(null);
  const [nomEvenement, setNomEvenement] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");
  const [dateFictive, setDateFictive] = useState("");
  const [ordreChrono, setOrdreChrono] = useState("");
  const [idLieu, setIdLieu] = useState("");

  // Lieux disponibles.
  const [lieux, setLieux] = useState([]);

  // Personnages de l'univers et associations existantes.
  const [personnages, setPersonnages] = useState([]);
  const [associations, setAssociations] = useState([]);

  // Champs pour ajouter un personnage.
  const [idPersonnageAjouter, setIdPersonnageAjouter] =
    useState("");
  const [rolePersonnageAjouter, setRolePersonnageAjouter] =
    useState("");

  // États du formulaire.
  const [chargement, setChargement] = useState(true);
  const [evenementCharge, setEvenementCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger l'événement, les lieux et les associations.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setEvenementCharge(false);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerEvenement() {
      setChargement(true);
      setEvenementCharge(false);
      setErreurChargement("");
      setErreurEnregistrement("");

      setLieux([]);
      setPersonnages([]);
      setAssociations([]);
      setIdPersonnageAjouter("");
      setRolePersonnageAjouter("");

      try {
        const donnees = await obtenirEvenement(idEven);
        const evenement = donnees.evenement;

        if (!evenement) {
          throw new Error("Événement introuvable.");
        }

        // Charger les données du même univers
        // et les associations existantes.
        const [
          donneesLieux,
          donneesPersonnages,
          donneesAssociations
        ] = await Promise.all([
          listerLieux(evenement.id_univers),
          listerPersonnages(evenement.id_univers),
          listerPersonnagesEvenement(idEven)
        ]);

        if (
          !Array.isArray(donneesLieux.lieux) ||
          !Array.isArray(donneesPersonnages.personnages) ||
          !Array.isArray(donneesAssociations.associations)
        ) {
          throw new Error(
            "Format des données de l'événement inattendu."
          );
        }

        const associationsExistantes =
          donneesAssociations.associations.map(
            (association) => ({
              id_pers: association.id_pers,
              role_even: association.role_even ?? ""
            })
          );

        // S'assurer que les personnages associés
        // appartiennent bien à l'univers.
        const identifiants = new Set(
          donneesPersonnages.personnages.map(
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
            "Certaines associations ne correspondent pas à cet univers."
          );
        }

        if (!actif) return;

        setIdUnivers(evenement.id_univers);
        setNomEvenement(evenement.nom_even);
        setDescription(evenement.desc_even ?? "");
        setHistoire(evenement.hist_even ?? "");
        setDateFictive(evenement.date_fictive ?? "");

        setOrdreChrono(
          evenement.ordre_chrono !== null &&
          evenement.ordre_chrono !== undefined
            ? String(evenement.ordre_chrono)
            : ""
        );

        setIdLieu(
          evenement.id_lieu !== null &&
          evenement.id_lieu !== undefined
            ? String(evenement.id_lieu)
            : ""
        );

        setLieux(donneesLieux.lieux);
        setPersonnages(donneesPersonnages.personnages);
        setAssociations(associationsExistantes);
        setEvenementCharge(true);

      } catch (error) {
        if (actif) {
          setErreurChargement(error.message);
        }
      } finally {
        if (actif) setChargement(false);
      }
    }

    chargerEvenement();

    return () => {
      actif = false;
    };
  }, [idEven, utilisateur, chargementAuth]);

  // Personnages qui ne sont pas encore associés.
  const personnagesDisponibles = personnages.filter(
    (personnage) =>
      !associations.some(
        (association) =>
          association.id_pers === personnage.id_pers
      )
  );

  // Ajouter un personnage à la liste locale.
  function ajouterPersonnage() {
    const id = Number(idPersonnageAjouter);

    const personnage = personnagesDisponibles.find(
      (element) => element.id_pers === id
    );

    if (!personnage) {
      setErreurEnregistrement(
        "Veuillez sélectionner un personnage."
      );
      return;
    }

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
        role_even: rolePersonnageAjouter.trim()
      }
    ]);

    setIdPersonnageAjouter("");
    setRolePersonnageAjouter("");
    setErreurEnregistrement("");
  }

  // Retirer uniquement l'association locale.
  function retirerPersonnage(idPersonnage) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_pers !== idPersonnage
      )
    );
  }

  // Modifier localement le rôle d'un personnage.
  function modifierRole(idPersonnage, role) {
    setAssociations((precedentes) =>
      precedentes.map((association) =>
        association.id_pers === idPersonnage
          ? { ...association, role_even: role }
          : association
      )
    );
  }

  // Enregistrer l'événement et la liste complète
  // des associations sélectionnées.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargement ||
      !evenementCharge
    ) {
      return;
    }

    setErreurEnregistrement("");

    if (
      nomEvenement.trim().length === 0 ||
      nomEvenement.trim().length > 150
    ) {
      setErreurEnregistrement(
        "Le nom de l'événement doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    if (dateFictive.trim().length > 100) {
      setErreurEnregistrement(
        "La date fictive ne doit pas dépasser 100 caractères."
      );
      return;
    }

    let ordre = null;

    if (ordreChrono.trim() !== "") {
      ordre = Number(ordreChrono);

      if (!Number.isSafeInteger(ordre)) {
        setErreurEnregistrement(
          "L'ordre chronologique doit être un nombre entier."
        );
        return;
      }
    }

    let lieuSelectionne = null;

    if (idLieu !== "") {
      lieuSelectionne = lieux.find(
        (lieu) => lieu.id_lieu === Number(idLieu)
      );

      if (!lieuSelectionne) {
        setErreurEnregistrement(
          "Veuillez sélectionner un lieu valide."
        );
        return;
      }
    }

    if (
      associations.some(
        (association) =>
          association.role_even.trim().length > 100
      )
    ) {
      setErreurEnregistrement(
        "Le rôle d'un personnage ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await modifierEvenement(idEven, {
        nom_even: nomEvenement.trim(),
        desc_even: description.trim() || null,
        hist_even: histoire.trim() || null,
        date_fictive: dateFictive.trim() || null,
        ordre_chrono: ordre,
        id_lieu: lieuSelectionne?.id_lieu ?? null,

        personnages: associations.map((association) => ({
          id_pers: association.id_pers,
          role_even: association.role_even.trim() || null
        }))
      });

      navigate(`/evenements/${idEven}`);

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
        <p>Vous devez être connecté pour modifier cet événement.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to={`/evenements/${idEven}`}>
          Retour à l'événement
        </Link>
      </p>

      <h1>Modifier un événement</h1>

      {chargement && (
        <p>Chargement des informations...</p>
      )}

      {erreurChargement && (
        <p role="alert">
          Erreur de chargement : {erreurChargement}
        </p>
      )}

      {!chargement && evenementCharge && (
        <form onSubmit={gererSoumission}>
          <div>
            <label htmlFor="nom-evenement">
              Nom de l'événement *
            </label>
            <input
              id="nom-evenement"
              type="text"
              value={nomEvenement}
              onChange={(event) =>
                setNomEvenement(event.target.value)
              }
              maxLength={150}
              required
              disabled={enregistrement}
            />
          </div>

          <div>
            <label htmlFor="description-evenement">
              Description
            </label>
            <textarea
              id="description-evenement"
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              rows={4}
              disabled={enregistrement}
            />
          </div>

          <div>
            <label htmlFor="histoire-evenement">
              Histoire de l'événement
            </label>
            <textarea
              id="histoire-evenement"
              value={histoire}
              onChange={(event) =>
                setHistoire(event.target.value)
              }
              rows={6}
              disabled={enregistrement}
            />
          </div>

          <div>
            <label htmlFor="date-fictive">
              Date fictive
            </label>
            <input
              id="date-fictive"
              type="text"
              value={dateFictive}
              onChange={(event) =>
                setDateFictive(event.target.value)
              }
              maxLength={100}
              disabled={enregistrement}
            />
          </div>

          <div>
            <label htmlFor="ordre-chrono">
              Ordre chronologique
            </label>
            <input
              id="ordre-chrono"
              type="number"
              step="1"
              value={ordreChrono}
              onChange={(event) =>
                setOrdreChrono(event.target.value)
              }
              disabled={enregistrement}
            />
          </div>

          <div>
            <label htmlFor="lieu-evenement">
              Lieu associé
            </label>
            <select
              id="lieu-evenement"
              value={idLieu}
              onChange={(event) =>
                setIdLieu(event.target.value)
              }
              disabled={enregistrement}
            >
              <option value="">Aucun lieu associé</option>
              {lieux.map((lieu) => (
                <option
                  key={lieu.id_lieu}
                  value={lieu.id_lieu}
                >
                  {lieu.nom_lieu}
                </option>
              ))}
            </select>

            {lieux.length === 0 && (
              <p>Aucun lieu disponible dans cet univers.</p>
            )}
          </div>

          {/* Personnages actuellement associés. */}
          <section aria-labelledby="titre-personnages-evenement">
            <h2 id="titre-personnages-evenement">
              Personnages associés
            </h2>

            <p>
              Ajoutez ou retirez des personnages et modifiez
              leur rôle dans cet événement.
            </p>

            {associations.length === 0 ? (
              <p>Aucun personnage associé à cet événement.</p>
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
                          htmlFor={`role-even-${association.id_pers}`}
                        >
                          Rôle dans l'événement
                        </label>

                        <input
                          id={`role-even-${association.id_pers}`}
                          type="text"
                          value={association.role_even}
                          maxLength={100}
                          disabled={enregistrement}
                          onChange={(event) =>
                            modifierRole(
                              association.id_pers,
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

          {/* Ajouter un personnage à la sélection. */}
          <section aria-labelledby="titre-ajouter-personnage">
            <h2 id="titre-ajouter-personnage">
              Ajouter un personnage
            </h2>

            <p>
              Sélectionnez un personnage et précisez son rôle
              avant de l'ajouter.
            </p>

            {personnagesDisponibles.length === 0 ? (
              <p>Aucun autre personnage disponible.</p>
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
                    Rôle dans l'événement (facultatif)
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
                    placeholder="Ex. : Éclaireur, invitée"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    enregistrement || !idPersonnageAjouter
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

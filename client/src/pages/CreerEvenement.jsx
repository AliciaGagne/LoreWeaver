import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerEvenement } from "../services/evenements.js";
import { listerUnivers } from "../services/univers.js";
import { listerLieux } from "../services/lieux.js";
import { listerPersonnages } from "../services/personnages.js";

export default function CreerEvenement() {
  const navigate = useNavigate();
  const [parametres] = useSearchParams();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Univers disponibles.
  const [univers, setUnivers] = useState([]);
  const [idUnivers, setIdUnivers] = useState(
    () => parametres.get("univers") ?? ""
  );
  const [chargementUnivers, setChargementUnivers] = useState(true);

  // Lieux de l'univers sélectionné.
  const [lieux, setLieux] = useState([]);
  const [idLieu, setIdLieu] = useState("");
  const [chargementLieux, setChargementLieux] = useState(false);
  const [erreurLieux, setErreurLieux] = useState("");

  // Personnages de l'univers sélectionné.
  const [personnages, setPersonnages] = useState([]);
  const [chargementPersonnages, setChargementPersonnages] =
    useState(false);
  const [erreurPersonnages, setErreurPersonnages] = useState("");

  // Associations à enregistrer avec l'événement.
  const [associations, setAssociations] = useState([]);
  const [idPersonnageAjouter, setIdPersonnageAjouter] =
    useState("");
  const [rolePersonnageAjouter, setRolePersonnageAjouter] =
    useState("");

  // Champs du formulaire.
  const [nomEvenement, setNomEvenement] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");
  const [dateFictive, setDateFictive] = useState("");
  const [ordreChrono, setOrdreChrono] = useState("");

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

        if (!Array.isArray(donnees.univers)) {
          throw new Error(
            "Format de la liste des univers inattendu."
          );
        }

        if (actif) {
          setUnivers(donnees.univers);
        }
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

  // Charger les lieux et les personnages quand l'univers change.
  useEffect(() => {
    let actif = true;

    setIdLieu("");
    setLieux([]);
    setPersonnages([]);
    setAssociations([]);
    setIdPersonnageAjouter("");
    setRolePersonnageAjouter("");
    setErreurLieux("");
    setErreurPersonnages("");

    if (chargementAuth || !utilisateur || !idUnivers) {
      setChargementLieux(false);
      setChargementPersonnages(false);
      return;
    }

    async function chargerLieux() {
      setChargementLieux(true);

      try {
        const donnees = await listerLieux(idUnivers);

        if (!Array.isArray(donnees.lieux)) {
          throw new Error(
            "Format de la liste des lieux inattendu."
          );
        }

        if (actif) setLieux(donnees.lieux);
      } catch (error) {
        if (actif) setErreurLieux(error.message);
      } finally {
        if (actif) setChargementLieux(false);
      }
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

        if (actif) setPersonnages(donnees.personnages);
      } catch (error) {
        if (actif) setErreurPersonnages(error.message);
      } finally {
        if (actif) setChargementPersonnages(false);
      }
    }

    chargerLieux();
    chargerPersonnages();

    return () => {
      actif = false;
    };
  }, [idUnivers, utilisateur, chargementAuth]);

  // Ne proposer que les personnages non associés.
  const personnagesDisponibles = personnages.filter(
    (personnage) =>
      !associations.some(
        (association) =>
          association.id_pers === personnage.id_pers
      )
  );

  function ajouterPersonnage() {
    const id = Number(idPersonnageAjouter);

    const personnage = personnagesDisponibles.find(
      (element) => element.id_pers === id
    );

    if (!personnage) {
      setErreur("Veuillez sélectionner un personnage.");
      return;
    }

    if (rolePersonnageAjouter.trim().length > 100) {
      setErreur("Le rôle ne peut pas dépasser 100 caractères.");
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
    setErreur("");
  }

  function retirerPersonnage(idPersonnage) {
    setAssociations((precedentes) =>
      precedentes.filter(
        (association) =>
          association.id_pers !== idPersonnage
      )
    );
  }

  function modifierRole(idPersonnage, role) {
    setAssociations((precedentes) =>
      precedentes.map((association) =>
        association.id_pers === idPersonnage
          ? { ...association, role_even: role }
          : association
      )
    );
  }

  // Enregistrer le nouvel événement et ses associations.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers ||
      chargementLieux ||
      chargementPersonnages ||
      erreurLieux ||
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
      nomEvenement.trim().length === 0 ||
      nomEvenement.trim().length > 150
    ) {
      setErreur(
        "Le nom de l'événement doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    if (dateFictive.trim().length > 100) {
      setErreur(
        "La date fictive ne doit pas dépasser 100 caractères."
      );
      return;
    }

    let ordre = null;

    if (ordreChrono.trim() !== "") {
      ordre = Number(ordreChrono);

      if (!Number.isSafeInteger(ordre)) {
        setErreur(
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
        setErreur("Veuillez sélectionner un lieu valide.");
        return;
      }
    }

    if (
      associations.some(
        (association) => association.role_even.trim().length > 100
      )
    ) {
      setErreur(
        "Le rôle d'un personnage ne peut pas dépasser 100 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      const donnees = await creerEvenement(id, {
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

      navigate(`/evenements/${donnees.evenement.id_even}`);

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
        <p>Vous devez être connecté pour créer un événement.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer un événement</h1>

      <p>
        <Link to="/evenements">Retour à mes événements</Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="univers-evenement">Univers *</label>
          <select
            id="univers-evenement"
            value={idUnivers}
            onChange={(event) => setIdUnivers(event.target.value)}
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
          <label htmlFor="nom-evenement">
            Nom de l'événement *
          </label>
          <input
            id="nom-evenement"
            type="text"
            value={nomEvenement}
            onChange={(event) => setNomEvenement(event.target.value)}
            maxLength={150}
            required
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="description-evenement">Description</label>
          <textarea
            id="description-evenement"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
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
            onChange={(event) => setHistoire(event.target.value)}
            rows={6}
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="date-fictive">Date fictive</label>
          <input
            id="date-fictive"
            type="text"
            value={dateFictive}
            onChange={(event) => setDateFictive(event.target.value)}
            maxLength={100}
            placeholder="Ex. : 15e jour du printemps, an 125"
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="ordre-chrono">Ordre chronologique</label>
          <input
            id="ordre-chrono"
            type="number"
            step="1"
            value={ordreChrono}
            onChange={(event) => setOrdreChrono(event.target.value)}
            placeholder="Ex. : 1"
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="lieu-evenement">Lieu associé</label>
          <select
            id="lieu-evenement"
            value={idLieu}
            onChange={(event) => setIdLieu(event.target.value)}
            disabled={!idUnivers || chargementLieux || enregistrement}
          >
            <option value="">Aucun lieu associé</option>
            {lieux.map((lieu) => (
              <option key={lieu.id_lieu} value={lieu.id_lieu}>
                {lieu.nom_lieu}
              </option>
            ))}
          </select>

          {chargementLieux && <p>Chargement des lieux...</p>}

          {erreurLieux && (
            <p role="alert">
              Erreur lors du chargement des lieux : {erreurLieux}
            </p>
          )}

          {idUnivers && !chargementLieux &&
            !erreurLieux && lieux.length === 0 && (
              <p>Aucun lieu disponible dans cet univers.</p>
            )}
        </div>

        {/* Associations sélectionnées avant l'enregistrement. */}
        <section aria-labelledby="titre-personnages-evenement">
          <h2 id="titre-personnages-evenement">
            Personnages associés
          </h2>
          <p>
            Personnages qui participeront à cet événement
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
                      {personnage?.nom_pers ?? "Personnage introuvable"}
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
            Sélectionnez un personnage et indiquez son rôle
            avant de l'ajouter.
          </p>

          {!idUnivers && (
            <p>Sélectionnez un univers pour afficher ses personnages.</p>
          )}

          {chargementPersonnages && (
            <p>Chargement des personnages...</p>
          )}

          {erreurPersonnages && (
            <p role="alert">
              Erreur lors du chargement des personnages :
              {" "}{erreurPersonnages}
            </p>
          )}

          {idUnivers && !chargementPersonnages &&
            !erreurPersonnages &&
            personnagesDisponibles.length === 0 && (
              <p>Aucun autre personnage disponible.</p>
            )}

          {idUnivers && !chargementPersonnages &&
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
                    placeholder="Ex. : Commandante, témoin"
                  />
                </div>

                <button
                  type="button"
                  disabled={enregistrement || !idPersonnageAjouter}
                  onClick={ajouterPersonnage}
                >
                  Ajouter le personnage
                </button>
              </div>
            )}
        </section>

        {erreur && (
          <p role="alert">Erreur : {erreur}</p>
        )}

        {!chargementUnivers && univers.length === 0 && !erreur && (
          <p>
            Vous devez créer un univers avant de pouvoir
            y ajouter des événements.{" "}
            <Link to="/univers/creer">Créer un univers</Link>
          </p>
        )}

        <button
          type="submit"
          disabled={
            enregistrement ||
            chargementUnivers ||
            chargementLieux ||
            chargementPersonnages ||
            Boolean(erreurLieux) ||
            Boolean(erreurPersonnages) ||
            univers.length === 0
          }
        >
          {enregistrement
            ? "Création en cours..."
            : "Créer l'événement"}
        </button>
      </form>
    </main>
  );
}
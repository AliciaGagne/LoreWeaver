import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import { creerEvenement } from "../services/evenements.js";
import { listerUnivers } from "../services/univers.js";
import { listerLieux } from "../services/lieux.js";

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
  const [chargementUnivers, setChargementUnivers] =
    useState(true);

  // Lieux disponibles dans l'univers sélectionné.
  const [lieux, setLieux] = useState([]);
  const [idLieu, setIdLieu] = useState("");
  const [chargementLieux, setChargementLieux] =
    useState(false);
  const [erreurLieux, setErreurLieux] = useState("");

  // Champs du formulaire.
  const [nomEvenement, setNomEvenement] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");
  const [dateFictive, setDateFictive] = useState("");
  const [ordreChrono, setOrdreChrono] = useState("");

  // États du formulaire.
  const [enregistrement, setEnregistrement] =
    useState(false);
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

  // Charger les lieux lorsque l'univers change.
  useEffect(() => {
    let actif = true;

    setIdLieu("");
    setLieux([]);
    setErreurLieux("");

    if (!idUnivers) {
      setChargementLieux(false);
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

        if (actif) {
          setLieux(donnees.lieux);
        }

      } catch (error) {
        if (actif) {
          setErreurLieux(error.message);
        }

      } finally {
        if (actif) {
          setChargementLieux(false);
        }
      }
    }

    chargerLieux();

    return () => {
      actif = false;
    };
  }, [idUnivers]);

  // Enregistrer le nouvel événement.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers ||
      chargementLieux
    ) {
      return;
    }

    setErreur("");

    // Vérifier l'univers sélectionné.
    const id = Number(idUnivers);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Veuillez sélectionner un univers.");
      return;
    }

    // Vérifier le nom de l'événement.
    if (
      nomEvenement.trim().length === 0 ||
      nomEvenement.trim().length > 150
    ) {
      setErreur(
        "Le nom de l'événement doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    // Vérifier la date fictive.
    if (dateFictive.trim().length > 100) {
      setErreur(
        "La date fictive ne doit pas dépasser 100 caractères."
      );
      return;
    }

    // Vérifier l'ordre chronologique.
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

    // Vérifier le lieu sélectionné.
    let lieuSelectionne = null;

    if (idLieu !== "") {
      const id = Number(idLieu);

      lieuSelectionne = lieux.find(
        (lieu) => lieu.id_lieu === id
      );

      if (!lieuSelectionne) {
        setErreur(
          "Veuillez sélectionner un lieu valide."
        );
        return;
      }
    }

    setEnregistrement(true);

    try {
      const donnees = await creerEvenement(
        Number(idUnivers),
        {
          nom_even: nomEvenement.trim(),
          desc_even: description.trim() || null,
          hist_even: histoire.trim() || null,
          date_fictive: dateFictive.trim() || null,
          ordre_chrono: ordre,
          id_lieu: lieuSelectionne?.id_lieu ?? null
        }
      );

      // Ouvrir la fiche du nouvel événement.
      navigate(
        `/evenements/${donnees.evenement.id_even}`
      );

    } catch (error) {
      setErreur(error.message);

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
          Vous devez être connecté pour créer un événement.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer un événement</h1>

      <p>
        <Link to="/evenements">
          Retour à mes événements
        </Link>
      </p>

      <form onSubmit={gererSoumission}>

        {/* UNIVERS */}

        <div>
          <label htmlFor="univers-evenement">
            Univers *
          </label>

          <select
            id="univers-evenement"
            value={idUnivers}
            onChange={(event) =>
              setIdUnivers(event.target.value)
            }
            required
            disabled={chargementUnivers}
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

        {/* NOM */}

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
          />
        </div>

        {/* DESCRIPTION */}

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
          />
        </div>

        {/* HISTOIRE */}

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
          />
        </div>

        {/* DATE FICTIVE */}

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
            placeholder="Ex. : 15e jour du printemps, an 125"
          />
        </div>

        {/* ORDRE CHRONOLOGIQUE */}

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
            placeholder="Ex. : 1"
          />
        </div>

        {/* LIEU ASSOCIE */}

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
            disabled={!idUnivers || chargementLieux}
          >
            <option value="">
              Aucun lieu associé
            </option>

            {lieux.map((lieu) => (
              <option
                key={lieu.id_lieu}
                value={lieu.id_lieu}
              >
                {lieu.nom_lieu}
              </option>
            ))}
          </select>

          {chargementLieux && (
            <p>Chargement des lieux...</p>
          )}

          {erreurLieux && (
            <p role="alert">
              Erreur lors du chargement des lieux :
              {" "}
              {erreurLieux}
            </p>
          )}

          {idUnivers &&
            !chargementLieux &&
            !erreurLieux &&
            lieux.length === 0 && (
              <p>
                Aucun lieu disponible dans cet univers.
              </p>
            )}
        </div>

        {/* ERREURS */}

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
              y ajouter des événements.
              {" "}
              <Link to="/univers/creer">
                Créer un univers
              </Link>
            </p>
          )}

        {/* BOUTON */}

        <button
          type="submit"
          disabled={
            enregistrement ||
            chargementUnivers ||
            chargementLieux ||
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

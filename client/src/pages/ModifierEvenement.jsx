import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";

import {
  obtenirEvenement,
  modifierEvenement
} from "../services/evenements.js";

import { listerLieux } from "../services/lieux.js";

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
  const [chargementLieux, setChargementLieux] = useState(false);

  // États du formulaire.
  const [chargement, setChargement] = useState(true);
  const [evenementCharge, setEvenementCharge] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);

  // Erreurs distinctes.
  const [erreurChargement, setErreurChargement] = useState("");
  const [erreurEnregistrement, setErreurEnregistrement] =
    useState("");

  // Charger l'événement et ses lieux disponibles.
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

      try {
        const donnees = await obtenirEvenement(idEven);
        const evenement = donnees.evenement;

        // Charger les lieux du même univers.
        setChargementLieux(true);

        const donneesLieux = await listerLieux(
          evenement.id_univers
        );

        if (!Array.isArray(donneesLieux.lieux)) {
          throw new Error(
            "Format de la liste des lieux inattendu."
          );
        }

        if (actif) {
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
          setEvenementCharge(true);
        }

      } catch (error) {
        if (actif) {
          setErreurChargement(error.message);
        }

      } finally {
        if (actif) {
          setChargement(false);
          setChargementLieux(false);
        }
      }
    }

    chargerEvenement();

    return () => {
      actif = false;
    };
  }, [idEven, utilisateur, chargementAuth]);

  // Enregistrer les modifications.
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

    // Validation du nom.
    if (
      nomEvenement.trim().length === 0 ||
      nomEvenement.trim().length > 150
    ) {
      setErreurEnregistrement(
        "Le nom de l'événement doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    // Validation de la date fictive.
    if (dateFictive.trim().length > 100) {
      setErreurEnregistrement(
        "La date fictive ne doit pas dépasser 100 caractères."
      );
      return;
    }

    // Validation de l'ordre chronologique.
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

    // Vérifier le lieu sélectionné.
    let lieuSelectionne = null;

    if (idLieu !== "") {
      const id = Number(idLieu);

      lieuSelectionne = lieux.find(
        (lieu) => lieu.id_lieu === id
      );

      if (!lieuSelectionne) {
        setErreurEnregistrement(
          "Veuillez sélectionner un lieu valide."
        );
        return;
      }
    }

    setEnregistrement(true);

    try {
      await modifierEvenement(idEven, {
        nom_even: nomEvenement.trim(),
        desc_even: description.trim() || null,
        hist_even: histoire.trim() || null,
        date_fictive: dateFictive.trim() || null,
        ordre_chrono: ordre,
        id_lieu: lieuSelectionne?.id_lieu ?? null
      });

      // Retourner à la fiche de l'événement.
      navigate(`/evenements/${idEven}`);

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
          Vous devez être connecté pour modifier cet événement.
        </p>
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
              disabled={chargementLieux}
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

            {lieux.length === 0 && !chargementLieux && (
              <p>
                Aucun lieu disponible dans cet univers.
              </p>
            )}
          </div>

          {/* ERREURS */}

          {erreurEnregistrement && (
            <p role="alert">
              Erreur d'enregistrement :
              {" "}
              {erreurEnregistrement}
            </p>
          )}

          {/* BOUTON */}

          <button
            type="submit"
            disabled={enregistrement || chargementLieux}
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

import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerLieu } from "../services/lieux.js";
import { listerUnivers } from "../services/univers.js";

export default function CreerLieu() {
  const navigate = useNavigate();
  const [parametres] = useSearchParams();

  // Univers présélectionné dans l'URL.
  const universPreselectionne = parametres.get("univers");

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  // Univers disponibles.
  const [univers, setUnivers] = useState([]);

  const [idUnivers, setIdUnivers] = useState(
    universPreselectionne ?? ""
  );

  const [chargementUnivers, setChargementUnivers] = useState(true);

  // Champs du formulaire.
  const [nomLieu, setNomLieu] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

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

  // Gérer la création du lieu.
  async function gererSoumission(event) {
    event.preventDefault();

    if (
      enregistrement ||
      chargementUnivers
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

    // Vérifier le nom du lieu.
    if (
      nomLieu.trim().length === 0 ||
      nomLieu.trim().length > 150
    ) {
      setErreur(
        "Le nom du lieu doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await creerLieu(id, {
        nom_lieu: nomLieu.trim(),
        desc_lieu: description.trim() || null,
        hist_lieu: histoire.trim() || null
      });

      // Retour à la gestion centralisée des lieux.
      navigate(
        `/lieux?univers=${encodeURIComponent(id)}`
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
          Vous devez être connecté pour créer un lieu.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer un lieu</h1>

      <p>
        <Link to="/lieux">
          Retour à mes lieux
        </Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="univers-lieu">
            Univers *
          </label>

          <select
            id="univers-lieu"
            value={idUnivers}
            onChange={(event) =>
              setIdUnivers(event.target.value)
            }
            required
            disabled={chargementUnivers || enregistrement}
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

        <div>
          <label htmlFor="nom-lieu">
            Nom du lieu *
          </label>

          <input
            id="nom-lieu"
            type="text"
            value={nomLieu}
            onChange={(event) =>
              setNomLieu(event.target.value)
            }
            maxLength={150}
            required
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="description-lieu">
            Description
          </label>

          <textarea
            id="description-lieu"
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
            rows={4}
            disabled={enregistrement}
          />
        </div>

        <div>
          <label htmlFor="histoire-lieu">
            Histoire du lieu
          </label>

          <textarea
            id="histoire-lieu"
            value={histoire}
            onChange={(event) =>
              setHistoire(event.target.value)
            }
            rows={6}
            disabled={enregistrement}
          />
        </div>

        {erreur && (
          <p role="alert">
            Erreur : {erreur}
          </p>
        )}

        {!chargementUnivers &&
          univers.length === 0 &&
          !erreur && (
            <p>
              Vous devez créer un univers avant
              de pouvoir y ajouter des lieux.
              {" "}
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
            univers.length === 0
          }
        >
          {enregistrement
            ? "Création en cours..."
            : "Créer le lieu"}
        </button>
      </form>
    </main>
  );
}
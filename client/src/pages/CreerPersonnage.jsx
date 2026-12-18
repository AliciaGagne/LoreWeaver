import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerPersonnage } from "../services/personnages.js";
import { listerUnivers } from "../services/univers.js";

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

  // Champs du formulaire.
  const [nomPersonnage, setNomPersonnage] = useState("");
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

  // Gérer la création du personnage.
  async function gererSoumission(event) {
    event.preventDefault();

    if (enregistrement) return;

    setErreur("");

    // Vérifier l'univers sélectionné.
    const id = Number(idUnivers);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Veuillez sélectionner un univers.");
      return;
    }

    // Vérifier le nom du personnage.
    if (
      nomPersonnage.trim().length === 0 ||
      nomPersonnage.trim().length > 150
    ) {
      setErreur(
        "Le nom du personnage doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await creerPersonnage(id, {
        nom_pers: nomPersonnage.trim(),
        desc_pers: description.trim() || null,
        hist_pers: histoire.trim() || null
      });

      // Retour à la liste des personnages.
      navigate(
        `/personnages?univers=${encodeURIComponent(id)}`
      );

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
              de pouvoir y ajouter des personnages.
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
            : "Créer le personnage"}
        </button>
      </form>
    </main>
  );
}
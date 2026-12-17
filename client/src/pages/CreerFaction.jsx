import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { creerFaction } from "../services/factions.js";
import { listerUnivers } from "../services/univers.js";

export default function CreerFaction() {
  const navigate = useNavigate();
  const [parametres] = useSearchParams();

  const universPreselectionne = parametres.get("univers");

  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState([]);
  const [idUnivers, setIdUnivers] = useState(
    universPreselectionne ?? ""
  );
  const [chargementUnivers, setChargementUnivers] = useState(true);

  const [nomFaction, setNomFaction] = useState("");
  const [description, setDescription] = useState("");
  const [histoire, setHistoire] = useState("");

  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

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

  async function gererSoumission(event) {
    event.preventDefault();

    if (enregistrement) return;

    setErreur("");

    const id = Number(idUnivers);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Veuillez sélectionner un univers.");
      return;
    }

    if (
      nomFaction.trim().length === 0 ||
      nomFaction.trim().length > 150
    ) {
      setErreur(
        "Le nom de la faction doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    setEnregistrement(true);

    try {
      await creerFaction(id, {
        nom_faction: nomFaction.trim(),
        desc_faction: description.trim() || null,
        hist_faction: histoire.trim() || null
      });

      navigate(`/factions?univers=${id}`);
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
        <p>Vous devez être connecté pour créer une faction.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Créer une faction</h1>

      <p>
        <Link to="/factions">Retour à mes factions</Link>
      </p>

      <form onSubmit={gererSoumission}>
        <div>
          <label htmlFor="univers-faction">
            Univers *
          </label>

          <select
            id="univers-faction"
            value={idUnivers}
            onChange={(event) => setIdUnivers(event.target.value)}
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
          <label htmlFor="nom-faction">
            Nom de la faction *
          </label>

          <input
            id="nom-faction"
            type="text"
            value={nomFaction}
            onChange={(event) => setNomFaction(event.target.value)}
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
            onChange={(event) => setDescription(event.target.value)}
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
            onChange={(event) => setHistoire(event.target.value)}
            rows={6}
          />
        </div>

        {erreur && (
          <p role="alert">Erreur : {erreur}</p>
        )}

        {!chargementUnivers && univers.length === 0 && !erreur && (
          <p>
            Vous devez créer un univers avant de pouvoir y ajouter
            des factions.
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
            : "Créer la faction"}
        </button>
      </form>
    </main>
  );
}
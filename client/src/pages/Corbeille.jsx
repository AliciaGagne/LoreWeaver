import { useEffect, useState } from "react";
import { Link } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import {
  obtenirUniversArchives,
  restaurerUnivers,
  supprimerUniversDefinitivement
} from "../services/univers.js";

const SEPT_JOURS_MS = 7 * 24 * 60 * 60 * 1000;

export default function Corbeille() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [idRestauration, setIdRestauration] = useState(null);
  const [idSuppression, setIdSuppression] = useState(null);

  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setUnivers([]);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerCorbeille() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await obtenirUniversArchives();

        if (actif) {
          setUnivers(donnees.univers);
        }
      } catch (error) {
        if (actif) {
          setErreur(error.message);
        }
      } finally {
        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerCorbeille();

    return () => {
      actif = false;
    };
  }, [utilisateur, chargementAuth]);

  // Restaurer un univers archivé.
  async function gererRestauration(id) {
    if (idRestauration !== null || idSuppression !== null) return;

    setIdRestauration(id);
    setErreur("");

    try {
      await restaurerUnivers(id);

      // Retirer l'univers restauré de la corbeille.
      setUnivers((actuels) =>
        actuels.filter(
          (element) => element.id_univers !== id
        )
      );
    } catch (error) {
      setErreur(error.message);
    } finally {
      setIdRestauration(null);
    }
  }

  async function gererSuppression(id, nomUnivers) {
    if (idSuppression !== null || idRestauration !== null) {
        return;
    }

    const confirmation = window.confirm(
        `Voulez-vous supprimer définitivement "${nomUnivers}" ?\n\n` +
        "Cette action est irréversible. Toutes les données " +
        "associées à cet univers seront supprimées."
    );

    if (!confirmation) {
        return;
    }

    setIdSuppression(id);
    setErreur("");

    try {
        await supprimerUniversDefinitivement(id);

        // Retirer l'univers supprimé de la liste.
        setUnivers((actuels) =>
        actuels.filter((element) => element.id_univers !== id)
        );

    } catch (error) {
        setErreur(error.message);

    } finally {
        setIdSuppression(null);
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
          Vous devez être connecté pour consulter la corbeille.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main className="corbeille-page">
      <h1>Corbeille</h1>

      <p>
        Les univers supprimés peuvent être restaurés pendant
        sept jours.
      </p>

      <p>
        <Link to="/mes-univers">
          Retour à mes univers
        </Link>
      </p>

      {chargement && (
        <p>Chargement de la corbeille...</p>
      )}

      {erreur && (
        <p role="alert">{erreur}</p>
      )}

      {!chargement && !erreur && univers.length === 0 && (
        <p>Votre corbeille est vide.</p>
      )}

      {!chargement && univers.length > 0 && (
        <ul className="corbeille-liste">
          {univers.map((element) => {
            const dateArchivage = new Date(
              element.date_archivage
            );

            const dateExpiration = new Date(
              dateArchivage.getTime() + SEPT_JOURS_MS
            );

            const estExpire =
              Date.now() >= dateExpiration.getTime();

            return (
              <li
                key={element.id_univers}
                className="corbeille-carte"
              >
                <h2>{element.nom_univers}</h2>

                <p className="corbeille-date">
                  Supprimé le{" "}
                  {dateArchivage.toLocaleDateString("fr-CA")}
                </p>

                <p className="corbeille-expiration">
                  {estExpire
                    ? "Délai de restauration expiré."
                    : `Restaurable jusqu'au ${dateExpiration.toLocaleDateString("fr-CA")}.`}
                </p>

                <button
                  type="button"
                  className="corbeille-bouton"
                  disabled={
                    estExpire ||
                    idRestauration !== null ||
                    idSuppression !== null
                  }
                  onClick={() =>
                    gererRestauration(element.id_univers)
                  }
                >
                  {idRestauration === element.id_univers
                    ? "Restauration en cours..."
                    : "Restaurer"}
                </button>
                <button
                type="button"
                className="corbeille-bouton corbeille-bouton-danger"
                disabled={
                    idSuppression !== null ||
                    idRestauration !== null
                }
                onClick={() =>
                    gererSuppression(
                    element.id_univers,
                    element.nom_univers
                    )
                }
                >
                {idSuppression === element.id_univers
                    ? "Suppression en cours..."
                    : "Supprimer définitivement"}
                </button>

              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
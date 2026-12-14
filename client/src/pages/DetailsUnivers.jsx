import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { obtenirUnivers } from "../services/univers.js";

export default function DetailsUnivers() {
  // Recuperer l'identifiant dans l'URL.
  const { id } = useParams();

  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    // Attendre la verification de la session.
    if (chargementAuth) return;

    if (!utilisateur) {
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerUnivers() {
      setChargement(true);
      setErreur("");
      setUnivers(null);

      try {
        const reponse = await fetch(
          `/api/univers/${encodeURIComponent(id)}`,
          {
            credentials: "same-origin"
          }
        );

        const donnees = await obtenirUnivers(id);

        if (!reponse.ok) {
          throw new Error(
            donnees.error || "Impossible de charger cet univers."
          );
        }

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

    chargerUnivers();

    return () => {
      actif = false;
    };
  }, [id, utilisateur, chargementAuth]);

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
        <p>Vous devez être connecté pour consulter cet univers.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to="/mes-univers">
          Retour à mes univers
        </Link>
      </p>

      {chargement && <p>Chargement de l'univers...</p>}

      {erreur && <p role="alert">{erreur}</p>}

      {!chargement && !erreur && univers && (
        <article>
            <h2>{univers.nom_univers}</h2>

            {univers.est_proprietaire && (
                <p>
                    <Link to={`/univers/${univers.id_univers}/modifier`}>
                         Modifier l'univers
                    </Link>
                </p>
            )}

            <p>
                {univers.est_public ? "Univers public" : "Univers privé"}
            </p>

          <section>
            <h3>Description</h3>

            <p>
              {univers.desc_univers ||
                "Aucune description pour cet univers."}
            </p>
          </section>

          <section>
            <h3>Histoire de l'univers</h3>

            <p>
              {univers.histoire_univers ||
                "Aucune histoire renseignée pour cet univers."}
            </p>
          </section>

          <p>
            Créé le{" "}
            {new Date(
              univers.date_creation
            ).toLocaleDateString("fr-CA")}
          </p>
        </article>
      )}
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { obtenirMesUnivers } from "../services/univers.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function MesUnivers() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Charger les univers de l'utilisateur.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setUnivers([]);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerUnivers() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await obtenirMesUnivers();

        if (actif) {
          setUnivers(donnees.univers);
        }

      } catch (error) {
        if (actif) {
          setErreur(
            error.message || "Impossible de charger les univers."
          );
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
  }, [utilisateur, chargementAuth]);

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
          Vous devez être connecté pour consulter vos univers.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Mes univers</h1>

      <p>
        Retrouvez les mondes fictifs que vous avez créés.
      </p>

      <p>
        <Link to="/univers/creer">
          + Créer un univers
        </Link>
      </p>

      <p>
        <Link to="/corbeille">
          Consulter ma corbeille
        </Link>
      </p>

      {chargement && (
        <p>Chargement des univers...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && (
        <>
          {univers.length === 0 ? (
            <p>
              Vous n'avez pas encore créé d'univers actif.
            </p>
          ) : (
            <section aria-label="Liste de mes univers">
              {univers.map((monUnivers) => (
                <article key={monUnivers.id_univers}>
                  <h2>
                    <Link to={`/univers/${monUnivers.id_univers}`}>
                      {monUnivers.nom_univers}
                    </Link>
                  </h2>

                  <p>
                    {monUnivers.desc_univers ||
                      "Aucune description pour cet univers."}
                  </p>

                  <p>
                    {monUnivers.est_public ? "Public" : "Privé"}
                  </p>
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}
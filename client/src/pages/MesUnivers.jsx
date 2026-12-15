import { useEffect, useState } from "react";
import { Link } from "react-router";

import { obtenirMesUnivers } from "../services/univers.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function MesUnivers() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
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

  if (chargementAuth) {
    return <main><p>Vérification de la connexion...</p></main>;
  }

  if (!utilisateur) {
    return (
      <main>
        <h2>Mes univers</h2>
        <p>Vous devez être connecté pour consulter vos univers.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h2>Mes univers</h2>

      <p>
        Retrouvez les mondes fictifs que vous avez créés.
      </p>

      <Link to="/univers/creer">
        Créer un univers
      </Link>

      {chargement && <p>Chargement des univers...</p>}

      {erreur && <p role="alert">{erreur}</p>}

      {!chargement && !erreur && univers.length === 0 && (
        <p>
          Vous n'avez pas encore créé d'univers.
        </p>
      )}

      {!chargement && !erreur && univers.length > 0 && (
        <section aria-label="Liste de mes univers">
          {univers.map((monUnivers) => (
            <article key={monUnivers.id_univers}>
              <h3>
                 <Link to={`/univers/${monUnivers.id_univers}`}>
                    {monUnivers.nom_univers}
                </Link>
              </h3>

              <p>
                {monUnivers.desc_univers ||
                  "Aucune description pour cet univers."}
              </p>

              <p>
                {monUnivers.est_public ? "Public" : "Privé"}
              </p>

              <p>
                Créé le{" "}
                {new Date(
                  monUnivers.date_creation
                ).toLocaleDateString("fr-CA")}
              </p>
            </article>
          ))}
          <p>
            <Link to="/corbeille">
                Consulter ma corbeille
            </Link>
          </p>
        </section>
      )}
    </main>
  );
}
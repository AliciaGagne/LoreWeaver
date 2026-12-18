import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import {
  obtenirUnivers,
  archiverUnivers
} from "../services/univers.js";
import ListeLieux from "../components/ListeLieux.jsx";
import ListeEvenements from "../components/ListeEvenements.jsx";
import ListeFactions from "../components/ListeFactions.jsx";
import ListePersonnages from "../components/ListePersonnages.jsx";

export default function DetailsUnivers() {
  // Recuperer l'identifiant dans l'URL.
  const { id } = useParams();
  const navigate = useNavigate();

  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [univers, setUnivers] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [archivageEnCours, setArchivageEnCours] = useState(false);
  const [erreurArchivage, setErreurArchivage] = useState("");

  useEffect(() => {

    // Attendre la verification de la session.
    if (chargementAuth) return;

    if (!utilisateur) {
      setUnivers(null);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerUnivers() {
      setChargement(true);
      setErreur("");
      setUnivers(null);

      try {
        const donnees = await obtenirUnivers(id);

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

  async function gererArchivage() {
        if (!univers?.est_proprietaire || archivageEnCours) {
            return;
        }

        const confirmation = window.confirm(
            "Voulez-vous supprimer cet univers ? " +
            "Vous pourrez le restaurer depuis la corbeille " +
            "pendant les sept prochains jours."
        );

        if (!confirmation) {
            return;
        }

        setArchivageEnCours(true);
        setErreurArchivage("");

        try {
            await archiverUnivers(univers.id_univers);

            // Retour à la liste des univers actifs.
            navigate("/univers");

        } catch (error) {
            setErreurArchivage(error.message);

        } finally {
            setArchivageEnCours(false);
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
        <p>Vous devez être connecté pour consulter cet univers.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to="/univers">
          Retour à mes univers
        </Link>
      </p>

      {chargement && <p>Chargement de l'univers...</p>}

      {erreur && <p role="alert">{erreur}</p>}

      {!chargement && !erreur && univers && (
        <article>
            <h2>{univers.nom_univers}</h2>
            
    {univers.est_proprietaire && (
        <div>
            <p>
                <Link to={`/univers/${univers.id_univers}/modifier`}>
                    Modifier l'univers
                </Link>
            </p>

            <button
                type="button"
                onClick={gererArchivage}
                disabled={archivageEnCours}
            >
            {archivageEnCours
                ? "Archivage en cours..."
                : "Supprimer l'univers"}
            </button>

            {erreurArchivage && (
                <p role="alert">{erreurArchivage}</p>
            )}
        </div>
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
            {univers.histoire_univers && (
              <section>
                <h3>Histoire</h3>
                <p>{univers.histoire_univers}</p>
              </section>
            )}
          </section>

          <p>
            Créé le{" "}
            {new Date(
              univers.date_creation
            ).toLocaleDateString("fr-CA")}
          </p>

          {univers.est_proprietaire && !univers.date_archivage && (
            <>
              <ListeLieux idUnivers={univers.id_univers} />

              <ListeEvenements idUnivers={univers.id_univers} />

              <ListeFactions idUnivers={univers.id_univers} />

              <ListePersonnages idUnivers={univers.id_univers} />
            </>
          )}

        </article>
      )}

    </main>
  );

}
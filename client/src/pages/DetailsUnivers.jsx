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
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [univers, setUnivers] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const [archivageEnCours, setArchivageEnCours] =
    useState(false);
  const [erreurArchivage, setErreurArchivage] =
    useState("");

  // Déterminer les permissions de consultation.
  const estProprietaire =
    univers?.est_proprietaire === true;

  const estActif =
    univers?.date_archivage === null;

  const lectureSeule = !estProprietaire;

  const peutConsulterContenu =
    estActif &&
    (estProprietaire || univers?.est_public === true);

  // Charger les informations de l'univers.
  useEffect(() => {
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
      setErreurArchivage("");
      setUnivers(null);

      try {
        const donnees = await obtenirUnivers(id);

        if (actif) {
          if (!donnees.univers) {
            throw new Error("Univers introuvable.");
          }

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

  // Archiver l'univers après confirmation.
  async function gererArchivage() {
    if (
      !univers ||
      !estProprietaire ||
      !estActif ||
      archivageEnCours
    ) {
      return;
    }

    const confirmation = window.confirm(
      "Voulez-vous supprimer cet univers ? " +
      "Vous pourrez le restaurer depuis la corbeille " +
      "pendant les sept prochains jours."
    );

    if (!confirmation) return;

    setArchivageEnCours(true);
    setErreurArchivage("");

    try {
      await archiverUnivers(univers.id_univers);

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

        <p>
          Vous devez être connecté pour consulter cet univers.
        </p>

        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        {univers && !estProprietaire ? (
          <Link to="/recherche">
            Retour à la recherche
          </Link>
        ) : (
          <Link to="/univers">
            Retour à mes univers
          </Link>
        )}
      </p>

      {chargement && (
        <p>Chargement de l'univers...</p>
      )}

      {erreur && (
        <p role="alert">{erreur}</p>
      )}

      {!chargement && !erreur && univers && (
        <article>
          <h1>{univers.nom_univers}</h1>

          <p>
            {univers.est_public
              ? "Univers public"
              : "Univers privé"}
          </p>

          {univers.date_archivage != null && (
            <p>Cet univers est archivé.</p>
          )}

          {/* Actions réservées au propriétaire. */}
          {estProprietaire && estActif && (
            <div>
              <p>
                <Link
                  to={`/univers/${univers.id_univers}/modifier`}
                >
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

          {/* Description toujours affichée. */}
          <section>
            <h2>Description</h2>

            <p>
              {univers.desc_univers?.trim() ||
                "Aucune description pour cet univers."}
            </p>
          </section>

          {/* Histoire facultative. */}
          {univers.histoire_univers?.trim() && (
            <section>
              <h2>Histoire</h2>

              <p>{univers.histoire_univers}</p>
            </section>
          )}

          <p>
            Créé le{" "}
            {new Date(
              univers.date_creation
            ).toLocaleDateString("fr-CA")}
          </p>

          {/* Contenu de l'encyclopédie. */}
          {peutConsulterContenu && (
            <>
              <ListeLieux
                idUnivers={univers.id_univers}
                lectureSeule={lectureSeule}
              />

              <ListeEvenements
                idUnivers={univers.id_univers}
                lectureSeule={lectureSeule}
              />

              <ListeFactions
                idUnivers={univers.id_univers}
                lectureSeule={lectureSeule}
              />

              <ListePersonnages
                idUnivers={univers.id_univers}
                lectureSeule={lectureSeule}
              />
            </>
          )}
        </article>
      )}
    </main>
  );
}
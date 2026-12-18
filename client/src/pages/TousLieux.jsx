import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useSearchParams
} from "react-router";

import { listerTousLieux } from "../services/lieux.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function TousLieux() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const location = useLocation();
  const message = location.state?.message;

  const [parametres] = useSearchParams();
  const idUnivers = parametres.get("univers");

  const [lieux, setLieux] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSuivante, setPageSuivante] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Revenir à la première page lorsque le filtre change.
  useEffect(() => {
    setPage(1);
  }, [idUnivers]);

  // Charger les lieux.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setLieux([]);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerLieux() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerTousLieux(
          page,
          idUnivers
        );

        if (actif) {
          setLieux(donnees.lieux);
          setPageSuivante(donnees.pageSuivante);
          setTotalPages(donnees.totalPages);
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

    chargerLieux();

    return () => {
      actif = false;
    };
  }, [page, idUnivers, utilisateur, chargementAuth]);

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
          Vous devez être connecté pour consulter vos lieux.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Mes lieux</h1>

      {message && (
        <p role="status">{message}</p>
      )}

      <p>
        Retrouvez ici les lieux de tous vos univers actifs.
      </p>

      {idUnivers && (
        <p>
          <Link to="/lieux">
            Afficher tous mes lieux
          </Link>
        </p>
      )}

      <p>
        <Link
          to={
            idUnivers
              ? `/lieux/creer?univers=${encodeURIComponent(idUnivers)}`
              : "/lieux/creer"
          }
        >
          + Créer un lieu
        </Link>
      </p>

      {chargement && (
        <p>Chargement des lieux...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && (
        <>
          {lieux.length === 0 ? (
            <p>
              Aucun lieu à afficher sur cette page.
            </p>
          ) : (
            <ul className="liste-elements">
              {lieux.map((lieu) => (
                <li
                  key={lieu.id_lieu}
                  className="carte-element"
                >
                  <h2>
                    <Link to={`/lieux/${lieu.id_lieu}`}>
                      {lieu.nom_lieu}
                    </Link>
                  </h2>

                  <p>
                    <strong>Univers :</strong>{" "}
                    <Link to={`/univers/${lieu.univers.id_univers}`}>
                      {lieu.univers.nom_univers}
                    </Link>
                  </p>

                  {lieu.desc_lieu && (
                    <p>{lieu.desc_lieu}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="Pagination des lieux">
            <button
              type="button"
              disabled={page === 1 || chargement}
              onClick={() =>
                setPage((ancienne) => ancienne - 1)
              }
            >
              Précédent
            </button>

            <span>
              Page {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={!pageSuivante || chargement}
              onClick={() =>
                setPage((ancienne) => ancienne + 1)
              }
            >
              Suivant
            </button>
          </nav>
        </>
      )}
    </main>
  );
}
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";

import { listerTousLieux } from "../services/lieux.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function TousLieux() {
  const { utilisateur, chargement: chargementAuth } = useAuth();
  const location = useLocation();
  const message = location.state?.message;

  const [lieux, setLieux] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSuivante, setPageSuivante] = useState(false);
  const [totalPages, setTotalPages] = useState(1);  
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerLieux() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerTousLieux(page);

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
  }, [page, utilisateur, chargementAuth]);

  if (chargementAuth) {
    return <main><p>Vérification de la connexion...</p></main>;
  }

  if (!utilisateur) {
    return (
      <main>
        <h2>Accès réservé</h2>
        <p>Vous devez être connecté pour consulter vos lieux.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Tous mes lieux</h1>
      {message && (
        <p role="status">{message}</p>
      )}

      <p>
        Retrouvez ici les lieux de tous vos univers actifs.
      </p>

      <p>
        <Link to="/lieux/creer">
          + Créer un lieu
        </Link>
      </p>

      {chargement && <p>Chargement des lieux...</p>}

      {erreur && (
        <p role="alert">Erreur : {erreur}</p>
      )}

      {!chargement && !erreur && (
        <>
          {lieux.length === 0 ? (
            <p>Aucun lieu à afficher sur cette page.</p>
          ) : (
            <ul className="liste-lieux">
              {lieux.map((lieu) => (
                <li key={lieu.id_lieu} className="carte-element">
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
              onClick={() => setPage((ancienne) => ancienne - 1)}
            >
              Précédent
            </button>

            <span>
              Page {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={!pageSuivante || chargement}
              onClick={() => setPage((ancienne) => ancienne + 1)}
            >
              Suivant
            </button>
          </nav>
        </>
      )}
    </main>
  );
}

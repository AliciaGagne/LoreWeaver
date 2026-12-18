import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { listerTousEvenements } from "../services/evenements.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function TousEvenements() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [parametres] = useSearchParams();
  const idUnivers = parametres.get("univers");

  const [evenements, setEvenements] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSuivante, setPageSuivante] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Revenir à la première page lorsque le filtre change.
  useEffect(() => {
    setPage(1);
  }, [idUnivers]);

  // Charger les événements.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setEvenements([]);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerEvenements() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerTousEvenements(
          page,
          idUnivers
        );

        if (actif) {
          setEvenements(donnees.evenements);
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

    chargerEvenements();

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
          Vous devez être connecté pour consulter vos événements.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Mes événements</h1>

      <p>
        Retrouvez ici les événements de tous vos univers actifs.
      </p>

      {idUnivers && (
        <p>
          <Link to="/evenements">
            Afficher tous mes événements
          </Link>
        </p>
      )}

      <p>
        <Link
          to={
            idUnivers
              ? `/evenements/creer?univers=${encodeURIComponent(idUnivers)}`
              : "/evenements/creer"
          }
        >
          + Créer un événement
        </Link>
      </p>

      {chargement && (
        <p>Chargement des événements...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && (
        <>
          {evenements.length === 0 ? (
            <p>
              Aucun événement à afficher sur cette page.
            </p>
          ) : (
            <ul className="liste-elements">
              {evenements.map((evenement) => (
                <li
                  key={evenement.id_even}
                  className="carte-element"
                >
                  <h2>
                    <Link to={`/evenements/${evenement.id_even}`}>
                      {evenement.nom_even}
                    </Link>
                  </h2>

                  <p>
                    <strong>Univers :</strong>{" "}
                    <Link to={`/univers/${evenement.univers.id_univers}`}>
                      {evenement.univers.nom_univers}
                    </Link>
                  </p>

                  <p>
                    <strong>Lieu :</strong>{" "}
                    {evenement.lieu ? (
                      <Link to={`/lieux/${evenement.lieu.id_lieu}`}>
                        {evenement.lieu.nom_lieu}
                      </Link>
                    ) : (
                      "Aucun lieu associé"
                    )}
                  </p>

                  {evenement.date_fictive && (
                    <p>
                      <strong>Date :</strong>{" "}
                      {evenement.date_fictive}
                    </p>
                  )}

                  {evenement.ordre_chrono !== null &&
                    evenement.ordre_chrono !== undefined && (
                      <p>
                        <strong>Ordre chronologique :</strong>{" "}
                        {evenement.ordre_chrono}
                      </p>
                    )}
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="Pagination des événements">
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
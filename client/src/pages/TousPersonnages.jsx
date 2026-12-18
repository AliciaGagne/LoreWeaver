import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { listerTousPersonnages } from "../services/personnages.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function TousPersonnages() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [parametres] = useSearchParams();
  const idUnivers = parametres.get("univers");

  const [personnages, setPersonnages] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSuivante, setPageSuivante] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Revenir à la première page lorsque le filtre change.
  useEffect(() => {
    setPage(1);
  }, [idUnivers]);

  // Charger les personnages.
  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerPersonnages() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerTousPersonnages(
          page,
          idUnivers
        );

        if (actif) {
          setPersonnages(donnees.personnages);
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

    chargerPersonnages();

    return () => {
      actif = false;
    };
  }, [page, idUnivers, utilisateur, chargementAuth]);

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
          Vous devez être connecté pour consulter vos personnages.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Mes personnages</h1>

      <p>
        Retrouvez ici les personnages de tous vos univers actifs.
      </p>

      {idUnivers && (
        <p>
          <Link to="/personnages">
            Afficher tous mes personnages
          </Link>
        </p>
      )}

      <p>
        <Link
          to={
            idUnivers
              ? `/personnages/creer?univers=${encodeURIComponent(idUnivers)}`
              : "/personnages/creer"
          }
        >
          + Créer un personnage
        </Link>
      </p>

      {chargement && (
        <p>Chargement des personnages...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && (
        <>
          {personnages.length === 0 ? (
            <p>
              Aucun personnage à afficher sur cette page.
            </p>
          ) : (
            <ul className="liste-elements">
              {personnages.map((personnage) => (
                <li
                  key={personnage.id_pers}
                  className="carte-element"
                >
                  <h2>
                    <Link to={`/personnages/${personnage.id_pers}`}>
                      {personnage.nom_pers}
                    </Link>
                  </h2>

                  <p>
                    <strong>Univers :</strong>{" "}
                    <Link to={`/univers/${personnage.univers.id_univers}`}>
                      {personnage.univers.nom_univers}
                    </Link>
                  </p>

                  {personnage.desc_pers && (
                    <p>{personnage.desc_pers}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="Pagination des personnages">
            <button
              type="button"
              disabled={page === 1}
              onClick={() =>
                setPage((ancienne) => ancienne - 1)
              }
            >
              Précédent
            </button>

            <span>
              {" "}Page {page}/{totalPages}{" "}
            </span>

            <button
              type="button"
              disabled={!pageSuivante}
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

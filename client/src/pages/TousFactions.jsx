import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

import { listerToutesFactions } from "../services/factions.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function TousFactions() {
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [parametres] = useSearchParams();
  const idUnivers = parametres.get("univers");

  const [factions, setFactions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    setPage(1);
  }, [idUnivers]);

  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerFactions() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerToutesFactions(
          page,
          idUnivers
        );

        if (actif) {
          setFactions(donnees.factions);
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

    chargerFactions();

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
          Vous devez être connecté pour consulter vos factions.
        </p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <h1>Mes factions</h1>

      <p>
        Retrouvez ici les factions de tous vos univers actifs.
      </p>

      {idUnivers && (
        <p>
          <Link to="/factions">
            Afficher toutes mes factions
          </Link>
        </p>
      )}

      <p>
        <Link
          to={
            idUnivers
              ? `/factions/creer?univers=${encodeURIComponent(idUnivers)}`
              : "/factions/creer"
          }
        >
          + Créer une faction
        </Link>
      </p>

      {chargement && (
        <p>Chargement des factions...</p>
      )}

      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {!chargement && !erreur && (
        <>
          {factions.length === 0 ? (
            <p>
              Aucune faction à afficher sur cette page.
            </p>
          ) : (
            <ul className="liste-elements">
              {factions.map((faction) => (
                <li
                  key={faction.id_faction}
                  className="carte-element"
                >
                  <h2>
                    <Link to={`/factions/${faction.id_faction}`}>
                      {faction.nom_faction}
                    </Link>
                  </h2>

                  <p>
                    <strong>Univers :</strong>{" "}
                    <Link to={`/univers/${faction.univers.id_univers}`}>
                      {faction.univers.nom_univers}
                    </Link>
                  </p>

                  {faction.desc_faction && (
                    <p>{faction.desc_faction}</p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="Pagination des factions">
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
              Page {page}/{totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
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
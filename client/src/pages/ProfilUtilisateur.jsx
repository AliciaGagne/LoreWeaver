import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import {
  obtenirProfilUtilisateur
} from "../services/utilisateurs.js";

import { useAuth } from "../contexts/AuthContext.jsx";

export default function ProfilUtilisateur() {

  const { idUtilisateur } = useParams();

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [profil, setProfil] = useState(null);
  const [univers, setUnivers] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  // Charger le profil et ses univers publics.
  useEffect(() => {

    if (chargementAuth) return;

    if (!utilisateur) {
      setProfil(null);
      setUnivers([]);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerProfil() {

      setChargement(true);
      setErreur("");
      setProfil(null);
      setUnivers([]);

      try {

        const donnees = await obtenirProfilUtilisateur(
          idUtilisateur
        );

        if (actif) {
          setProfil(donnees.utilisateur);
          setUnivers(donnees.univers);
        }

      } catch (error) {

        if (actif) {
          setErreur(
            error.message ||
            "Impossible de charger le profil utilisateur."
          );
        }

      } finally {

        if (actif) {
          setChargement(false);
        }
      }
    }

    chargerProfil();

    return () => {
      actif = false;
    };

  }, [idUtilisateur, utilisateur, chargementAuth]);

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
          Vous devez être connecté pour consulter
          le profil d'un utilisateur.
        </p>

        <Link to="/connexion">
          Se connecter
        </Link>
      </main>
    );
  }

  return (
    <main>

      <p>
        <Link to="/recherche">
          ← Retour à la recherche
        </Link>
      </p>

      {/* Chargement */}
      {chargement && (
        <p role="status">
          Chargement du profil...
        </p>
      )}

      {/* Erreur */}
      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {/* Informations du profil */}
      {!chargement && !erreur && profil && (
        <>
          <h1>{profil.nom_user}</h1>

          <p>
            Découvrez les univers publics créés
            par {profil.nom_user}.
          </p>

          {/* Liste des univers publics */}
          <section aria-label="Univers publics de l'utilisateur">

            <h2>
              Univers publics ({univers.length})
            </h2>

            {univers.length === 0 ? (
              <p>
                Cet utilisateur ne possède aucun
                univers public actif.
              </p>
            ) : (
              univers.map((monUnivers) => (
                <article key={monUnivers.id_univers}>

                  <h3>
                    <Link
                      to={`/univers/${monUnivers.id_univers}`}
                    >
                      {monUnivers.nom_univers}
                    </Link>
                  </h3>

                  <p>
                    {monUnivers.desc_univers ||
                      "Aucune description pour cet univers."}
                  </p>

                </article>
              ))
            )}

          </section>
        </>
      )}

    </main>
  );
}
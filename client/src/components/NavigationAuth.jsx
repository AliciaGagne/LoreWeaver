import { Link, useNavigate } from "react-router";
import { useState } from "react";

import { useAuth } from "../contexts/AuthContext.jsx";

import "./NavigationAuth.css";

export default function NavigationAuth() {
  const navigate = useNavigate();

  const {
    utilisateur,
    chargement,
    erreur,
    deconnexion
  } = useAuth();

  const [deconnexionEnCours, setDeconnexionEnCours] =
    useState(false);

  const [erreurDeconnexion, setErreurDeconnexion] =
    useState("");

  async function gererDeconnexion() {
    setErreurDeconnexion("");
    setDeconnexionEnCours(true);

    try {
      await deconnexion();

      // La session Express est maintenant detruite.
      navigate("/", { replace: true });

    } catch (error) {
      setErreurDeconnexion(
        error.message || "Impossible de se déconnecter."
      );

    } finally {
      setDeconnexionEnCours(false);
    }
  }

  if (chargement) {
    return (
      <span className="navigation-chargement">
        Vérification...
      </span>
    );
  }

  return (
    <>
      {utilisateur ? (
        <>
          {/* Lien dans la barre de navigation */}
          <Link to="/univers">Univers</Link>
          <Link to="/personnages">Personnages</Link>
          <Link to="/lieux">Lieux</Link>
          <Link to="/evenements">Événements</Link>
          <Link to="/factions">Factions</Link>
          

          {/* Menu de profil utilisateur */}
          <div className="profil-container">
            <details className="profil-menu">
              <summary
                className="profil-bouton"
                aria-label="Ouvrir le menu de profil"
                title="Mon profil"
              >
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="8" r="3" />
                  <path d="M5.5 19a7 7 0 0 1 13 0" />
                </svg>
              </summary>

              <div className="profil-contenu">
                <div className="profil-identite">
                  <span className="profil-nom">
                    {utilisateur.nom_user}
                  </span>

                  <span className="profil-sous-titre">
                    Compte connecté
                  </span>
                </div>

                <hr className="profil-separateur" />

                <button
                  type="button"
                  className="profil-deconnexion"
                  onClick={gererDeconnexion}
                  disabled={deconnexionEnCours}
                >
                  {deconnexionEnCours
                    ? "Déconnexion..."
                    : "Déconnexion"}
                </button>

                {erreurDeconnexion && (
                  <p role="alert" className="profil-erreur">
                    {erreurDeconnexion}
                  </p>
                )}
              </div>
            </details>
          </div>
        </>
      ) : (
        <>
          <Link to="/inscription">Inscription</Link>
          <Link to="/connexion">Connexion</Link>
        </>
      )}

      {erreur && (
        <p role="alert" className="profil-erreur">
          {erreur}
        </p>
      )}
    </>
  );
}
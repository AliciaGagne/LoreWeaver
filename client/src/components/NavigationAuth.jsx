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

  // Déconnecter l'utilisateur.
  async function gererDeconnexion() {
    setErreurDeconnexion("");
    setDeconnexionEnCours(true);

    try {
      await deconnexion();

      // La session Express est maintenant détruite.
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
          {/* Liens dans la barre de navigation */}
          <Link to="/univers">Univers</Link>
          <Link to="/personnages">Personnages</Link>
          <Link to="/lieux">Lieux</Link>
          <Link to="/evenements">Événements</Link>
          <Link to="/factions">Factions</Link>
          <Link to="/recherche">Recherche</Link>

          {/* Profil utilisateur */}
          <div className="profil-container">
            <span className="profil-nom">
              {utilisateur.nom_user}
            </span>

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
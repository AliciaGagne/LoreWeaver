import { Link, useNavigate } from "react-router";
import { useState } from "react";

import { useAuth } from "../contexts/AuthContext.jsx";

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
      navigate("/", { replace: true });
    } catch (error) {
      setErreurDeconnexion(
        error.message ||
        "Impossible de se deconnecter."
      );
    } finally {
      setDeconnexionEnCours(false);
    }
  }

  if (chargement) {
    return (
      <nav aria-label="Compte">
        <span>Vérification de la session...</span>
      </nav>
    );
  }

  return (
    <>
      {erreur && (
        <p role="alert">{erreur}</p>
      )}

      {utilisateur ? (
        <>
          <button
            type="button"
            onClick={gererDeconnexion}
            disabled={deconnexionEnCours}
          >
            {deconnexionEnCours
              ? "Déconnexion..."
              : "Déconnexion"}
          </button>
        </>
      ) : (
        <>
          <Link to="/inscription">Inscription</Link>
          <Link to="/connexion">Connexion</Link>
        </>
      )}

      {erreurDeconnexion && (
        <p role="alert">{erreurDeconnexion}</p>
      )}
    </>
  );
}

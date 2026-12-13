import { Link } from "react-router";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function Accueil() {
  const { utilisateur, chargement } = useAuth();

  return (
    <main>
      <h2>Bienvenue sur Lore Weaver !</h2>

      <p>
        Créez et gérez vos univers fictifs, vos personnages,
        vos lieux et vos factions.
      </p>

      {!chargement && !utilisateur && (
        <div>
          <p><Link to="/inscription">Créer un compte</Link></p>
          <p><Link to="/connexion">Se connecter</Link></p>
        </div>
      )}
    </main>
  );
}
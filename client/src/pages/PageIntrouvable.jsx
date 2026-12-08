import { Link } from "react-router";

function PageIntrouvable() {
  return (
    <main>
      <h2>404 — Page introuvable</h2>

      <p>
        Cette page n'existe pas dans Lore Weaver.
      </p>

      <Link to="/">Retour à l'accueil</Link>
    </main>
  );
}

export default PageIntrouvable;
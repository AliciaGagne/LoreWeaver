import { useEffect, useState } from "react";
import { Link } from "react-router";

function Accueil() {
  const [message, setMessage] = useState("");
  const [etatServeur, setEtatServeur] = useState(
    "Vérification du serveur..."
  );

  useEffect(() => {
    async function verifierServeur() {
      try {
        const reponse = await fetch("/api/health");

        if (!reponse.ok) {
          throw new Error(`HTTP ${reponse.status}`);
        }

        const donnees = await reponse.json();

        setEtatServeur(
          `Connecté au serveur : ${donnees.application}`
        );
      } catch (erreur) {
        console.error(erreur);
        setEtatServeur("Connexion au serveur impossible");
      }
    }

    verifierServeur();
  }, []);

  return (
    <main>
      <h2>Bienvenue dans Lore Weaver</h2>

      <p>
        Créez vos propres univers, personnages,
        lieux et factions dans un seul endroit.
      </p>

      <button onClick={() =>
        setMessage("Bienvenue ! Votre aventure commence ici.")
      }>
        Commencer
      </button>

      <p>{message}</p>

      <p>
        <Link to="/inscription">Créer un compte</Link>
      </p>

      <p>{etatServeur}</p>
    </main>
  );
}

export default Accueil;
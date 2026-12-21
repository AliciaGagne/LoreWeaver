import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { rechercher } from "../services/recherche.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function Recherche() {

  const {
    utilisateur,
    chargement: chargementAuth
  } = useAuth();

  const [termeRecherche, setTermeRecherche] = useState("");
  const [univers, setUnivers] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const [rechercheEffectuee, setRechercheEffectuee] =
    useState(false);

  const [derniereRecherche, setDerniereRecherche] =
    useState("");

  const idUtilisateur = utilisateur?.id_user;
  const requeteCourante = useRef(0);

  // Réinitialiser les résultats lors d'un changement de session.
  useEffect(() => {

    requeteCourante.current++;

    setTermeRecherche("");
    setUnivers([]);
    setUtilisateurs([]);
    setChargement(false);
    setErreur("");
    setRechercheEffectuee(false);
    setDerniereRecherche("");

    return () => {
      requeteCourante.current++;
    };

  }, [idUtilisateur]);

  // Effectuer une recherche.
  async function gererRecherche(event) {

    event.preventDefault();

    if (chargement || !utilisateur) return;

    const terme = termeRecherche.trim();

    setErreur("");

    // Valider le terme de recherche.
    if (terme.length === 0 || terme.length > 150) {
      setErreur(
        "La recherche doit contenir entre 1 et 150 caractères."
      );
      return;
    }

    const idRequete = ++requeteCourante.current;

    setChargement(true);
    setRechercheEffectuee(false);
    setUnivers([]);
    setUtilisateurs([]);

    try {

      const donnees = await rechercher(terme);

      // Ignorer une réponse devenue obsolète.
      if (idRequete !== requeteCourante.current) return;

      setUnivers(donnees.univers);
      setUtilisateurs(donnees.utilisateurs);
      setDerniereRecherche(terme);
      setRechercheEffectuee(true);

    } catch (error) {

      if (idRequete !== requeteCourante.current) return;

      setErreur(
        error.message ||
        "Impossible d'effectuer la recherche."
      );

    } finally {

      if (idRequete === requeteCourante.current) {
        setChargement(false);
      }
    }
  }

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
          Vous devez être connecté pour effectuer
          une recherche.
        </p>

        <Link to="/connexion">
          Se connecter
        </Link>

      </main>
    );
  }

  return (
    <main>

      <h1>Recherche</h1>

      <p>
        Découvrez les univers fictifs et leurs créateurs.
      </p>

      {/* Formulaire de recherche */}
      <form onSubmit={gererRecherche} role="search">

        <label htmlFor="termeRecherche">
          Rechercher un univers ou un utilisateur
        </label>

        <input
          id="termeRecherche"
          type="search"
          value={termeRecherche}
          onChange={(event) =>
            setTermeRecherche(event.target.value)
          }
          placeholder="Nom, description ou utilisateur..."
          maxLength={150}
          required
        />

        <button
          type="submit"
          disabled={chargement}
        >
          {chargement ? "Recherche..." : "Rechercher"}
        </button>

      </form>

      {/* Chargement */}
      {chargement && (
        <p role="status">
          Recherche en cours...
        </p>
      )}

      {/* Erreur */}
      {erreur && (
        <p role="alert">
          Erreur : {erreur}
        </p>
      )}

      {/* Résultats de recherche */}
      {!chargement && !erreur && rechercheEffectuee && (
        <>

          <p role="status">
            Résultats pour « {derniereRecherche} »
          </p>

          {/* Aucun résultat */}
          {univers.length === 0 &&
            utilisateurs.length === 0 && (
              <p>
                Aucun résultat ne correspond à votre recherche.
              </p>
            )}

          {/* Résultats des univers */}
          <section aria-label="Résultats des univers">

            <h2>Univers ({univers.length})</h2>

            {univers.length === 0 ? (
              <p>Aucun univers trouvé.</p>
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

                  {/* Lien vers le profil du créateur */}
                  <p>
                    Créé par{" "}
                    <Link
                      to={`/utilisateurs/${monUnivers.utilisateur.id_user}`}
                    >
                      {monUnivers.utilisateur.nom_user}
                    </Link>
                  </p>

                  <p>
                    {monUnivers.est_public ? "Public" : "Privé"}
                  </p>

                </article>
              ))
            )}

          </section>

          {/* Résultats des utilisateurs */}
          <section aria-label="Résultats des utilisateurs">

            <h2>Utilisateurs ({utilisateurs.length})</h2>

            {utilisateurs.length === 0 ? (
              <p>Aucun utilisateur trouvé.</p>
            ) : (
              utilisateurs.map((personne) => (
                <article key={personne.id_user}>

                  {/* Lien vers le profil utilisateur */}
                  <h3>
                    <Link
                      to={`/utilisateurs/${personne.id_user}`}
                    >
                      {personne.nom_user}
                    </Link>
                  </h3>

                </article>
              ))
            )}

          </section>

        </>
      )}

    </main>
  );
}
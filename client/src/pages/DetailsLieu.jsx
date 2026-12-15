import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import { useAuth } from "../contexts/AuthContext.jsx";
import { obtenirLieu } from "../services/lieux.js";

export default function DetailsLieu() {
  const { idLieu } = useParams();
  const { utilisateur, chargement: chargementAuth } = useAuth();

  const [lieu, setLieu] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (chargementAuth) return;

    if (!utilisateur) {
      setLieu(null);
      setChargement(false);
      return;
    }

    let actif = true;

    async function chargerLieu() {
      setChargement(true);
      setErreur("");
      setLieu(null);

      try {
        const donnees = await obtenirLieu(idLieu);

        if (actif) {
          setLieu(donnees.lieu);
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

    chargerLieu();

    return () => {
      actif = false;
    };
  }, [idLieu, utilisateur, chargementAuth]);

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
        <p>Vous devez être connecté pour consulter ce lieu.</p>
        <Link to="/connexion">Se connecter</Link>
      </main>
    );
  }

  return (
    <main>
      <p>
        <Link to="/lieux">Retour à mes lieux</Link>
      </p>

      {chargement && <p>Chargement du lieu...</p>}

      {erreur && <p role="alert">{erreur}</p>}

      {!chargement && !erreur && !lieu && (
        <p>Lieu introuvable.</p>
      )}

      {!chargement && !erreur && lieu && (
        <article>
          <h1>{lieu.nom_lieu}</h1>

          <p>
              <Link to={`/lieux/${lieu.id_lieu}/modifier`}>
                Modifier le lieu
              </Link>
          </p>

          <p>
            <strong>Univers :</strong>{" "}
            <Link to={`/univers/${lieu.id_univers}`}>
              {lieu.univers.nom_univers}
            </Link>
          </p>

          <section>
            <h2>Description</h2>
            <p>
              {lieu.desc_lieu ||
                "Aucune description pour ce lieu."}
            </p>
          </section>

          <section>
            <h2>Histoire du lieu</h2>
            <p>
              {lieu.hist_lieu ||
                "Aucune histoire renseignée pour ce lieu."}
            </p>
          </section>
        </article>
      )}
    </main>
  );
}
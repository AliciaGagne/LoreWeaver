import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerEvenements } from "../services/evenements.js";

const NOMBRE_APERCU = 3;

export default function ListeEvenements({ idUnivers }) {
  const [evenements, setEvenements] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerEvenements() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerEvenements(idUnivers);

        if (actif) {
          setEvenements(donnees.evenements);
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

    chargerEvenements();

    return () => {
      actif = false;
    };
  }, [idUnivers]);

  if (chargement) {
    return <p>Chargement des événements...</p>;
  }

  if (erreur) {
    return (
      <p role="alert">
        Erreur : {erreur}
      </p>
    );
  }

  const nombreEvenements = evenements.length;

  const evenementsApercu = evenements.slice(
    0,
    NOMBRE_APERCU
  );

  const nombreRestants = Math.max(
    0,
    nombreEvenements - NOMBRE_APERCU
  );

  return (
    <section
      className="apercu-elements"
      aria-labelledby="titre-evenements"
    >
      <div className="apercu-entete">
        <h3 id="titre-evenements">Événements</h3>

        <span>
          {nombreEvenements} événement
          {nombreEvenements > 1 ? "s" : ""}
        </span>
      </div>

      {nombreEvenements === 0 ? (
        <p>Aucun événement dans cet univers.</p>
      ) : (
        <>
          <ul className="apercu-liste">
            {evenementsApercu.map((evenement) => (
              <li key={evenement.id_even}>
                <Link to={`/evenements/${evenement.id_even}`}>
                  {evenement.nom_even}
                </Link>
              </li>
            ))}
          </ul>

          {nombreRestants > 0 && (
            <p className="apercu-restants">
              Et {nombreRestants} autre
              {nombreRestants > 1 ? "s" : ""} événement
              {nombreRestants > 1 ? "s" : ""}...
            </p>
          )}
        </>
      )}

      <div className="apercu-actions">
        <Link to={`/evenements?univers=${idUnivers}`}>
          Voir mes événements
        </Link>

        <Link to={`/evenements/creer?univers=${idUnivers}`}>
          Ajouter un événement
        </Link>
      </div>
    </section>
  );
}
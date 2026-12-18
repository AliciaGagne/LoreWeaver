import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerLieux } from "../services/lieux.js";

const NOMBRE_APERCU = 3;

export default function ListeLieux({ idUnivers }) {
  const [lieux, setLieux] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerLieux() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerLieux(idUnivers);

        if (actif) {
          setLieux(donnees.lieux);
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

    chargerLieux();

    return () => {
      actif = false;
    };
  }, [idUnivers]);

  if (chargement) {
    return <p>Chargement des lieux...</p>;
  }

  if (erreur) {
    return <p role="alert">Erreur : {erreur}</p>;
  }

  const nombreLieux = lieux.length;
  const lieuxApercu = lieux.slice(0, NOMBRE_APERCU);
  const nombreRestants = Math.max(
    0,
    nombreLieux - NOMBRE_APERCU
  );

  return (
    <section
      className="apercu-elements"
      aria-labelledby="titre-lieux"
    >
      <div className="apercu-entete">
        <h3 id="titre-lieux">Lieux</h3>

        <span>
          {nombreLieux} lieu{nombreLieux > 1 ? "x" : ""}
        </span>
      </div>

      {nombreLieux === 0 ? (
        <p>Aucun lieu dans cet univers.</p>
      ) : (
        <>
          <ul className="apercu-liste">
            {lieuxApercu.map((lieu) => (
              <li key={lieu.id_lieu}>
                <Link to={`/lieux/${lieu.id_lieu}`}>
                    {lieu.nom_lieu}
                </Link>
              </li>
            ))}
          </ul>

          {nombreRestants > 0 && (
            <p className="apercu-restants">
              Et {nombreRestants} autre
              {nombreRestants > 1 ? "s" : ""} lieu
              {nombreRestants > 1 ? "x" : ""}...
            </p>
          )}
        </>
      )}

      <div className="apercu-actions">
        <Link to={`/lieux?univers=${idUnivers}`}>
          Voir mes lieux
        </Link>

        <Link to={`/lieux/creer?univers=${idUnivers}`}>
            Ajouter un lieu
        </Link>
      </div>
    </section>
  );
}
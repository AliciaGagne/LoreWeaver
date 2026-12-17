import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerFactions } from "../services/factions.js";

const NOMBRE_APERCU = 3;

export default function ListeFactions({ idUnivers }) {
  const [factions, setFactions] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerFactions() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerFactions(idUnivers);

        if (actif) {
          setFactions(donnees.factions);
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

    chargerFactions();

    return () => {
      actif = false;
    };
  }, [idUnivers]);

  if (chargement) {
    return <p>Chargement des factions...</p>;
  }

  if (erreur) {
    return <p role="alert">Erreur : {erreur}</p>;
  }

  const nombreFactions = factions.length;
  const factionsApercu = factions.slice(0, NOMBRE_APERCU);
  const nombreRestants = Math.max(
    0,
    nombreFactions - NOMBRE_APERCU
  );

  return (
    <section
      className="apercu-elements"
      aria-labelledby="titre-factions"
    >
      <div className="apercu-entete">
        <h3 id="titre-factions">Factions</h3>

        <span>
          {nombreFactions} faction
          {nombreFactions > 1 ? "s" : ""}
        </span>
      </div>

      {nombreFactions === 0 ? (
        <p>Aucune faction dans cet univers.</p>
      ) : (
        <>
          <ul className="apercu-liste">
            {factionsApercu.map((faction) => (
              <li key={faction.id_faction}>
                <Link to={`/factions/${faction.id_faction}`}>
                  {faction.nom_faction}
                </Link>
              </li>
            ))}
          </ul>

          {nombreRestants > 0 && (
            <p className="apercu-restants">
              Et {nombreRestants} autre
              {nombreRestants > 1 ? "s" : ""} faction
              {nombreRestants > 1 ? "s" : ""}...
            </p>
          )}
        </>
      )}

      <div className="apercu-actions">
        <Link to={`/factions?univers=${idUnivers}`}>
          Voir mes factions
        </Link>

        <Link to={`/factions/creer?univers=${idUnivers}`}>
          Ajouter une faction
        </Link>
      </div>
    </section>
  );
}
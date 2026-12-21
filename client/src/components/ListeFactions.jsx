import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerFactions } from "../services/factions.js";

const NOMBRE_APERCU = 3;

export default function ListeFactions({
  idUnivers,
  lectureSeule = false
}) {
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

  // Masquer la section lorsqu'aucune faction n'existe.
  if (nombreFactions === 0) {
    if (lectureSeule) return null;

    return (
      <div className="apercu-actions">
        <Link to={`/factions/creer?univers=${idUnivers}`}>
          Ajouter une faction
        </Link>
      </div>
    );
  }

  // Afficher toutes les factions aux visiteurs.
  const factionsApercu = lectureSeule
    ? factions
    : factions.slice(0, NOMBRE_APERCU);

  const nombreRestants =
    nombreFactions - factionsApercu.length;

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

      {/* Actions réservées au propriétaire. */}
      {!lectureSeule && (
        <div className="apercu-actions">
          <Link to={`/factions?univers=${idUnivers}`}>
            Voir mes factions
          </Link>

          <Link to={`/factions/creer?univers=${idUnivers}`}>
            Ajouter une faction
          </Link>
        </div>
      )}
    </section>
  );
}
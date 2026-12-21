import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerLieux } from "../services/lieux.js";

const NOMBRE_APERCU = 3;

export default function ListeLieux({
  idUnivers,
  lectureSeule = false
}) {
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

  // Masquer la section lorsqu'aucun lieu n'existe.
  if (nombreLieux === 0) {
    if (lectureSeule) return null;

    return (
      <div className="apercu-actions">
        <Link to={`/lieux/creer?univers=${idUnivers}`}>
          Ajouter un lieu
        </Link>
      </div>
    );
  }

  // Afficher tous les lieux aux visiteurs.
  const lieuxApercu = lectureSeule
    ? lieux
    : lieux.slice(0, NOMBRE_APERCU);

  const nombreRestants =
    nombreLieux - lieuxApercu.length;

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

      {/* Actions réservées au propriétaire. */}
      {!lectureSeule && (
        <div className="apercu-actions">
          <Link to={`/lieux?univers=${idUnivers}`}>
            Voir mes lieux
          </Link>

          <Link to={`/lieux/creer?univers=${idUnivers}`}>
            Ajouter un lieu
          </Link>
        </div>
      )}
    </section>
  );
}
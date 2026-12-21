import { useEffect, useState } from "react";
import { Link } from "react-router";

import { listerPersonnages } from "../services/personnages.js";

const NOMBRE_APERCU = 3;

export default function ListePersonnages({
  idUnivers,
  lectureSeule = false
}) {
  const [personnages, setPersonnages] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerPersonnages() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerPersonnages(idUnivers);

        if (actif) {
          setPersonnages(donnees.personnages);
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

    chargerPersonnages();

    return () => {
      actif = false;
    };
  }, [idUnivers]);

  if (chargement) {
    return <p>Chargement des personnages...</p>;
  }

  if (erreur) {
    return <p role="alert">Erreur : {erreur}</p>;
  }

  const nombrePersonnages = personnages.length;

  // Masquer la section lorsqu'aucun personnage n'existe.
  if (nombrePersonnages === 0) {
    if (lectureSeule) return null;

    return (
      <div className="apercu-actions">
        <Link to={`/personnages/creer?univers=${idUnivers}`}>
          Ajouter un personnage
        </Link>
      </div>
    );
  }

  // Afficher tous les personnages aux visiteurs.
  const personnagesApercu = lectureSeule
    ? personnages
    : personnages.slice(0, NOMBRE_APERCU);

  const nombreRestants =
    nombrePersonnages - personnagesApercu.length;

  return (
    <section
      className="apercu-elements"
      aria-labelledby="titre-personnages"
    >
      <div className="apercu-entete">
        <h3 id="titre-personnages">Personnages</h3>

        <span>
          {nombrePersonnages} personnage
          {nombrePersonnages > 1 ? "s" : ""}
        </span>
      </div>

      <ul className="apercu-liste">
        {personnagesApercu.map((personnage) => (
          <li key={personnage.id_pers}>
            <Link to={`/personnages/${personnage.id_pers}`}>
              {personnage.nom_pers}
            </Link>
          </li>
        ))}
      </ul>

      {nombreRestants > 0 && (
        <p className="apercu-restants">
          Et {nombreRestants} autre
          {nombreRestants > 1 ? "s" : ""} personnage
          {nombreRestants > 1 ? "s" : ""}...
        </p>
      )}

      {/* Actions réservées au propriétaire. */}
      {!lectureSeule && (
        <div className="apercu-actions">
          <Link to={`/personnages?univers=${idUnivers}`}>
            Voir mes personnages
          </Link>

          <Link to={`/personnages/creer?univers=${idUnivers}`}>
            Ajouter un personnage
          </Link>
        </div>
      )}
    </section>
  );
}
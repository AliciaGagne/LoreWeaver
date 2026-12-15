import { useEffect, useState } from "react";
import { listerLieux } from "../services/lieux.js";

export default function ListeLieux({ idUnivers }) {
  const [lieux, setLieux] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let ignorerResultat = false;

    async function chargerLieux() {
      setChargement(true);
      setErreur("");

      try {
        const donnees = await listerLieux(idUnivers);

        if (!ignorerResultat) {
          setLieux(donnees.lieux);
        }
      } catch (error) {
        if (!ignorerResultat) {
          setErreur(error.message);
        }
      } finally {
        if (!ignorerResultat) {
          setChargement(false);
        }
      }
    }

    chargerLieux();

    return () => {
      ignorerResultat = true;
    };
  }, [idUnivers]);

  if (chargement) {
    return <p>Chargement des lieux...</p>;
  }

  if (erreur) {
    return <p role="alert">Erreur : {erreur}</p>;
  }

  return (
    <section aria-labelledby="titre-lieux">
      <h2 id="titre-lieux">Lieux de cet univers</h2>

      {lieux.length === 0 ? (
        <p>Aucun lieu n'a encore été créé.</p>
      ) : (
        <ul className="liste-lieux">
          {lieux.map((lieu) => (
            <li key={lieu.id_lieu} className="carte-lieu">
              <h3>{lieu.nom_lieu}</h3>

              {lieu.desc_lieu && (
                <p>{lieu.desc_lieu}</p>
              )}

              {lieu.hist_lieu && (
                <p>
                  <strong>Histoire :</strong> {lieu.hist_lieu}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
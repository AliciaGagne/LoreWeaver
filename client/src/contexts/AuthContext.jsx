import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

import {
  obtenirUtilisateurConnecte,
  deconnecterUtilisateur
} from "../services/auth.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const requeteCourante = useRef(0);

  async function actualiserUtilisateur() {
    const numero = ++requeteCourante.current;

    setChargement(true);
    setErreur("");

    try {
      const reponse = await obtenirUtilisateurConnecte();

      // Compatible avec une reponse { user: ... },
      // { utilisateur: ... } ou directement l'utilisateur.
      const compte =
        reponse.user ?? reponse.utilisateur ?? reponse;

      if (numero === requeteCourante.current) {
        setUtilisateur(compte);
      }

      return compte;
    } catch (error) {
      if (numero === requeteCourante.current) {
        setUtilisateur(null);

        // HTTP 401 signifie simplement :
        // aucune session authentifiee.
        if (error.status !== 401) {
          setErreur(
            error.message ||
            "Impossible de verifier la session."
          );
        }
      }

      if (error.status !== 401) {
        throw error;
      }

      return null;
    } finally {
      if (numero === requeteCourante.current) {
        setChargement(false);
      }
    }
  }

  async function deconnexion() {
    setErreur("");

    // Ne pas supprimer l'utilisateur avant que
    // le serveur confirme la deconnexion.
    await deconnecterUtilisateur();

    // Ignorer toute ancienne verification de session.
    requeteCourante.current++;

    setUtilisateur(null);
    setChargement(false);
  }

  useEffect(() => {
    let actif = true;

    async function verifierSession() {
      try {
        if (actif) {
          await actualiserUtilisateur();
        }
      } catch {
        // L'erreur est conservee dans le contexte.
      }
    }

    verifierSession();

    return () => {
      actif = false;
      requeteCourante.current++;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        utilisateur,
        chargement,
        erreur,
        actualiserUtilisateur,
        deconnexion
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexte = useContext(AuthContext);

  if (!contexte) {
    throw new Error(
      "useAuth doit etre utilise dans AuthProvider."
    );
  }

  return contexte;
}
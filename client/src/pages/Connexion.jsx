import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { connecterUtilisateur } from "../services/auth.js";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function Connexion() {
    const navigate = useNavigate();
    const { actualiserUtilisateur } = useAuth();
    
    const [email, setEmail] = useState("");
    const [motDePasse, setMotDePasse] = useState("");

    const [erreur, setErreur] = useState("");
    const[chargement, setChargement] = useState(false);

    async function gererConnexion(evenement) {
        evenement.preventDefault();

        setErreur("");
        setChargement(true);

        try {
            await connecterUtilisateur({
                email: email.trim(),
                password: motDePasse
            });

            // Récupérer l'utilisateur associé à la nouvelle session.
            await actualiserUtilisateur();

            // Rediriger vers l'accueil.
            navigate("/", { replace: true });

        } catch (error) {
            if (error.status ===401) {
                setErreur("Adresse courriel ou mot de passe incorrect.");
            } else if (error.status ===429) {
                setErreur( 
                    "Trop de tentatives de connexion. Réessayez plus tard."
                );
            } else if (error.status === 403) {
                setErreur(
                    "La vérification de sécurité a échoué. Actualisez la page et réessayez."
                );
            } else if (error.status === 503) {
                setErreur(
                    "La connexion est temporairement indisponible."
                );
            } else {
                setErreur(
                    error.message || "Impossible de se connecter."
                );
            }

        } finally {
            setChargement(false);
        }
    }

    return (
        <main>
            <h1>Se connecter</h1>
            <p>Retrouvez vos univers dans Lore Weaver.</p>

            <form onSubmit={gererConnexion}>
                <div>
                    <label htmlFor="email">
                        Adresse courriel
                    </label>

                    <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                    disabled={chargement}
                    />
                </div>

                <div>
                    <label htmlFor="motDePasse">
                        Mot de passe
                    </label>

                    <input
                    id="motDePasse"
                    type="password"
                    value={motDePasse}
                    onChange={(e) => setMotDePasse(e.target.value)}
                    autoComplete="current-password"
                    required
                    disabled={chargement}
                    />
                </div>

                {erreur && (
                    <p role="alert">{erreur}</p>
                )}

                <button
                    type="submit"
                    disabled={chargement}
                >
                    {chargement? "Connexion..." : "Se connecter"}
                </button>
            </form>

            <p>
                Vous n'avez pas encore de compte ?{" "}
                <Link to ="/inscription">
                    Créer un compte
                </Link>
            </p>
        </main>
    );
}


import { useState } from "react";
import { Link } from "react-router";
import { inscrireUtilisateur } from "../services/auth";

export default function Inscription() {
    const [nomUtilisateur, setNomUtilisateur] = useState("");
    const [email, setEmail] = useState("");
    const [motDePasse, setMotDePasse] = useState("");
    const [confirmation, setConfirmation] = useState("");

    const [erreur, setErreur] = useState("");
    const [succes, setSucces] = useState("");
    const [chargement, setChargement] = useState(false);

    async function gererInscription(evenement) {
        evenement.preventDefault();

        setErreur("");
        setSucces("");

        if(motDePasse.length < 8) {
            setErreur("Le mot de passe doit contenir au moins 8 caractères.");
            return;
        }

        if(motDePasse !== confirmation) {
            setErreur("Le mot de passe ne correspond pas.");
            return;
        }

        setChargement(true);

        try {
            await inscrireUtilisateur({
                nom_user: nomUtilisateur.trim(),
                email: email.trim(),
                password: motDePasse
            });
            
            setSucces("Compte créé avec succès ! Vous pouvez vous connecter.")

            setNomUtilisateur("");
            setEmail("");
            setMotDePasse("");
            setConfirmation("");
        } catch(error) {
            setErreur(
                error.message || "Impossible de créer le compte."
            );
        } finally {
            setChargement(false);
        }
    }

    return(
        <main>
            <h1>Créer un compte</h1>
            <p>Rejoignez Lore Weaver pour créer vos univers.</p>

            <form onSubmit={gererInscription}>
                <div>
                    <label htmlFor="nomUtilisateur">
                        Nom d'utilisateur
                    </label>
                    <input
                        id="nomUtilisateur"
                        type="text"
                        value={nomUtilisateur}
                        onChange={(e) => setNomUtilisateur(e.target.value)}
                        autoComplete="username"
                        required
                        disabled={chargement}
                    />
                </div>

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
                        autoComplete="new-password"
                        minLength={8}
                        required
                        disabled={chargement}
                    />
                    <small>Au moins 8 caractères.</small>
                </div>

                <div>
                    <label htmlFor="confirmation">
                        Confirmer le mot de passe
                    </label>
                    <input
                        id="confirmation"
                        type="password"
                        value={confirmation}
                        onChange={(e) => setConfirmation(e.target.value)}
                        autoComplete="new-password"
                        required
                        disabled={chargement}
                    />
                </div>

                {erreur && <p role="alert">{erreur}</p>}
                {succes && <p role="status">{succes}</p>}

                <button type="submit" disabled={chargement}>
                    {chargement ? "Inscription..." : "Créer mon compte"}
                </button>
            </form>

            <p>
                Vous avez déjà un compte ?{" "}
                <Link to="/connexion">Se connecter</Link>
            </p>

        </main>
    );
}
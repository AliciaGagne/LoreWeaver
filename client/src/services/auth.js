const API_AUTH = "/api/auth";

let csrfToken = null;

//Traiter les reponses HTTP de l'API
async function lireReponse(reponse) {
    let donnees = {};

    try {
        donnees = await reponse.json();
    } catch {
        // Certaines réponses peuvent ne pas contenir de JSON
    }
    
    if (!reponse.ok) {
        const erreur = new Error(
            donnees.error || "Une erreur est survenue."
        );

        erreur.status = reponse.status;
        throw erreur;
    }

    return donnees;
}

// Obtenir le jeton CSRF associe a la session
export async function obtenirJetonCSRF() {
    if (csrfToken) {
        return csrfToken;
    }

    const reponse = await fetch(`${API_AUTH}/csrf-token`, {
       method: "GET",
       credentials: "same-origin",
       cache: "no-store" 
    });

    const donnees = await lireReponse(reponse);
    csrfToken = donnees.csrfToken;
    return csrfToken;
}

// Effectuer une requete protegee par un jeton CSRF
async function requeteProtegee(route, donnees) {
    const jeton = await obtenirJetonCSRF();

    const reponse = await fetch(`${API_AUTH}${route}`, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": jeton
        },
        body: JSON.stringify(donnees)
    });

    return lireReponse(reponse);
}

// Inscrire un nouvel utilisateur
export async function inscrireUtilisateur({
    nom_user,
    email,
    password
}) {
    return requeteProtegee("/register", {
        nom_user,
        email,
        password
    });
}

// Connecter un utilisateur
export async function connecterUtilisateur({
    email,
    password
}) {
    const resultat = await requeteProtegee("/login", {
        email,
        password
    });

    // La connexion regenere la session Express. L'ancien jeton CSRF n'est donc plus valide
    csrfToken = null;

    return resultat;
}

// Recuperer l'utilisateur connecte
export async function obtenirUtilisateurConnecte() {
    const reponse = await fetch(`${API_AUTH}/me`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
    });
    
    return lireReponse(reponse);
}

// Deconnecter l'utilisateur
export async function deconnecterUtilisateur() {
    try {
        return await requeteProtegee("/logout", {});
    } finally {
        csrfToken = null;
    }
}
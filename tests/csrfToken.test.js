import test from "node:test";
import assert from "node:assert/strict";
import {
    fournirJetonCSRF,
    verifierJetonCSRF
} from "../src/middlewares/csrfToken.js";

function creerReponse() {
    return {
        statusCode: 200,
        body: null,
        headers: {},

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        },

        set(nom, valeur) {
            this.headers[nom] = valeur;
            return this;
        }
    };
}

function creerSession() {
    return {
        save(callback) {
            callback(null);
        }
    };
}

test ("CSRF : generation d'un jeton de session", () => {
    const session = creerSession();
    const res = creerReponse();

    fournirJetonCSRF(
        { session },
        res,
        (error) => {
            if (error) throw error;
        }
    );

    assert.equal(res.statusCode, 200);
    assert.match(res.body.csrfToken, /^[a-f0-9]{64}$/);
    assert.equal(session.csrfToken, res.body.csrfToken);
    assert.equal(res.headers["Cache-Control"], "no-store");
});

test("CSRF : jeton valide accepte", () => {
    const jeton = "a".repeat(64);
    let autorise = false;

    const req = {
        method: "POST",
        session: { csrfToken: jeton },
        get: () => jeton
    };

    verifierJetonCSRF(req, creerReponse(), () => {
        autorise = true;
    });

    assert.equal(autorise, true);
});

test("CSRF : jeton incorrect refuse", () => {
    const req = {
        method: "POST",
        session: { csrfToken: "a". repeat(64) },
        get: () => "b".repeat(64)
    };

    const res = creerReponse();
    
    verifierJetonCSRF(req, res, () => {
        throw new Error("La requête aurait du etre refusee");
    });

    assert.equal(res.statusCode, 403);
});

test("CSRF : jeton absent refuse", () => {
    const req = {
        method: "POST",
        session: { csrfToken: "a".repeat(64) },
        get: () => undefined
    };

    const res = creerReponse();

    verifierJetonCSRF(req, res, () => {
        throw new Error ("La requete aurait du etre refusee");
    });

    assert.equal(res.statusCode, 403);
});

test("CSRF : requete GET autorisee", () => {
    let autorise = false;

    verifierJetonCSRF (
        { method: "GET" },
        creerReponse(),
        () => {
            autorise = true;
        }
    );

    assert.equal(autorise, true);
});

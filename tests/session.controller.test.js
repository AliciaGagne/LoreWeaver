
import test from "node:test";
import assert from "node:assert/strict";

import {
  createSessionHandlers
} from "../src/controllers/session.controller.js";

// Compte fictif utilise uniquement dans les tests
const utilisateurTest = {
  id_user: 1,
  nom_user: "TesteurLore",
  email: "test-lore@example.com",
  mdp_hash: "hash-fictif"
};

// Simuler la reponse Express
function creerReponse() {
  return {
    statusCode: 200,
    body: null,
    cookieSupprime: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.body = data;
      return this;
    },

    clearCookie(name) {
      this.cookieSupprime = name;
      return this;
    }
  };
}

// Simuler une session Express
function creerSession() {
  return {
    userId: undefined,
    regeneree: false,
    sauvegardee: false,
    detruite: false,

    regenerate(callback) {
      this.userId = undefined;
      this.regeneree = true;
      callback(null);
    },

    save(callback) {
      this.sauvegardee = true;
      callback(null);
    },

    destroy(callback) {
      this.userId = undefined;
      this.detruite = true;
      callback(null);
    }
  };
}

// Simuler les dependances de l'authentification
function creerHandlers({ motDePasseValide = true } = {}) {
  const prisma = {
    utilisateur: {
      findFirst: async () => utilisateurTest,
      findUnique: async () => ({
        id_user: utilisateurTest.id_user,
        nom_user: utilisateurTest.nom_user,
        email: utilisateurTest.email
      })
    }
  };

  return createSessionHandlers({
    getPrisma: async () => prisma,
    verifyPassword: async () => motDePasseValide
  });
}

function next(error) {
  if (error) throw error;
}

test("Connexion : identifiants valides", async () => {
  const { login } = creerHandlers();
  const session = creerSession();
  const res = creerReponse();

  await login({
    body: {
      email: "test-lore@example.com",
      password: "MotDePasseTest123!"
    },
    session
  }, res, next);

  assert.equal(res.statusCode, 200);
  assert.equal(session.userId, 1);
  assert.equal(session.regeneree, true);
  assert.equal(session.sauvegardee, true);
  assert.equal(res.body.utilisateur.nom_user, "TesteurLore");

  // Ne jamais retourner le hash
  assert.equal(
    "mdp_hash" in res.body.utilisateur,
    false
  );
});

test("Connexion : mauvais mot de passe", async () => {
  const { login } = creerHandlers({
    motDePasseValide: false
  });

  const session = creerSession();
  const res = creerReponse();

  await login({
    body: {
      email: "test-lore@example.com",
      password: "MauvaisMotDePasse123!"
    },
    session
  }, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(session.userId, undefined);
  assert.equal(session.sauvegardee, false);
});

test("Connexion : donnees manquantes", async () => {
  const { login } = creerHandlers();
  const res = creerReponse();

  await login({
    body: {},
    session: creerSession()
  }, res, next);

  assert.equal(res.statusCode, 400);
});

test("Session : utilisateur connecte", async () => {
  const { me } = creerHandlers();
  const res = creerReponse();

  await me({
    session: { userId: 1 }
  }, res, next);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.utilisateur.id_user, 1);
  assert.equal(
    "mdp_hash" in res.body.utilisateur,
    false
  );
});

test("Session : utilisateur non connecte", async () => {
  const { me } = creerHandlers();
  const res = creerReponse();

  await me({
    session: {}
  }, res, next);

  assert.equal(res.statusCode, 401);
});

test("Deconnexion : destruction de la session", () => {
  const { logout } = creerHandlers();
  const session = creerSession();
  session.userId = 1;

  const res = creerReponse();

  logout({ session }, res, next);

  assert.equal(res.statusCode, 200);
  assert.equal(session.detruite, true);
  assert.equal(session.userId, undefined);
  assert.equal(
    res.cookieSupprime,
    "loreweaver.sid"
  );
});

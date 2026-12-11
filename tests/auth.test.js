import test from "node:test";
import assert from "node:assert/strict";
import { createRegisterHandler } from "../src/controllers/auth.controller.js";

function creerReponse() {
  return {
    statusCode: 200,
    body: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.body = data;
      return this;
    }
  };
}

const donneesValides = {
  nom_user: "Testeur",
  email: "test@example.com",
  password: "MotDePasseTest123!"
};

test("Inscription : création réussie", async () => {
  let donneesEnregistrees;

  const prisma = {
    utilisateur: {
      create: async ({ data }) => {
        donneesEnregistrees = data;

        return {
          id_user: 1,
          nom_user: data.nom_user,
          email: data.email
        };
      }
    }
  };

  const register = createRegisterHandler({
    prisma,
    hashPassword: async () => "hash-de-test"
  });

  const res = creerReponse();

  await register({ body: donneesValides }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.utilisateur.nom_user, "Testeur");
  assert.equal(donneesEnregistrees.mdp_hash, "hash-de-test");
  assert.equal("mdp_hash" in res.body.utilisateur, false);
});

test("Inscription : mot de passe trop court", async () => {
  const register = createRegisterHandler({
    prisma: {},
    hashPassword: async () => {
      throw new Error("Ne devrait pas être appelé");
    }
  });

  const res = creerReponse();

  await register({
    body: {
      ...donneesValides,
      password: "123"
    }
  }, res);

  assert.equal(res.statusCode, 400);
});

test("Inscription : compte déjà existant", async () => {
  const prisma = {
    utilisateur: {
      create: async () => {
        const error = new Error("Contrainte UNIQUE");
        error.code = "P2002";
        throw error;
      }
    }
  };

  const register = createRegisterHandler({
    prisma,
    hashPassword: async () => "hash-de-test"
  });

  const res = creerReponse();

  await register({ body: donneesValides }, res);

  assert.equal(res.statusCode, 409);
});
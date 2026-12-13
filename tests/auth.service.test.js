
import test from "node:test";
import assert from "node:assert/strict";

import {
  createAuthService
} from "../src/services/auth.service.js";

// Utilisateur fictif pour les tests
const utilisateurTest = {
  id_user: 1,
  nom_user: "TesteurLore",
  email: "test-lore@example.com",
  mdp_hash: "hash-fictif"
};

test("Connexion : identifiants valides", async () => {
  const prisma = {
    utilisateur: {
      findFirst: async () => utilisateurTest
    }
  };

  const authService = createAuthService({
    prisma,
    verifyPassword: async () => true
  });

  const resultat = await authService.verifierIdentifiants(
    "test-lore@example.com",
    "MotDePasseTest123!"
  );

  assert.equal(resultat.id_user, 1);
  assert.equal(resultat.nom_user, "TesteurLore");

  // Le hash ne doit jamais etre retourne
  assert.equal("mdp_hash" in resultat, false);
});

test("Connexion : mauvais mot de passe", async () => {
  const prisma = {
    utilisateur: {
      findFirst: async () => utilisateurTest
    }
  };

  const authService = createAuthService({
    prisma,
    verifyPassword: async () => false
  });

  const resultat = await authService.verifierIdentifiants(
    "test-lore@example.com",
    "MauvaisMotDePasse123!"
  );

  assert.equal(resultat, null);
});

test("Connexion : utilisateur inexistant", async () => {
  const prisma = {
    utilisateur: {
      findFirst: async () => null
    }
  };

  const authService = createAuthService({
    prisma,
    verifyPassword: async () => {
      throw new Error("La verification ne devrait pas etre appelee");
    }
  });

  const resultat = await authService.verifierIdentifiants(
    "inconnu@example.com",
    "MotDePasseTest123!"
  );

  assert.equal(resultat, null);
});

test("Connexion : informations invalides", async () => {
  const authService = createAuthService({
    prisma: {},
    verifyPassword: async () => false
  });

  const resultat = await authService.verifierIdentifiants(
    "",
    ""
  );

  assert.equal(resultat, null);
});

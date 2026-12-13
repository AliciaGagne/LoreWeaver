import test from "node:test";
import assert from "node:assert/strict";
import express from "express";

import {
  creerProtectionCSRF
} from "../src/middlewares/csrfProtection.js";

test("Protection CSRF : validation des origines", async (t) => {
  // Application Express isolee pour les tests
  const app = express();

  app.use(
    "/api",
    creerProtectionCSRF("http://localhost:5173")
  );

  app.post("/api/test", (req, res) => {
    res.status(200).json({
      message: "Requete acceptee"
    });
  });

  app.get("/api/test", (req, res) => {
    res.status(200).json({
      message: "Lecture acceptee"
    });
  });

  const serveur = app.listen(0);

  await new Promise((resolve) => {
    serveur.once("listening", resolve);
  });

  t.after(async () => {
    await new Promise((resolve, reject) => {
      serveur.close((error) =>
        error ? reject(error) : resolve()
      );
    });
  });

  const adresse =
    `http://127.0.0.1:${serveur.address().port}/api/test`;

  await t.test("Origine autorisee", async () => {
    const reponse = await fetch(adresse, {
      method: "POST",
      headers: {
        Origin: "http://localhost:5173"
      }
    });

    assert.equal(reponse.status, 200);
  });

  await t.test("Origine inconnue", async () => {
    const reponse = await fetch(adresse, {
      method: "POST",
      headers: {
        Origin: "https://site-inconnu.example"
      }
    });

    assert.equal(reponse.status, 403);
  });

  await t.test("Origine absente", async () => {
    const reponse = await fetch(adresse, {
      method: "POST"
    });

    assert.equal(reponse.status, 403);
  });

  await t.test("Requete GET autorisee", async () => {
    const reponse = await fetch(adresse);

    assert.equal(reponse.status, 200);
  });
});
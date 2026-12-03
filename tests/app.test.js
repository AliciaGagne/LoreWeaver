import test from "node:test";
import assert from "node:assert/strict";

import app from "../src/app.js";

test("La route /api/health fonctionne", async (t) => {
  // Demarrer un serveur temporaire
  const server = app.listen(0);

  // Fermer le serveur apres le test
  t.after(() => {
    server.close();
  });

  await new Promise((resolve) => {
    server.once("listening", resolve);
  });

  const port = server.address().port;

  const response = await fetch(
    `http://localhost:${port}/api/health`
  );

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.deepEqual(data, {
    status: "ok",
    application: "Lore Weaver"
  });
});

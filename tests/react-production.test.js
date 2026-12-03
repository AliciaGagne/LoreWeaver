
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const reactBuildExists = existsSync(
  "client/dist/index.html"
);

test(
  "Express sert la page React en production",
  {
    skip: !reactBuildExists,
    timeout: 10000
  },
  async (t) => {
    // Configurer le mode production avant d'importer Express
    process.env.NODE_ENV = "production";

    const { default: app } = await import(
      "../src/app.js"
    );

    const server = app.listen(0);

    await new Promise((resolve) => {
      server.once("listening", resolve);
    });

    // Fermer le serveur apres le test
    t.after(async () => {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    });

    const port = server.address().port;

    const response = await fetch(
      `http://127.0.0.1:${port}/`
    );

    assert.equal(response.status, 200);

    const html = await response.text();

    assert.match(html, /Lore Weaver/i);
  }
);

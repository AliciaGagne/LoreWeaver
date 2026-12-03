import { useState } from "react";
import "./App.css";

function App() {
  const [message, setMessage] = useState("");

  function commencer() {
    setMessage("Bienvenue ! Votre aventure commence ici.");
  }

  return (
    <>
      <header>
        <h1>Lore Weaver</h1>
        <p>Donnez vie à vos univers fictifs.</p>
      </header>

      <main>
        <h2>Bienvenue dans Lore Weaver</h2>

        <p>
          Créez vos propres univers, personnages,
          lieux et factions dans un seul endroit.
        </p>

        <button onClick={commencer}>
          Commencer
        </button>

        <p>{message}</p>
      </main>
    </>
  );
}

export default App;

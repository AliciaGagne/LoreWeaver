import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [message, setMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('Vérification en cours...');

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Erreur de connexion au serveur');
        }

        return response.json();
      })
      .then((data) => {
        if (data.status === 'ok') {
          setServerStatus('Serveur opérationnel');
        } else {
          setServerStatus('Serveur indisponible');
        }
      })
      .catch((error) => {
        console.error(error);
        setServerStatus('Serveur inaccessible');
      });
  }, []);

  function handleWelcomeClick() {
    setMessage('Bienvenue dans Lore Weaver !');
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
          Créez vos propres univers, lieux et factions
          dans un seul endroit.
        </p>

        <button id="welcome-button" onClick={handleWelcomeClick}>
          Commencer
        </button>

        <p id="message">{message}</p>

        <p>
          État du serveur : {serverStatus}
        </p>
      </main>
    </>
  );
}

export default App;
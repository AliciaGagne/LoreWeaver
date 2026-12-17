import { Routes, Route, Link } from "react-router";

import { AuthProvider } from "./contexts/AuthContext.jsx";
import NavigationAuth from "./components/NavigationAuth.jsx";

import Accueil from "./pages/Accueil";
import Inscription from "./pages/Inscription";
import Connexion from "./pages/Connexion";
import PageIntrouvable from "./pages/PageIntrouvable";
import MesUnivers from "./pages/MesUnivers";
import CreerUnivers from "./pages/CreerUnivers";
import DetailsUnivers from "./pages/DetailsUnivers.jsx";
import ModifierUnivers from "./pages/ModifierUnivers.jsx";
import Corbeille from "./pages/Corbeille.jsx";
import CreerLieu from "./pages/CreerLieu.jsx";
import TousLieux from "./pages/TousLieux.jsx";
import DetailsLieu from "./pages/DetailsLieu.jsx";
import ModifierLieu from "./pages/ModifierLieu.jsx";
import DetailsEvenement from "./pages/DetailsEvenement.jsx";
import CreerEvenement from "./pages/CreerEvenement.jsx";
import ModifierEvenement from "./pages/ModifierEvenement.jsx";
import TousEvenements from "./pages/TousEvenements.jsx";
import TousFactions from "./pages/TousFactions.jsx";
import CreerFaction from "./pages/CreerFaction.jsx";
import DetailsFaction from "./pages/DetailsFaction.jsx";
import ModifierFaction from "./pages/ModifierFaction.jsx";

import "./App.css";

function App() {
  return (
    <AuthProvider>
      <header>
        <h1>Lore Weaver</h1>
        <p>Donnez vie à vos univers fictifs.</p>

        <nav>
          <Link to="/">Accueil</Link>
          <NavigationAuth />
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Accueil />} />
        <Route path="/inscription" element={<Inscription />} />
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/mes-univers" element={<MesUnivers />} />
        <Route path="/univers/creer" element={<CreerUnivers />} />
        <Route path="/univers/:id" element={<DetailsUnivers />} />
        <Route path="/univers/:id/modifier" element={<ModifierUnivers />} />
        <Route path="/corbeille" element={<Corbeille />} />
        <Route path="/lieux/creer" element={<CreerLieu />}/>        
        <Route path="/lieux" element={<TousLieux />} />
        <Route path="/lieux/:idLieu" element={<DetailsLieu />} />
        <Route path="/lieux/:idLieu/modifier" element={<ModifierLieu />} />
        <Route path="/evenements/:idEven" element={<DetailsEvenement />} />
        <Route path="/evenements/creer" element={<CreerEvenement />} />
        <Route path="/evenements/:idEven/modifier" element={<ModifierEvenement />} />
        <Route path="/evenements" element={<TousEvenements />} />
        <Route path="/factions" element={<TousFactions />} />
        <Route path="/factions/creer" element={<CreerFaction />} />
        <Route path="/factions/:idFaction" element={<DetailsFaction />} />
        <Route path="/factions/:idFaction/modifier" element={<ModifierFaction />} />
        <Route path="*" element={<PageIntrouvable />} />

      </Routes>
    </AuthProvider>
  );
}

export default App;

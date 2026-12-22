import "./App.css";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import StartPage from "./pages/StartPage";
import Match from "./pages/Match";
import CreateMatch from "./pages/CreateMatch";
import CreateTournament from "./pages/CreateTournament";
import Tournaments from "./pages/Tournaments";
import TournamentAdmin from "./pages/TournamentAdmin";
import TournamentDisplay from "./pages/TournamentDisplay";
import TournamentOverlay from "./pages/TournamentOverlay";
import TournamentView from "./pages/TournamentView";
import GrantAdminAccess from "./pages/GrantAdminAccess";
import ClaimAccess from "./pages/ClaimAccess";
import DemoMatch from "./pages/DemoMatch";
import UserAdmin from "./pages/UserAdmin";

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/match" element={<CreateMatch />} />
        <Route path="/match/:matchId" element={<Match />} />
        <Route path="/create-tournament" element={<CreateTournament />} />
        <Route path="/tournaments" element={<Tournaments />} />
        <Route path="/tournament/:tournamentSlug" element={<TournamentView />} />
        <Route path="/tournament/" element={<TournamentView />} />
        <Route path="/tournamentadmin/:tournamentSlug" element={<TournamentAdmin />} />
        <Route path="/tournamentoverlay" element={<TournamentOverlay />} />
        <Route path="/tournamentdisplay" element={<TournamentDisplay />} />
        <Route path="/get-access/:accessCode" element={<GrantAdminAccess />} />
        <Route path="/claim-access/:tournamentSlug" element={<ClaimAccess />} />
        <Route path="/admin" element={<UserAdmin />} />
        <Route path="/demo" element={<DemoMatch />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

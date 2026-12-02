import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { CountriesProvider } from './context/CountriesContext.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { PlayPage } from './pages/PlayPage.jsx';
import { NearbyPage } from './pages/NearbyPage.jsx';
import { CountryPage } from './pages/CountryPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

export default function App() {
  return (
    <CountriesProvider>
      <BrowserRouter>
        <div className="app-shell">
          <header className="topbar">
            <div className="topbar-inner">
              <NavLink to="/" className="brand">
                Через границы
              </NavLink>
              <nav className="nav-links">
                <NavLink to="/" end>
                  Новая игра
                </NavLink>
                <NavLink to="/play">Игра</NavLink>
                <NavLink to="/nearby">Рядом</NavLink>
                <NavLink to="/history">История</NavLink>
              </nav>
            </div>
          </header>

          <main className="main-container">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/play" element={<PlayPage />} />
              <Route path="/nearby" element={<NearbyPage />} />
              <Route path="/country/:code" element={<CountryPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </CountriesProvider>
  );
}

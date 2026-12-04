import { Link, Outlet, useLocation } from 'react-router-dom';
import { Building2, Calendar, ClipboardCheck, LayoutDashboard, LogOut, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard },
  { to: '/clubs', label: 'ADE & Clubs', icon: Users },
  { to: '/activites', label: 'Activités', icon: ClipboardCheck },
  { to: '/calendrier', label: 'Calendrier global', icon: Calendar },
  { to: '/salles', label: 'Salles & espaces', icon: Building2 },
];

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="app-shell">
      <aside className="app-sidebar print:hidden">
        <div>
          <Link className="brand-lockup" to="/" aria-label="ENSET, tableau de bord">
            <span className="brand-mark">E</span>
            <span>
              <strong>ENSET Mohammedia</strong>
              <small>Vie estudiantine</small>
            </span>
          </Link>
          <nav className="side-nav" aria-label="Navigation principale">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link key={to} to={to} className={`side-nav-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
                  <Icon aria-hidden="true" size={18} />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-account">
          <div className="account-avatar" aria-hidden="true">{user?.prenom?.[0]}{user?.nom?.[0]}</div>
          <div className="account-copy">
            <strong>{user?.prenom} {user?.nom}</strong>
            <span>{user?.roleSysteme}</span>
          </div>
          <button type="button" className="icon-button signout-button" onClick={logout} title="Déconnexion" aria-label="Déconnexion">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <main className="app-main">
        <header className="mobile-brand">
          <span className="brand-mark">E</span>
          <strong>ENSET Mohammedia</strong>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

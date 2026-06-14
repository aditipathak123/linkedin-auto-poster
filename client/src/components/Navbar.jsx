import { NavLink, useNavigate } from 'react-router-dom';
import { History, LayoutDashboard, LogOut, Settings } from 'lucide-react';
import Logo from './Logo';

const navLinkClass = ({ isActive }) =>
  [
    'inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition hover:-translate-y-0.5',
    isActive
      ? 'bg-gradient-to-r from-teal-300 to-blue-400 text-slate-950 shadow-lg shadow-teal-950/20'
      : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white',
  ].join(' ');

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/75 px-4 py-3 shadow-2xl shadow-black/20 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo size="md" />
          <div>
            <span className="block font-extrabold text-white">Career Auto Poster</span>
            <span className="block text-xs font-semibold text-slate-400">Agentic publishing workspace</span>
          </div>
        </div>
        <nav className="flex flex-wrap items-center gap-2">
          <NavLink className={navLinkClass} to="/dashboard"><LayoutDashboard size={16} /> Dashboard</NavLink>
          <NavLink className={navLinkClass} to="/history"><History size={16} /> History</NavLink>
          <NavLink className={navLinkClass} to="/settings"><Settings size={16} /> Settings</NavLink>
          <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-full border border-red-300/10 bg-red-400/10 px-4 py-2 text-sm font-bold text-red-100 hover:-translate-y-0.5 hover:bg-red-400/20">
            <LogOut size={16} />
            Logout
          </button>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;

import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Trophy, Users, BookOpen, Settings, ClipboardList, LogOut } from 'lucide-react';
import { signOut } from '../lib/supabase';

interface NavigationProps {
  user: { role: string } | null;
}

const Navigation: React.FC<NavigationProps> = ({ user }) => {
  const navItems = [
    { to: '/', icon: Home, label: 'Inicio' },
    { to: '/scoreboard', icon: Trophy, label: 'Scoreboard' },
    { to: '/prs', icon: BookOpen, label: 'Mi Diario' },
    { to: '/community', icon: Users, label: 'Comunidad' },
    { to: '/attendance', icon: ClipboardList, label: 'Asistencia' },
    ...(user?.role === 'coach' ? [{ to: '/admin', icon: Settings, label: 'Admin' }] : []),
  ];

  const handleLogout = () => {
    void signOut();
  };

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-slate-900 border-t border-slate-800 flex justify-around items-center p-2 z-50 md:top-0 md:bottom-auto md:flex-col md:w-20 md:h-full md:border-r md:border-t-0">
      <div className="hidden md:block mb-8 mt-4">
        <div className="bg-orange-600 p-2 rounded-lg shadow-lg shadow-orange-600/20">
          <Trophy className="text-white w-6 h-6" />
        </div>
      </div>
      <div className="flex w-full justify-around md:flex-col md:gap-4 md:items-center">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center p-2 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'text-orange-500 bg-slate-800 md:bg-orange-500 md:text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <item.icon className="w-6 h-6" />
            <span className="text-[10px] mt-1 font-medium md:hidden">{item.label}</span>
          </NavLink>
        ))}
        <button
          onClick={handleLogout}
          className="flex flex-col items-center p-2 rounded-xl text-slate-400 hover:text-red-500 transition-all duration-200 md:mt-auto md:mb-4"
        >
          <LogOut className="w-6 h-6" />
          <span className="text-[10px] mt-1 font-medium md:hidden">Salir</span>
        </button>
      </div>
    </nav>
  );
};

export default Navigation;

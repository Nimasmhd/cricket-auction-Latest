import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';


import {
  LayoutDashboard,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Users,
  Settings,
  Menu
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}


const Sidebar = ({ isOpen, setIsOpen }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
    { icon: Trophy, label: 'My Auctions', path: '/auctions' },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900
        text-white transition-all duration-300 ease-in-out z-50
        ${isOpen ? 'w-64' : 'w-20'}
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-slate-700">
  <div className="flex items-center gap-3">
    
    {/* Logo container */}
    <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg flex items-center justify-center">
      <img 
        src="logo.png" 
        alt="NMS Cric Auction Logo" 
        className="w-full h-full object-contain"
      />
    </div>

    {isOpen && (
      <span className="font-bold text-lg bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
        NMSCricAuction
      </span>
    )}
  </div>

  <button
    onClick={() => setIsOpen(!isOpen)}
    className="p-2 rounded-lg hover:bg-slate-700 transition-colors hidden lg:flex"
  >
    {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
  </button>
</div>

        {/* Navigation */}
        <nav className="mt-6 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all duration-200
                  ${isActive
                    ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-400 border border-amber-500/30'
                    : 'hover:bg-slate-700/50 text-slate-300 hover:text-white'
                  }`}
              >
                <Icon size={22} className={isActive ? 'text-amber-400' : ''} />
                {isOpen && <span className="font-medium">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
                  <div
          onClick={() => navigate('/developer')}
          className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700 cursor-pointer hover:bg-slate-800 transition"
        >
          <div className={`flex items-center gap-3 ${!isOpen && 'justify-center'}`}>
            
            <div className="w-14 h-14 rounded-full overflow-hidden">
              <img
                src="/profile.jpeg"
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>

            {isOpen && (
              <div>
                <p className="text-sm font-medium">Developer</p>
                <p className="text-xs text-slate-400">M.R.M Nimas</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, ShieldCheck, LogOut, LogIn, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Header({ onMenuClick, title = 'Dashboard', subtitle = 'Welcome back' }) {
  const [hasNotification] = useState(true);
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Formatted date string
  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-[#EDF1E9] text-[#496B50] border-[#D8E2D3]';
      case 'chef':
        return 'bg-[#EAF0E6] text-[#66835F] border-[#D8E2D3]';
      default:
        return 'bg-[#F0F1EB] text-[#64796B] border-[#DCE1D7]';
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-18 px-4 sm:px-8 bg-[#F5F3ED]/80 backdrop-blur-md border-b border-[#E4E1D7]">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 text-[#788278] hover:text-[#26382D] rounded-xl hover:bg-[#F0EFE8] lg:hidden transition-colors"
          aria-label="Open sidebar"
        >
          <Menu size={20} />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {title}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#314C3B]/15 text-[#496B50] border border-[#496B50]/30">
              <ShieldCheck size={11} />
              WORKSPACE
            </span>
          </div>
          <p className="text-xs text-[#788278] hidden sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      {/* Right: Date, Notification, Profile & Logout */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Date Display */}
        <div className="hidden md:flex items-center px-3 py-1.5 rounded-xl bg-white border border-[#E4E1D7] text-xs text-[#526257]">
          <span className="text-[#788278] mr-1.5">Today</span>
          <span className="font-medium text-[#34483B]">{currentDate}</span>
        </div>

        {/* Notification Bell */}
        <button
          type="button"
          className="relative p-2 text-[#788278] hover:text-[#26382D] rounded-xl hover:bg-[#F0EFE8] transition-colors"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={18} />
          {hasNotification && (
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#6E8A68] ring-2 ring-[#F5F3ED]" />
          )}
        </button>

        {/* User Profile Section */}
        {isAuthenticated && user ? (
          <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-[#E4E1D7]">
            <div className="w-8 h-8 rounded-xl bg-[#314C3B] flex items-center justify-center text-xs font-bold text-white shadow-sm">
              {user.name
                ? user.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : 'MB'}
            </div>
            <div className="hidden xl:flex flex-col text-left">
              <span className="text-xs font-semibold text-white leading-tight">
                {user.name}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <span
                  className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${getRoleBadge(
                    user.role
                  )}`}
                >
                  {user.role}
                </span>
                <span className="text-[10px] text-[#788278] truncate max-w-[120px]">
                  {user.email}
                </span>
              </div>
            </div>

            {/* Logout Action */}
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-[#788278] hover:text-[#A85D52] hover:bg-[#F8EEEB] transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#314C3B]/20 hover:bg-[#314C3B]/30 text-[#496B50] text-xs font-bold transition-all cursor-pointer"
          >
            <LogIn size={14} />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
}

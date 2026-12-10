import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ShoppingBasket,
  BarChart3,
  Utensils,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Activity,
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard',    to: '/dashboard',    icon: LayoutDashboard },
  { label: 'Recipes',      to: '/recipes',      icon: BookOpen },
  { label: 'Ingredients',  to: '/ingredients',  icon: ShoppingBasket },
  { label: 'Analytics',    to: '/analytics',    icon: BarChart3 },
  { label: 'Price Impact', to: '/price-impact', icon: Activity },
];

export default function Sidebar({
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#FBFAF6] border-r border-[#E4E1D7] transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-[72px]' : 'w-[250px]'}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-18 px-4 border-b border-[#E4E1D7]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-[#314C3B] flex items-center justify-center shadow-lg shadow-[#314C3B]/20">
              <Utensils size={20} className="text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-base font-bold text-white tracking-tight truncate flex items-center gap-1.5">
                  MenuMargin
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#6E8A68]" />
                </span>
                <span className="text-xs text-[#788278] truncate font-normal">
                  Cost &amp; Margin SaaS
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          <button
            onClick={() => setIsMobileOpen(false)}
            className="p-1.5 text-[#788278] hover:text-[#26382D] rounded-lg hover:bg-[#EEECE4] lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>

          {/* Desktop collapse toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 text-[#788278] hover:text-[#26382D] rounded-lg hover:bg-[#F0EFE8] transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {!isCollapsed && (
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-[#788278] uppercase">
              Main Menu
            </div>
          )}

          {navItems.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setIsMobileOpen(false)}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#314C3B]/15 text-white border border-[#496B50]/30 shadow-sm'
                    : 'text-[#788278] hover:text-[#34483B] hover:bg-[#F4F2EC] border border-transparent'
                } ${isCollapsed ? 'justify-center px-2' : ''}`
              }
              title={isCollapsed ? label : undefined}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={19}
                    className={`flex-shrink-0 transition-colors ${
                      isActive ? 'text-[#496B50]' : 'text-[#788278] group-hover:text-[#34483B]'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{label}</span>
                  )}
                  {isActive && !isCollapsed && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#314C3B]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Student / Author Profile Footer */}
        <div className="p-3 border-t border-[#E4E1D7] bg-[#F7F6F1]">
          {!isCollapsed ? (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-[#E4E1D7]">
              <div className="w-9 h-9 rounded-lg bg-[#314C3B]/20 border border-[#496B50]/40 flex items-center justify-center text-xs font-bold text-[#496B50] flex-shrink-0">
                MB
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-white truncate">
                  Manish BNR
                </span>
                <span className="text-[10px] text-[#788278] truncate">
                  Restaurant workspace
                </span>
                <span className="text-[10px] text-[#66835F] flex items-center gap-1 font-medium mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6E8A68] animate-pulse" />
                  Operations workspace
                </span>
              </div>
            </div>
          ) : (
            <div
              className="w-10 h-10 mx-auto rounded-xl bg-[#314C3B]/20 border border-[#496B50]/40 flex items-center justify-center text-xs font-bold text-[#496B50]"
              title="MenuMargin workspace"
            >
              MB
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

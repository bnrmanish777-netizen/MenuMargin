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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#111827] border-r border-slate-800/80 transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-[72px]' : 'w-[250px]'}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-18 px-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] flex items-center justify-center shadow-lg shadow-[#8B5CF6]/20">
              <Utensils size={20} className="text-white" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-base font-bold text-white tracking-tight truncate flex items-center gap-1.5">
                  MenuMargin
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                </span>
                <span className="text-xs text-slate-400 truncate font-normal">
                  Cost &amp; Margin SaaS
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          <button
            onClick={() => setIsMobileOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 lg:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>

          {/* Desktop collapse toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {!isCollapsed && (
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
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
                    ? 'bg-[#8B5CF6]/15 text-white border border-[#8B5CF6]/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                } ${isCollapsed ? 'justify-center px-2' : ''}`
              }
              title={isCollapsed ? label : undefined}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={19}
                    className={`flex-shrink-0 transition-colors ${
                      isActive ? 'text-[#8B5CF6]' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{label}</span>
                  )}
                  {isActive && !isCollapsed && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#8B5CF6]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Student / Author Profile Footer */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-900/40">
          {!isCollapsed ? (
            <div className="flex items-center gap-3 p-2 rounded-xl bg-[#151D30] border border-slate-800/80">
              <div className="w-9 h-9 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-xs font-bold text-[#8B5CF6] flex-shrink-0">
                MB
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-white truncate">
                  Manish BNR
                </span>
                <span className="text-[10px] text-slate-400 truncate">
                  USN: 2102508599
                </span>
                <span className="text-[10px] text-[#22C55E] flex items-center gap-1 font-medium mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                  CIA-II Project
                </span>
              </div>
            </div>
          ) : (
            <div
              className="w-10 h-10 mx-auto rounded-xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-xs font-bold text-[#8B5CF6]"
              title="Manish BNR (2102508599)"
            >
              MB
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

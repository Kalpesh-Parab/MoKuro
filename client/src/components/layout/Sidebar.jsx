import { NavLink } from 'react-router-dom';
import {
  Coffee,
  LayoutGrid,
  Package,
  Receipt,
  BookOpen,
  BarChart3,
  Users,
  ShieldCheck,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import moKuroLogo from '../../assets/MoKuro.png';

const allNavItems = [
  { to: '/', label: 'POS Billing', icon: Coffee, roles: ['owner', 'captain'] },
  {
    to: '/tables',
    label: 'Table Live Tabs',
    icon: LayoutGrid,
    roles: ['owner', 'captain'],
  },
  {
    to: '/inventory',
    label: 'Inventory',
    icon: Package,
    roles: ['owner', 'captain'],
  },
  {
    to: '/invoices',
    label: 'Invoices & Bills',
    icon: Receipt,
    roles: ['owner'],
  },
  { to: '/menu', label: 'Menu & Recipes', icon: BookOpen, roles: ['owner'] },
  {
    to: '/dashboard',
    label: 'Sales & Expenses',
    icon: BarChart3,
    roles: ['owner'],
  },
  { to: '/customers', label: 'Customers CRM', icon: Users, roles: ['owner'] },
  {
    to: '/users',
    label: 'Team & Audit Logs',
    icon: ShieldCheck,
    roles: ['owner'],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const visibleItems = allNavItems.filter((item) =>
    item.roles.includes(user?.role || 'captain')
  );

  return (
    <>
      {/* Mobile/Tablet Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0D0D0D] border-r border-neutral-800/80 flex flex-col justify-between transition-transform duration-200 ease-out shrink-0 lg:static lg:translate-x-0 lg:min-h-screen ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="px-6 py-5 border-b border-neutral-800/80 flex items-start justify-between">
            <div>
              <img
                src={moKuroLogo}
                alt="Mo-Kuro"
                className="h-12 lg:h-14 w-auto object-contain mix-blend-lighten select-none"
              />
              <p className="text-[11px] text-neutral-500 mt-2 tracking-wide uppercase">
                {user?.role === 'owner'
                  ? 'Admin Console • Kothrud'
                  : 'Captain Terminal • Kothrud'}
              </p>
            </div>

            {/* Close button — mobile & tablet only */}
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="lg:hidden p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            {visibleItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white text-black shadow-lg shadow-white/5'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-neutral-800/80">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-neutral-400 hover:text-red-400 hover:bg-red-950/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
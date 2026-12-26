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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import moKuroLogo from '../../assets/MoKuro.png';

const allNavItems = [
  { to: '/', label: 'POS Billing', icon: Coffee, roles: ['owner', 'captain'] },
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
  {
    to: '/tables',
    label: 'Table Live Tabs',
    icon: LayoutGrid,
    roles: ['owner', 'captain'],
  },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const visibleItems = allNavItems.filter((item) =>
    item.roles.includes(user?.role || 'captain'),
  );

  return (
    <aside className='w-64 bg-[#0D0D0D] border-r border-neutral-800/80 flex flex-col justify-between max-h-screen shrink-0'>
      <div>
        <div className='px-6 py-5 border-b border-neutral-800/80'>
          <img
            src={moKuroLogo}
            alt='Mo-Kuro'
            className='h-14 w-auto object-contain mix-blend-lighten select-none'
          />
          <p className='text-[11px] text-neutral-500 mt-2 tracking-wide uppercase'>
            {user?.role === 'owner'
              ? 'Admin Console • Kothrud'
              : 'Captain Terminal • Kothrud'}
          </p>
        </div>

        <nav className='p-4 space-y-1.5'>
          {visibleItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white text-black shadow-lg shadow-white/5'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
                }`
              }
            >
              <Icon className='w-4 h-4' />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className='p-4 border-t border-neutral-800/80'>
        <button
          onClick={logout}
          className='w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-neutral-400 hover:text-red-400 hover:bg-red-950/20 transition-colors cursor-pointer'
        >
          <LogOut className='w-4 h-4' />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

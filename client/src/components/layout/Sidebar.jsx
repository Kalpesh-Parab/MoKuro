import { NavLink } from 'react-router-dom';
import {
  Coffee,
  Package,
  BookOpen,
  BarChart3,
  Users,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import moKuroLogo from '../../assets/MoKuro.png';

const navItems = [
  { to: '/', label: 'POS Billing', icon: Coffee },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/menu', label: 'Menu & Recipes', icon: BookOpen },
  { to: '/dashboard', label: 'Sales & Expenses', icon: BarChart3 },
  { to: '/customers', label: 'Customers CRM', icon: Users },
];

export default function Sidebar() {
  const { logout } = useAuth();

  return (
    <aside className='w-64 bg-[#0D0D0D] border-r border-neutral-800/80 flex flex-col justify-between min-h-screen shrink-0'>
      <div>
        {/* Mo-Kuro Official Logo */}
        <div className='px-6 py-5 border-b border-neutral-800/80'>
          <img
            src={moKuroLogo}
            alt='Mo-Kuro'
            className='h-14 w-auto object-contain mix-blend-lighten select-none'
          />
          <p className='text-[11px] text-neutral-500 mt-2 tracking-wide uppercase'>
            Kothrud • Specialty Coffee
          </p>
        </div>

        <nav className='p-4 space-y-1.5'>
          {navItems.map(({ to, label, icon: Icon }) => (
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

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Coffee } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import moKuroLogo from '../assets/MoKuro.png';

export default function LoginPage() {
  const [loginMode, setLoginMode] = useState('owner'); // 'owner' | 'captain'
  const [email, setEmail] = useState('admin@mokuro.in');
  const [password, setPassword] = useState('mokuro123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const switchMode = (mode) => {
    setLoginMode(mode);
    setError('');
    if (mode === 'owner') {
      setEmail('admin@mokuro.in');
      setPassword('');
    } else {
      setEmail('');
      setPassword('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='min-h-screen bg-[#060606] flex items-center justify-center p-3 sm:p-4'>
      <div className='w-full max-w-md bg-[#0E0E0E] border border-neutral-800 rounded-2xl p-5 sm:p-8 shadow-2xl'>
        <div className='text-center mb-5 sm:mb-6 select-none'>
          <img
            src={moKuroLogo}
            alt='Mo-Kuro'
            className='h-16 sm:h-20 w-auto mx-auto object-contain mix-blend-lighten'
          />
          <p className='text-[11px] sm:text-xs text-neutral-500 mt-2.5 sm:mt-3 uppercase tracking-widest'>
            POS & Inventory Terminal
          </p>
        </div>

        {/* Admin vs Captain Login Switcher */}
        <div className='grid grid-cols-2 gap-2 bg-[#080808] p-1 rounded-xl border border-neutral-800 mb-5'>
          <button
            type='button'
            onClick={() => switchMode('owner')}
            className={`py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              loginMode === 'owner'
                ? 'bg-white text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <ShieldCheck className='w-3.5 h-3.5' /> Admin Login
          </button>

          <button
            type='button'
            onClick={() => switchMode('captain')}
            className={`py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              loginMode === 'captain'
                ? 'bg-amber-500 text-black'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Coffee className='w-3.5 h-3.5' /> Captain Login
          </button>
        </div>

        {error && (
          <div className='mb-4 p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div>
            <label className='block text-xs font-medium text-neutral-400 mb-1.5'>
              {loginMode === 'owner' ? 'Admin Email' : 'Captain Email'}
            </label>
            <input
              type='email'
              required
              placeholder={
                loginMode === 'captain'
                  ? 'captain@mokuro.in'
                  : 'admin@mokuro.in'
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className='w-full bg-[#151515] border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white transition-colors'
            />
          </div>

          <div>
            <label className='block text-xs font-medium text-neutral-400 mb-1.5'>
              Password
            </label>
            <input
              type='password'
              required
              placeholder='••••••••'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='w-full bg-[#151515] border border-neutral-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white transition-colors'
            />
          </div>

          <button
            type='submit'
            disabled={loading}
            className='w-full bg-white text-black font-semibold py-3 rounded-xl hover:bg-neutral-200 transition-colors disabled:opacity-50 cursor-pointer mt-2'
          >
            {loading
              ? 'Signing in...'
              : loginMode === 'owner'
                ? 'Open Admin Console'
                : 'Open Captain Counter'}
          </button>
        </form>
      </div>
    </div>
  );
}

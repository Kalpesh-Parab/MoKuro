import { useEffect, useState } from 'react';
import { Wifi, WifiOff, X, RefreshCw, LogOut, Menu } from 'lucide-react';
import api from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function Navbar({ onOpenMenu }) {
  const { user } = useAuth();
  const [waState, setWaState] = useState({ connected: false, qrDataUrl: null });
  const [modalOpen, setModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const checkStatus = async () => {
    try {
      const { data } = await api.get('/whatsapp/status');
      setWaState(data);
      if (data.connected && modalOpen) {
        setModalOpen(false);
      }
    } catch {
      setWaState({ connected: false, qrDataUrl: null });
    }
  };

  useEffect(() => {
    checkStatus();
    const intervalMs = modalOpen ? 5000 : 15 * 60 * 1000; // 15 minutes in background
    const interval = setInterval(checkStatus, intervalMs);
    return () => clearInterval(interval);
  }, [modalOpen]);

  const handleDisconnect = async () => {
    setResetting(true);
    try {
      await api.post('/whatsapp/logout');
      setTimeout(checkStatus, 2000);
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
      <header className="bg-[#0B0B0B] border-b border-neutral-800/80 px-3 sm:px-6 py-3.5 sm:py-5 flex items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          {/* Hamburger Menu Button — visible only on mobile & tablet */}
          <button
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="lg:hidden p-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-300 hover:text-white cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="text-xs sm:text-sm text-neutral-400 truncate">
            Welcome back,{' '}
            <span className="text-white font-medium">
              {user?.name || 'Samidha Deshmukh'}
            </span>
          </div>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-medium border transition-all cursor-pointer shrink-0 ${
            waState.connected
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/50 hover:bg-emerald-950/70'
              : 'bg-neutral-900 text-amber-400 border-amber-800/50 hover:bg-neutral-800'
          }`}
        >
          {waState.connected ? (
            <Wifi className="w-3.5 h-3.5" />
          ) : (
            <WifiOff className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">
            {waState.connected ? 'WhatsApp Live' : 'Link WhatsApp'}
          </span>
          <span className="sm:hidden">
            {waState.connected ? 'WA Live' : 'Link WA'}
          </span>
        </button>
      </header>

      {/* In-App WhatsApp QR Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#111111] border border-neutral-800 rounded-2xl p-6 text-center">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <h3 className="text-base font-bold text-white">
                Mo-Kuro WhatsApp Link
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {waState.connected ? (
              <div className="py-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-700/50 flex items-center justify-center mx-auto text-emerald-400">
                  <Wifi className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">
                    WhatsApp is Connected
                  </p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Bills & customer offers are sending automatically.
                  </p>
                </div>
                <button
                  onClick={handleDisconnect}
                  disabled={resetting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-950/50 hover:bg-red-900/50 border border-red-800/60 text-red-300 text-xs font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {resetting ? 'Disconnecting...' : 'Unlink / Switch Number'}
                </button>
              </div>
            ) : (
              <div className="py-5 space-y-4">
                <p className="text-xs text-neutral-400">
                  Open WhatsApp on Mo-Kuro's phone →{' '}
                  <span className="text-white font-medium">Linked Devices</span>{' '}
                  → Scan this QR
                </p>

                <div className="bg-white p-3 rounded-2xl inline-block mx-auto">
                  {waState.qrDataUrl ? (
                    <img
                      src={waState.qrDataUrl}
                      alt="WhatsApp QR"
                      className="w-52 h-52 object-contain"
                    />
                  ) : (
                    <div className="w-52 h-52 flex flex-col items-center justify-center text-neutral-600 text-xs gap-2">
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Generating QR...</span>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-neutral-500">
                  Auto-refreshes every 5 seconds while open
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
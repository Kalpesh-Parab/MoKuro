import { useEffect, useState } from 'react';
import { UserPlus, ShieldCheck, Coffee, History, X } from 'lucide-react';
import api from '../api/axiosInstance';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [uRes, lRes] = await Promise.all([
      api.get('/users'),
      api.get('/users/audit-logs'),
    ]);
    setUsers(uRes.data);
    setLogs(lRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateCaptain = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/users', { name, email, password, role: 'captain' });
      setName('');
      setEmail('');
      setPassword('');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create captain');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccess = async (userId) => {
    await api.patch(`/users/${userId}/toggle`);
    await loadData();
  };

  const isOnlineNow = (lastActive) => {
    if (!lastActive) return false;
    return Date.now() - new Date(lastActive).getTime() < 5 * 60 * 1000;
  };

  return (
    <div className='space-y-6 sm:space-y-8'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Team & Captain Access
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Captains only have access to POS Billing & Inventory • Track live
            status and audit logs
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className='inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 cursor-pointer w-full sm:w-auto'
        >
          <UserPlus className='w-4 h-4' /> Add Captain Login
        </button>
      </div>

      {/* Users & Captains Table */}
      <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='w-full text-left border-collapse whitespace-nowrap'>
            <thead>
              <tr className='border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400 bg-[#121212]'>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Staff Member</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Role & Scope</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Activity Status</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Last Active</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5 text-right'>
                  Access Control
                </th>
              </tr>
            </thead>
            <tbody className='divide-y divide-neutral-800/60 text-sm'>
              {users.map((u) => {
                const online = isOnlineNow(u.lastActive);
                return (
                  <tr key={u._id} className='hover:bg-[#141414]'>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5'>
                      <p className='font-semibold text-white'>{u.name}</p>
                      <p className='text-xs text-neutral-500'>{u.email}</p>
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5'>
                      {u.role === 'owner' ? (
                        <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30'>
                          <ShieldCheck className='w-3.5 h-3.5' /> Admin (Full
                          Access)
                        </span>
                      ) : (
                        <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-800 text-neutral-200'>
                          <Coffee className='w-3.5 h-3.5 text-amber-400' />{' '}
                          Captain
                        </span>
                      )}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs'>
                      {online ? (
                        <span className='inline-flex items-center gap-1.5 text-emerald-400 font-semibold'>
                          <span className='w-2 h-2 rounded-full bg-emerald-400 animate-pulse' />
                          Active Now
                        </span>
                      ) : (
                        <span className='text-neutral-500'>Offline</span>
                      )}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-400'>
                      {u.lastActive
                        ? new Date(u.lastActive).toLocaleString('en-IN')
                        : 'Never logged in'}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-right'>
                      {u.role !== 'owner' ? (
                        <button
                          onClick={() => handleToggleAccess(u._id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            u.isActive
                              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-400 hover:bg-red-950/40 hover:text-red-300 hover:border-red-800/60'
                              : 'bg-red-950/40 border-red-800/60 text-red-400 hover:bg-emerald-950/40 hover:text-emerald-300'
                          }`}
                        >
                          {u.isActive
                            ? 'Enabled (Revoke)'
                            : 'Disabled (Enable)'}
                        </button>
                      ) : (
                        <span className='text-xs text-neutral-600'>
                          Owner Account
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security & Activity Audit Log */}
      <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl p-4 sm:p-6 space-y-4'>
        <div className='flex items-center gap-2'>
          <History className='w-5 h-5 text-amber-400' />
          <h2 className='text-base font-bold text-white'>
            Invoice & Inventory Audit Trail
          </h2>
        </div>

        <div className='space-y-2.5 max-h-96 overflow-y-auto pr-1'>
          {logs.length === 0 ? (
            <p className='text-xs text-neutral-500'>
              No invoice edits, deletions, or inventory changes logged yet.
            </p>
          ) : (
            logs.map((log) => (
              <div
                key={log._id}
                className='flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 sm:p-3.5 rounded-xl bg-[#151515] border border-neutral-800/70 text-xs'
              >
                <div className='min-w-0 break-words'>
                  <span className='font-bold text-white'>{log.userName}</span>{' '}
                  <span className='text-neutral-500'>({log.userRole})</span> •{' '}
                  <span className='font-semibold text-amber-400'>
                    {log.action}
                  </span>{' '}
                  on <span className='font-mono text-white'>{log.target}</span>
                  <p className='text-neutral-400 mt-0.5'>{log.details}</p>
                </div>
                <span className='text-[11px] text-neutral-500 shrink-0'>
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Captain Modal */}
      {modalOpen && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4'>
          <form
            onSubmit={handleCreateCaptain}
            className='w-full max-w-md bg-[#111111] border border-neutral-800 rounded-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto'
          >
            <div className='flex items-center justify-between pb-3 border-b border-neutral-800'>
              <h3 className='text-base font-bold text-white'>
                Create Captain Account
              </h3>
              <button
                type='button'
                onClick={() => setModalOpen(false)}
                className='p-1 text-neutral-400 hover:text-white cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Captain Name
              </label>
              <input
                type='text'
                required
                placeholder='e.g., Rohan Patil'
                value={name}
                onChange={(e) => setName(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white'
              />
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Login Email
              </label>
              <input
                type='email'
                required
                placeholder='rohan@mokuro.in'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white'
              />
            </div>

            <div>
              <label className='block text-xs text-neutral-400 mb-1'>
                Password
              </label>
              <input
                type='password'
                required
                minLength={6}
                placeholder='Min 6 characters'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className='w-full bg-[#171717] border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white'
              />
            </div>

            <button
              type='submit'
              disabled={saving}
              className='w-full py-3 rounded-xl bg-white text-black font-bold text-xs hover:bg-neutral-200 cursor-pointer'
            >
              {saving ? 'Creating...' : 'Create Captain Login'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

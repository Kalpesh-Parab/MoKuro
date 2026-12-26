import { useEffect, useState } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import api from '../api/axiosInstance';
import { formatINR } from '../utils/formatCurrency';
import BroadcastModal from '../components/customers/BroadcastModal';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [selectedPhones, setSelectedPhones] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  const loadCustomers = async () => {
    const { data } = await api.get('/customers');
    setCustomers(data);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search),
  );

  const toggleSelectAll = () => {
    if (selectedPhones.length === filtered.length) {
      setSelectedPhones([]);
    } else {
      setSelectedPhones(filtered.map((c) => c.phone));
    }
  };

  const toggleOne = (phone) => {
    setSelectedPhones((prev) =>
      prev.includes(phone) ? prev.filter((p) => p !== phone) : [...prev, phone],
    );
  };

  const handleBroadcast = async (message) => {
    const { data } = await api.post('/customers/broadcast', {
      phones: selectedPhones,
      message,
    });
    setStatusBanner(data.message);
    setSelectedPhones([]);
  };

  return (
    <div className='space-y-5 sm:space-y-6'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4'>
        <div>
          <h1 className='text-xl sm:text-2xl font-bold text-white'>
            Customers CRM
          </h1>
          <p className='text-xs text-neutral-400 mt-1'>
            Auto-captured from POS WhatsApp bills • {customers.length} regulars
            saved
          </p>
        </div>

        <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3'>
          <div className='relative flex-1 sm:w-56'>
            <Search className='w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2' />
            <input
              type='text'
              placeholder='Search name or phone...'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className='w-full bg-[#111111] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none'
            />
          </div>

          <button
            disabled={selectedPhones.length === 0}
            onClick={() => setModalOpen(true)}
            className='inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold text-xs cursor-pointer shrink-0'
          >
            <MessageSquare className='w-4 h-4' />
            Send Offer ({selectedPhones.length})
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className='p-3 rounded-xl bg-emerald-950/50 border border-emerald-800 text-emerald-300 text-xs'>
          {statusBanner}
        </div>
      )}

      <div className='bg-[#0F0F0F] border border-neutral-800/90 rounded-2xl overflow-hidden'>
        <div className='overflow-x-auto'>
          <table className='w-full text-left border-collapse whitespace-nowrap'>
            <thead>
              <tr className='border-b border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-400 bg-[#121212]'>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5 w-10'>
                  <input
                    type='checkbox'
                    checked={
                      filtered.length > 0 &&
                      selectedPhones.length === filtered.length
                    }
                    onChange={toggleSelectAll}
                    className='accent-emerald-500'
                  />
                </th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Guest Name</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>WhatsApp</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Visits</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Total Spent</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Favorite Order</th>
                <th className='py-3 px-3 sm:py-3.5 sm:px-5'>Last Visit</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-neutral-800/60 text-sm'>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className='py-8 px-4 text-center text-xs text-neutral-500 whitespace-normal'
                  >
                    No customer records yet. Enter a guest's WhatsApp number
                    during billing to save them automatically.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust._id} className='hover:bg-[#141414]'>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5'>
                      <input
                        type='checkbox'
                        checked={selectedPhones.includes(cust.phone)}
                        onChange={() => toggleOne(cust.phone)}
                        className='accent-emerald-500'
                      />
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-medium text-white'>
                      {cust.name}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-mono text-xs text-neutral-300'>
                      +91 {cust.phone}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-300'>
                      {cust.totalOrders}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 font-semibold text-amber-400'>
                      {formatINR(cust.totalSpent)}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-400'>
                      {cust.favoriteItem || '—'}
                    </td>
                    <td className='py-3 px-3 sm:py-3.5 sm:px-5 text-xs text-neutral-500'>
                      {new Date(cust.lastOrderDate).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BroadcastModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        selectedCustomers={selectedPhones}
        onSendBroadcast={handleBroadcast}
      />
    </div>
  );
}

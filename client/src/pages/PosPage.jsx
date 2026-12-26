import { useEffect, useState } from 'react';
import { Search, ShoppingBag, X } from 'lucide-react';
import api from '../api/axiosInstance';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/formatCurrency';
import MenuGrid from '../components/pos/MenuGrid';
import AddonModal from '../components/pos/AddonModal';
import OrderCart from '../components/pos/OrderCart';
import ReceiptPreview from '../components/pos/ReceiptPreview';

const CATEGORIES = [
  'All',
  'Matcha',
  'Tsumetai Kohi (Iced Coffee)',
  'Hotto Kohi (Hot Coffee)',
  'Bakery & Food',
];

export default function PosPage() {
  const [menuItems, setMenuItems] = useState([]);
  const [addons, setAddons] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [modalItem, setModalItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const { cart, addToCart, clearCart, subtotal } = useCart();
  const totalQty = cart.reduce((sum, c) => sum + c.quantity, 0);

  const fetchPosData = async () => {
    try {
      const [menuRes, addonRes] = await Promise.all([
        api.get('/menu'),
        api.get('/menu/addons'),
      ]);
      setMenuItems(menuRes.data);
      setAddons(addonRes.data);
    } catch (err) {
      console.error('POS load error:', err);
    }
  };

  useEffect(() => {
    fetchPosData();
  }, []);

  const handleSelectItem = (item) => {
    if (item.allowFlavourAddons && addons.length > 0) {
      setModalItem(item);
    } else {
      addToCart(item, []);
    }
  };

  const handleCheckout = async ({
    channel,
    customerName,
    customerPhone,
    discount,
    paymentMethod,
    sendWhatsapp,
    resetForm,
  }) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const payload = {
        channel,
        customerName,
        customerPhone,
        discount,
        paymentMethod,
        sendWhatsapp,
        items: cart.map((c) => ({
          menuItemId: c.menuItemId,
          quantity: c.quantity,
          addonIds: c.addons.map((a) => a._id),
        })),
      };

      const { data } = await api.post('/orders', payload);
      setReceiptData(data);
      clearCart();
      resetForm();
      setMobileCartOpen(false);
      await fetchPosData(); // Refresh stock availability immediately
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to complete order');
    } finally {
      setSubmitting(false);
    }
  };

  const searchedItems = menuItems.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className='grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 pb-20 xl:pb-0'>
      {/* Left 8 Cols: Category Tabs + Search + Menu Grid */}
      <div className='xl:col-span-8 space-y-4 min-w-0'>
        {errorMsg && (
          <div className='p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs'>
            {errorMsg}
          </div>
        )}

        <div className='flex flex-col sm:flex-row gap-3 justify-between'>
          <div className='flex gap-1.5 overflow-x-auto pb-1'>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-white text-black'
                    : 'bg-[#111111] text-neutral-400 border border-neutral-800 hover:text-white'
                }`}
              >
                {cat.split(' (')[0]}
              </button>
            ))}
          </div>

          <div className='relative w-full sm:w-60 shrink-0'>
            <Search className='w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2' />
            <input
              type='text'
              placeholder='Search coffee, matcha...'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className='w-full bg-[#111111] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-600'
            />
          </div>
        </div>

        <MenuGrid
          items={searchedItems}
          activeCategory={activeCategory}
          onSelectItem={handleSelectItem}
        />
      </div>

      {/* Right 4 Cols: Active Order Bill (Desktop) */}
      <div className='hidden xl:block xl:col-span-4'>
        <OrderCart onCheckout={handleCheckout} submitting={submitting} />
      </div>

      {/* Sticky Bottom Cart Bar (Mobile & Tablet) */}
      {totalQty > 0 && (
        <div className='fixed bottom-4 inset-x-4 z-30 xl:hidden'>
          <button
            onClick={() => setMobileCartOpen(true)}
            className='w-full bg-white text-black font-bold px-5 py-3.5 rounded-2xl shadow-2xl flex items-center justify-between cursor-pointer'
          >
            <span className='flex items-center gap-2 text-sm'>
              <ShoppingBag className='w-4 h-4' />
              View Order ({totalQty} {totalQty === 1 ? 'item' : 'items'})
            </span>
            <span className='text-sm'>{formatINR(subtotal)}</span>
          </button>
        </div>
      )}

      {/* Mobile & Tablet Order Cart Sheet */}
      {mobileCartOpen && (
        <div className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 xl:hidden'>
          <div className='w-full max-w-md bg-[#0F0F0F] border-t sm:border border-neutral-800 rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto'>
            <div className='flex items-center justify-between px-4 py-3 border-b border-neutral-800 sticky top-0 bg-[#0F0F0F] z-10'>
              <h3 className='text-sm font-bold text-white'>Current Order</h3>
              <button
                onClick={() => setMobileCartOpen(false)}
                className='p-1.5 rounded-lg text-neutral-400 hover:text-white cursor-pointer'
              >
                <X className='w-5 h-5' />
              </button>
            </div>
            <div className='p-2'>
              <OrderCart onCheckout={handleCheckout} submitting={submitting} />
            </div>
          </div>
        </div>
      )}

      <AddonModal
        item={modalItem}
        addons={addons}
        onClose={() => setModalItem(null)}
        onConfirm={(item, selectedAddons) => {
          addToCart(item, selectedAddons);
          setModalItem(null);
        }}
      />
      <ReceiptPreview
        receiptData={receiptData}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}

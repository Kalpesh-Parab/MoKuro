import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../api/axiosInstance';
import { useCart } from '../context/CartContext';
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

  const { cart, addToCart, clearCart } = useCart();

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
      await fetchPosData(); // Refresh stock availability immediately
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to complete order');
    } finally {
      setSubmitting(false);
    }
  };

  const searchedItems = menuItems.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 8 Cols: Category Tabs + Search + Menu Grid */}
      <div className="xl:col-span-8 space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-950/50 border border-red-800 text-red-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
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

          <div className="relative sm:w-60">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search coffee, matcha..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#111111] border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-600"
            />
          </div>
        </div>

        <MenuGrid
          items={searchedItems}
          activeCategory={activeCategory}
          onSelectItem={handleSelectItem}
        />
      </div>

      {/* Right 4 Cols: Active Order Bill */}
      <div className="xl:col-span-4">
        <OrderCart onCheckout={handleCheckout} submitting={submitting} />
      </div>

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
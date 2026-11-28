import { CheckCircle2, FileText, Printer, X } from 'lucide-react';
import { formatINR } from '../../utils/formatCurrency';
import api from '../../api/axiosInstance';
import moKuroLogo from '../../assets/MoKuro.png';

export default function ReceiptPreview({ receiptData, onClose }) {
  if (!receiptData) return null;
  const { order } = receiptData;

  const handleOpenPdf = async () => {
    const res = await api.get(`/orders/${order._id}/receipt`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#111111] border border-neutral-800 rounded-2xl p-6 text-neutral-100">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5" />
            <span>Order Billed & Stock Updated</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thermal Receipt Box with Mo-Kuro Logo */}
        <div className="my-4 bg-[#0A0A0A] border border-dashed border-neutral-700 rounded-xl p-4 font-mono text-xs space-y-2">
          <div className="text-center border-b border-dashed border-neutral-800 pb-3">
            <img
              src={moKuroLogo}
              alt="Mo-Kuro"
              className="h-12 w-auto mx-auto object-contain mix-blend-lighten mb-1"
            />
            <p className="text-[11px] text-neutral-400">Rambaug Colony, Kothrud, Pune</p>
          </div>

          <div className="flex justify-between p-2 text-neutral-400">
            <span>Bill: {order.orderNumber}</span>
            <span>{order.channel}</span>
          </div>
          <div className="text-neutral-400">Guest: {order.customerName}</div>

          <div className="border-t border-b border-dashed border-neutral-800 py-2 space-y-1.5">
            {order.items.map((it, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-white">
                  <span>
                    {it.name} x{it.quantity}
                  </span>
                  <span>{formatINR(it.itemTotal)}</span>
                </div>
                {it.addons?.length > 0 && (
                  <p className="text-[10px] text-neutral-400">
                    + {it.addons.map((a) => a.name).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-between font-bold text-sm text-white pt-1">
            <span>TOTAL ({order.paymentMethod})</span>
            <span>{formatINR(order.grandTotal)}</span>
          </div>
        </div>

        {/* WhatsApp Delivery Confirmation Pill */}
        {order.customerPhone && (
          <div
            className={`mb-3 px-3 py-2 rounded-xl text-xs font-medium text-center border ${
              order.whatsappSent
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-neutral-900 border-neutral-800 text-neutral-400'
            }`}
          >
            {order.whatsappSent
              ? `✓ PDF Invoice sent via WhatsApp to +91 ${order.customerPhone}`
              : 'WhatsApp offline — PDF not auto-sent'}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print
          </button>

          <button
            onClick={handleOpenPdf}
            className="flex-1 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-black text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> View PDF
          </button>
        </div>
      </div>
    </div>
  );
}
import { useState } from 'react';
import { Send, X } from 'lucide-react';

export default function BroadcastModal({
  isOpen,
  onClose,
  selectedCustomers,
  onSendBroadcast,
}) {
  const [message, setMessage] = useState(
    'Hey Coffee Lover! ☕ Drop by Mo-Kuro in Kothrud today and enjoy 15% OFF on all Matcha & Iced Coffees! 🖤'
  );
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await onSendBroadcast(message);
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111111] border border-neutral-800 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
          <div>
            <h3 className="text-lg font-bold text-white">Send WhatsApp Offer</h3>
            <p className="text-xs text-neutral-400">
              Sending to {selectedCustomers.length} selected guest
              {selectedCustomers.length === 1 ? '' : 's'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <label className="block text-xs text-neutral-400 mb-1.5">
              Promotional Message
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-[#171717] border border-neutral-800 rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-neutral-600"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending via WhatsApp...' : 'Send Broadcast'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
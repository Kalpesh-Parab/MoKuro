import { createContext, useContext, useState } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [channel, setChannel] = useState('Counter'); // Counter | Takeaway | Zomato | Swiggy

  const addToCart = (menuItem, selectedAddons = []) => {
    const addonKey = selectedAddons
      .map((a) => a._id)
      .sort()
      .join('-');
    const cartKey = `${menuItem._id}_${addonKey}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      const addonsPrice = selectedAddons.reduce((sum, a) => sum + a.price, 0);
      return [
        ...prev,
        {
          cartKey,
          menuItemId: menuItem._id,
          name: menuItem.name,
          basePrice: menuItem.price,
          addons: selectedAddons,
          unitPrice: menuItem.price + addonsPrice,
          quantity: 1,
        },
      ];
    });
  };

  const updateQuantity = (cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeFromCart = (cartKey) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const clearCart = () => setCart([]);

  const subtotal = cart.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        channel,
        setChannel,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

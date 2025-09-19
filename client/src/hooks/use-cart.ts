import { useState, useCallback } from "react";
import type { CartItem } from "@shared/schema";

// Global cart state to share between all components
let globalCartState: CartItem[] = [];
let globalSetCartState: (items: CartItem[]) => void = () => {};
const cartListeners: (() => void)[] = [];

function notifyCartListeners() {
  cartListeners.forEach(listener => listener());
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>(globalCartState);

  // Register this hook as a listener
  useState(() => {
    const listener = () => setItems([...globalCartState]);
    cartListeners.push(listener);
    
    // Set the global setter
    globalSetCartState = (newItems: CartItem[]) => {
      globalCartState = newItems;
      notifyCartListeners();
    };

    return () => {
      const index = cartListeners.indexOf(listener);
      if (index > -1) {
        cartListeners.splice(index, 1);
      }
    };
  });

  const addItem = useCallback((item: CartItem) => {
    const existingItem = globalCartState.find(i => i.menuItemId === item.menuItemId);
    let newItems: CartItem[];
    
    if (existingItem) {
      newItems = globalCartState.map(i => 
        i.menuItemId === item.menuItemId 
          ? { ...i, quantity: i.quantity + item.quantity }
          : i
      );
    } else {
      newItems = [...globalCartState, item];
    }
    
    globalSetCartState(newItems);
  }, []);

  const updateQuantity = useCallback((menuItemId: string, newQuantity: number) => {
    let newItems: CartItem[];
    
    if (newQuantity <= 0) {
      newItems = globalCartState.filter(item => item.menuItemId !== menuItemId);
    } else {
      newItems = globalCartState.map(item => 
        item.menuItemId === menuItemId 
          ? { ...item, quantity: newQuantity }
          : item
      );
    }
    
    globalSetCartState(newItems);
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    const newItems = globalCartState.filter(item => item.menuItemId !== menuItemId);
    globalSetCartState(newItems);
  }, []);

  const clearCart = useCallback(() => {
    globalSetCartState([]);
  }, []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    totalItems,
    totalPrice,
  };
}

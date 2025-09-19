import { useState, useCallback } from "react";
import type { CartItem } from "@shared/schema";

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = useCallback((item: CartItem) => {
    setItems(prevItems => {
      const existingItem = prevItems.find(i => i.menuItemId === item.menuItemId);
      if (existingItem) {
        return prevItems.map(i => 
          i.menuItemId === item.menuItemId 
            ? { ...i, quantity: i.quantity + item.quantity }
            : i
        );
      }
      return [...prevItems, item];
    });
  }, []);

  const updateQuantity = useCallback((menuItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setItems(prevItems => prevItems.filter(item => item.menuItemId !== menuItemId));
    } else {
      setItems(prevItems => 
        prevItems.map(item => 
          item.menuItemId === menuItemId 
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    }
  }, []);

  const removeItem = useCallback((menuItemId: string) => {
    setItems(prevItems => prevItems.filter(item => item.menuItemId !== menuItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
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

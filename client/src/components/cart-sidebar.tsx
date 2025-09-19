import { useState } from "react";
import { X, Plus, Minus, Trash2, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/hooks/use-cart";
import { formatCurrency } from "@/lib/currency";

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export default function CartSidebar({ isOpen, onClose, onCheckout }: CartSidebarProps) {
  const { items, updateQuantity, removeItem, clearCart, totalPrice, totalItems } = useCart();

  const handleCheckout = () => {
    if (items.length === 0) return;
    onCheckout();
  };

  return (
    <>
      {/* Sidebar */}
      <div 
        className={`fixed right-0 top-0 h-full w-96 max-w-[90vw] bg-card shadow-xl transform transition-transform duration-300 z-50 border-l border-border ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        data-testid="cart-sidebar"
      >
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold" data-testid="cart-title">Your Order</h3>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={onClose}
              data-testid="button-close-cart"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
        
        {/* Items */}
        <div className="flex-1 overflow-y-auto p-6" style={{ height: 'calc(100vh - 200px)' }}>
          {items.length === 0 ? (
            <div className="text-center py-12" data-testid="empty-cart">
              <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground text-lg mb-2">Your cart is empty</p>
              <p className="text-sm text-muted-foreground">Add some delicious items to get started!</p>
            </div>
          ) : (
            <div className="space-y-4" data-testid="cart-items">
              {items.map((item) => (
                <Card key={item.menuItemId} className="overflow-hidden" data-testid={`cart-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      {item.imageUrl && (
                        <img 
                          src={item.imageUrl} 
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded-lg"
                          data-testid={`cart-item-image-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                        />
                      )}
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm truncate" data-testid={`cart-item-name-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                          {item.name}
                        </h4>
                        <p className="text-xs text-muted-foreground mb-3" data-testid={`cart-item-price-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                          {formatCurrency(item.price)} each
                        </p>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                              className="h-8 w-8 p-0"
                              data-testid={`button-decrease-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="text-sm font-medium w-8 text-center" data-testid={`cart-quantity-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                              {item.quantity}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                              className="h-8 w-8 p-0"
                              data-testid={`button-increase-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <span className="font-semibold text-sm" data-testid={`cart-item-total-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                              {formatCurrency(item.price * item.quantity)}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItem(item.menuItemId)}
                              className="h-8 w-8 p-0 text-destructive hover:text-destructive/80"
                              data-testid={`button-remove-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {items.length > 0 && (
                <div className="pt-4 border-t border-border">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={clearCart}
                    className="w-full text-destructive hover:text-destructive/80"
                    data-testid="button-clear-cart"
                  >
                    Clear Cart
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 border-t border-border bg-muted/30" data-testid="cart-footer">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground" data-testid="cart-item-count">
                  {totalItems} item{totalItems !== 1 ? 's' : ''}
                </span>
                <span className="text-lg font-bold" data-testid="cart-total">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
              
              <Button 
                onClick={handleCheckout}
                className="w-full btn-accent font-semibold"
                data-testid="button-proceed-checkout"
              >
                Proceed to Checkout
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Minus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import type { MenuItemWithCategory } from "@shared/schema";

interface POSCartItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export default function POSSystem() {
  const [posCart, setPosCart] = useState<POSCartItem[]>([]);
  const [orderType, setOrderType] = useState<"dine-in" | "takeout" | "delivery">("dine-in");
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "gcash" | "maya" | "bank-transfer">("cash");
  
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: menuItems = [], isLoading } = useQuery<MenuItemWithCategory[]>({
    queryKey: ["/api/menu-items"],
    select: (data) => data.filter(item => item.isAvailable && item.isActive),
  });

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const response = await apiRequest("POST", "/api/pos/orders", orderData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order completed",
        description: "Order has been successfully processed",
      });
      setPosCart([]);
      setCustomerName("");
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Order failed",
        description: error.message || "Failed to create order",
      });
    },
  });

  const addToPosCart = (item: MenuItemWithCategory) => {
    const existingItem = posCart.find(cartItem => cartItem.menuItemId === item.id);
    if (existingItem) {
      setPosCart(posCart.map(cartItem => 
        cartItem.menuItemId === item.id 
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setPosCart([...posCart, {
        menuItemId: item.id,
        name: item.name,
        price: parseFloat(item.price),
        quantity: 1,
      }]);
    }
  };

  const updateQuantity = (menuItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      setPosCart(posCart.filter(item => item.menuItemId !== menuItemId));
    } else {
      setPosCart(posCart.map(item => 
        item.menuItemId === menuItemId 
          ? { ...item, quantity: newQuantity }
          : item
      ));
    }
  };

  const removeFromCart = (menuItemId: string) => {
    setPosCart(posCart.filter(item => item.menuItemId !== menuItemId));
  };

  const calculateTotal = () => {
    return posCart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const completeOrder = () => {
    if (posCart.length === 0) {
      toast({
        variant: "destructive",
        title: "Cart is empty",
        description: "Please add items to cart before completing order",
      });
      return;
    }

    const orderData = {
      items: posCart,
      orderType,
      customerName: customerName || null,
      paymentMethod,
      createdBy: user?.id,
    };

    createOrderMutation.mutate(orderData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" data-testid="pos-system">
      {/* Order Creation */}
      <Card className="h-fit" data-testid="pos-menu-card">
        <CardHeader>
          <CardTitle data-testid="pos-menu-title">Menu Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
            {menuItems.map((item) => (
              <Button
                key={item.id}
                variant="outline"
                onClick={() => addToPosCart(item)}
                className="p-3 h-auto text-left flex flex-col items-start space-y-1 hover:bg-accent hover:text-accent-foreground"
                data-testid={`pos-menu-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <span className="font-medium text-sm truncate w-full">{item.name}</span>
                <span className="text-accent font-semibold">{formatCurrency(parseFloat(item.price))}</span>
                {item.category && (
                  <Badge variant="secondary" className="text-xs">
                    {item.category.name}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Current Order */}
      <Card className="h-fit" data-testid="pos-cart-card">
        <CardHeader>
          <CardTitle data-testid="pos-cart-title">Current Order</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Cart Items */}
          <div className="space-y-3 max-h-64 overflow-y-auto" data-testid="pos-cart-items">
            {posCart.length === 0 ? (
              <div className="text-center text-muted-foreground py-8" data-testid="pos-cart-empty">
                No items added
              </div>
            ) : (
              posCart.map((item) => (
                <div 
                  key={item.menuItemId} 
                  className="flex items-center justify-between p-3 bg-muted rounded-lg"
                  data-testid={`pos-cart-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex-1">
                    <span className="font-medium text-sm">{item.name}</span>
                    <div className="text-xs text-muted-foreground">
                      {formatCurrency(item.price)} each
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                      className="h-8 w-8 p-0"
                      data-testid={`pos-decrease-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm font-medium w-8 text-center" data-testid={`pos-quantity-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                      {item.quantity}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                      className="h-8 w-8 p-0"
                      data-testid={`pos-increase-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => removeFromCart(item.menuItemId)}
                      className="h-8 w-8 p-0 ml-2"
                      data-testid={`pos-remove-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Order Details */}
          <div className="space-y-4 border-t border-border pt-4">
            <div>
              <Label htmlFor="customer-name" data-testid="pos-customer-name-label">Customer Name (Optional)</Label>
              <Input
                id="customer-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter customer name"
                data-testid="input-pos-customer-name"
              />
            </div>

            <div>
              <Label data-testid="pos-order-type-label">Order Type</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {[
                  { value: "dine-in", label: "Dine In" },
                  { value: "takeout", label: "Takeout" },
                  { value: "delivery", label: "Delivery" },
                ].map(({ value, label }) => (
                  <Button
                    key={value}
                    variant={orderType === value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setOrderType(value as any)}
                    className="text-sm"
                    data-testid={`pos-order-type-${value}`}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label data-testid="pos-payment-method-label">Payment Method</Label>
              <Select value={paymentMethod} onValueChange={(value: any) => setPaymentMethod(value)}>
                <SelectTrigger data-testid="select-pos-payment-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="gcash">GCash</SelectItem>
                  <SelectItem value="maya">Maya</SelectItem>
                  <SelectItem value="bank-transfer">Bank Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between items-center text-lg font-bold pt-4 border-t border-border">
              <span data-testid="pos-total-label">Total:</span>
              <span data-testid="pos-total-amount">{formatCurrency(calculateTotal())}</span>
            </div>

            <Button 
              onClick={completeOrder}
              disabled={createOrderMutation.isPending || posCart.length === 0}
              className="w-full btn-accent"
              data-testid="button-pos-complete-order"
            >
              {createOrderMutation.isPending ? (
                <div className="flex items-center space-x-2">
                  <div className="loading-spinner w-4 h-4" />
                  <span>Processing...</span>
                </div>
              ) : (
                "Complete Order"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

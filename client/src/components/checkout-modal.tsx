import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { X, CreditCard, Smartphone, Building, Banknote, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { checkoutSchema, type Checkout } from "@shared/schema";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderType: "dine-in" | "takeout" | "delivery";
}

const paymentMethods = [
  { 
    value: "cash", 
    label: "Cash", 
    icon: Banknote,
    description: "Pay with cash on delivery/pickup"
  },
  { 
    value: "gcash", 
    label: "GCash", 
    icon: Smartphone,
    description: "09171234567",
    showQR: true
  },
  { 
    value: "maya", 
    label: "Maya", 
    icon: CreditCard,
    description: "Digital wallet payment",
    showQR: true
  },
  { 
    value: "bank-transfer", 
    label: "Bank Transfer", 
    icon: Building,
    description: "Direct bank transfer"
  },
];

export default function CheckoutModal({ isOpen, onClose, orderType }: CheckoutModalProps) {
  const [selectedPayment, setSelectedPayment] = useState<string>("");
  const { items, totalPrice, clearCart } = useCart();
  const { toast } = useToast();

  const form = useForm<Checkout>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerAddress: "",
      orderType,
      paymentMethod: "cash",
      items: [],
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: async (data: Checkout) => {
      const response = await apiRequest("POST", "/api/orders", data);
      return response.json();
    },
    onSuccess: (order) => {
      // Generate order summary for Messenger
      const orderSummary = items.map(item => 
        `${item.name} x${item.quantity} - ${formatCurrency(item.price * item.quantity)}`
      ).join('\n');
      
      const orderTypeLabel = orderType.charAt(0).toUpperCase() + orderType.slice(1).replace('-', ' ');
      const paymentLabel = form.getValues('paymentMethod').charAt(0).toUpperCase() + form.getValues('paymentMethod').slice(1).replace('-', ' ');
      
      const message = `🍕 NEW ORDER - MerinBrew\n\n📋 Order Details:\n${orderSummary}\n\n💰 Total: ${formatCurrency(totalPrice)}\n📦 Type: ${orderTypeLabel}\n\n📞 Customer: ${form.getValues('customerName')}\n📱 Phone: ${form.getValues('customerPhone')}${orderType === 'delivery' ? `\n🏠 Address: ${form.getValues('customerAddress')}` : ''}\n\n💳 Payment: ${paymentLabel}\n🆔 Order: ${order.orderNumber}`;
      
      // Redirect to Messenger with prefilled message
      const messengerUrl = `https://m.me/merinbrew?text=${encodeURIComponent(message)}`;
      window.open(messengerUrl, '_blank');
      
      toast({
        title: "Order submitted!",
        description: `Order ${order.orderNumber} has been sent to Messenger for confirmation.`,
      });
      
      clearCart();
      onClose();
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Order failed",
        description: error.message || "Failed to submit order",
      });
    },
  });

  const onSubmit = (data: Checkout) => {
    const orderData = {
      ...data,
      orderType,
      items: items.map(item => ({
        menuItemId: item.menuItemId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl,
      })),
    };
    
    createOrderMutation.mutate(orderData);
  };

  const selectedPaymentMethod = paymentMethods.find(pm => pm.value === selectedPayment);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="checkout-modal">
        <DialogHeader>
          <DialogTitle data-testid="checkout-title">Checkout</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Order Summary */}
          <Card data-testid="order-summary-card">
            <CardContent className="p-4">
              <h4 className="text-lg font-semibold mb-4" data-testid="order-summary-title">Order Summary</h4>
              <div className="space-y-2 mb-4" data-testid="checkout-items">
                {items.map((item) => (
                  <div 
                    key={item.menuItemId} 
                    className="flex justify-between items-center"
                    data-testid={`checkout-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-center space-x-3">
                      {item.imageUrl && (
                        <img 
                          src={item.imageUrl} 
                          alt={item.name}
                          className="w-12 h-12 object-cover rounded"
                        />
                      )}
                      <div>
                        <span className="font-medium">{item.name}</span>
                        <span className="text-muted-foreground ml-2">x{item.quantity}</span>
                      </div>
                    </div>
                    <span className="font-semibold">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center text-xl font-bold pt-4 border-t border-border">
                <span data-testid="checkout-total-label">Total:</span>
                <span data-testid="checkout-total-amount">{formatCurrency(totalPrice)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" data-testid="checkout-form">
              <Card data-testid="customer-info-card">
                <CardContent className="p-4">
                  <h4 className="text-lg font-semibold mb-4" data-testid="customer-info-title">Customer Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="customerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="customer-name-label">Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter your full name" data-testid="input-customer-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="customerPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="customer-phone-label">Phone Number</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter your phone number" data-testid="input-customer-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {orderType === "delivery" && (
                    <div className="mt-4">
                      <FormField
                        control={form.control}
                        name="customerAddress"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel data-testid="customer-address-label">Delivery Address</FormLabel>
                            <FormControl>
                              <Textarea 
                                {...field} 
                                placeholder="Enter your complete delivery address" 
                                rows={3}
                                data-testid="input-customer-address"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Payment Methods */}
              <Card data-testid="payment-methods-card">
                <CardContent className="p-4">
                  <h4 className="text-lg font-semibold mb-4" data-testid="payment-methods-title">Payment Method</h4>
                  <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormControl>
                          <RadioGroup
                            onValueChange={(value) => {
                              field.onChange(value);
                              setSelectedPayment(value);
                            }}
                            value={field.value}
                            className="grid grid-cols-1 md:grid-cols-2 gap-4"
                            data-testid="payment-method-options"
                          >
                            {paymentMethods.map((method) => {
                              const IconComponent = method.icon;
                              return (
                                <div key={method.value} className="flex items-center space-x-2">
                                  <RadioGroupItem 
                                    value={method.value} 
                                    id={method.value}
                                    data-testid={`payment-option-${method.value}`}
                                  />
                                  <Label 
                                    htmlFor={method.value}
                                    className="flex-1 cursor-pointer"
                                  >
                                    <div className="border-2 border-border hover:border-accent rounded-lg p-4 transition-colors">
                                      <div className="flex items-center space-x-3">
                                        <IconComponent className="h-6 w-6 text-accent" />
                                        <div>
                                          <h5 className="font-semibold">{method.label}</h5>
                                          <p className="text-sm text-muted-foreground">{method.description}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </Label>
                                </div>
                              );
                            })}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* QR Code Section */}
              {selectedPaymentMethod?.showQR && (
                <Card data-testid="qr-code-card">
                  <CardContent className="p-4">
                    <div className="text-center py-6 bg-muted rounded-lg">
                      <div className="w-48 h-48 bg-white rounded-lg mx-auto mb-4 flex items-center justify-center border">
                        <div className="w-40 h-40 bg-black relative">
                          {/* QR Code placeholder pattern */}
                          <div 
                            className="w-full h-full"
                            style={{
                              backgroundImage: 
                                "repeating-linear-gradient(0deg, transparent, transparent 8px, black 8px, black 16px), repeating-linear-gradient(90deg, transparent, transparent 8px, black 8px, black 16px)",
                              backgroundSize: "16px 16px"
                            }}
                            data-testid="qr-code-placeholder"
                          />
                          <QrCode className="absolute inset-0 m-auto h-8 w-8 text-white" />
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2" data-testid="qr-code-instruction">
                        Scan QR code to pay with {selectedPaymentMethod.label}
                      </p>
                      <p className="font-semibold" data-testid="payment-number">
                        {selectedPaymentMethod.value === "gcash" ? "09171234567" : "Payment via " + selectedPaymentMethod.label}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Submit Button */}
              <Button 
                type="submit"
                disabled={createOrderMutation.isPending || items.length === 0}
                className="w-full btn-accent font-semibold py-3"
                data-testid="button-place-order"
              >
                {createOrderMutation.isPending ? (
                  <div className="flex items-center space-x-2">
                    <div className="loading-spinner w-4 h-4" />
                    <span>Placing Order...</span>
                  </div>
                ) : (
                  "Place Order"
                )}
              </Button>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

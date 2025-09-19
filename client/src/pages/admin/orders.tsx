import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Printer, Clock, CheckCircle, XCircle, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import type { OrderWithItems } from "@shared/schema";

const statusConfig = {
  pending: { label: "Pending", icon: Clock, color: "bg-yellow-500" },
  preparing: { label: "Preparing", icon: Package, color: "bg-blue-500" },
  ready: { label: "Ready", icon: CheckCircle, color: "bg-green-500" },
  completed: { label: "Completed", icon: CheckCircle, color: "bg-gray-500" },
  cancelled: { label: "Cancelled", icon: XCircle, color: "bg-red-500" },
};

const sourceConfig = {
  pos: { label: "POS", color: "bg-primary/10 text-primary" },
  messenger: { label: "Messenger", color: "bg-accent/10 text-accent" },
};

export default function OrdersManagement() {
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery<OrderWithItems[]>({
    queryKey: ["/api/orders"],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/orders/${orderId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order updated",
        description: "Order status has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update order status",
      });
    },
  });

  const handleStatusChange = (orderId: string, status: string) => {
    updateStatusMutation.mutate({ orderId, status });
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="orders-management">
      <Card>
        <CardHeader>
          <CardTitle data-testid="orders-title">Order Management</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="text-center py-12" data-testid="no-orders-message">
              <p className="text-muted-foreground text-lg">No orders found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full" data-testid="orders-table">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-semibold">Order ID</th>
                    <th className="text-left p-4 font-semibold">Customer</th>
                    <th className="text-left p-4 font-semibold">Type</th>
                    <th className="text-left p-4 font-semibold">Source</th>
                    <th className="text-left p-4 font-semibold">Total</th>
                    <th className="text-left p-4 font-semibold">Status</th>
                    <th className="text-left p-4 font-semibold">Date</th>
                    <th className="text-left p-4 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => {
                    const StatusIcon = statusConfig[order.status].icon;
                    return (
                      <tr key={order.id} data-testid={`order-row-${order.orderNumber}`}>
                        <td className="p-4">
                          <span className="font-mono font-medium" data-testid={`order-number-${order.orderNumber}`}>
                            {order.orderNumber}
                          </span>
                        </td>
                        <td className="p-4" data-testid={`order-customer-${order.orderNumber}`}>
                          {order.customerName || "-"}
                        </td>
                        <td className="p-4" data-testid={`order-type-${order.orderNumber}`}>
                          <span className="capitalize">{order.orderType.replace("-", " ")}</span>
                        </td>
                        <td className="p-4">
                          <Badge 
                            className={sourceConfig[order.orderSource].color}
                            data-testid={`order-source-${order.orderNumber}`}
                          >
                            {sourceConfig[order.orderSource].label}
                          </Badge>
                        </td>
                        <td className="p-4 font-semibold" data-testid={`order-total-${order.orderNumber}`}>
                          {formatCurrency(parseFloat(order.total))}
                        </td>
                        <td className="p-4">
                          <Select
                            value={order.status}
                            onValueChange={(status) => handleStatusChange(order.id, status)}
                            disabled={updateStatusMutation.isPending}
                          >
                            <SelectTrigger className="w-32" data-testid={`order-status-select-${order.orderNumber}`}>
                              <div className="flex items-center space-x-2">
                                <div className={`w-2 h-2 rounded-full ${statusConfig[order.status].color}`} />
                                <SelectValue />
                              </div>
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(statusConfig).map(([value, config]) => (
                                <SelectItem key={value} value={value}>
                                  <div className="flex items-center space-x-2">
                                    <config.icon className="h-4 w-4" />
                                    <span>{config.label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="p-4 text-sm text-muted-foreground" data-testid={`order-date-${order.orderNumber}`}>
                          {formatDate(order.createdAt!)}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedOrder(order)}
                                  data-testid={`button-view-order-${order.orderNumber}`}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle data-testid="order-details-title">
                                    Order Details - {order.orderNumber}
                                  </DialogTitle>
                                </DialogHeader>
                                <div className="space-y-6" data-testid="order-details-content">
                                  {/* Customer Info */}
                                  <div className="grid grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-semibold mb-2">Customer Information</h4>
                                      <p><strong>Name:</strong> {order.customerName || "N/A"}</p>
                                      <p><strong>Phone:</strong> {order.customerPhone || "N/A"}</p>
                                      {order.customerAddress && (
                                        <p><strong>Address:</strong> {order.customerAddress}</p>
                                      )}
                                    </div>
                                    <div>
                                      <h4 className="font-semibold mb-2">Order Information</h4>
                                      <p><strong>Type:</strong> <span className="capitalize">{order.orderType.replace("-", " ")}</span></p>
                                      <p><strong>Source:</strong> {sourceConfig[order.orderSource].label}</p>
                                      <p><strong>Payment:</strong> <span className="capitalize">{order.paymentMethod.replace("-", " ")}</span></p>
                                      <p><strong>Status:</strong> <span className="capitalize">{order.status}</span></p>
                                    </div>
                                  </div>

                                  {/* Order Items */}
                                  <div>
                                    <h4 className="font-semibold mb-3">Order Items</h4>
                                    <div className="space-y-2">
                                      {order.items.map((item) => (
                                        <div 
                                          key={item.id} 
                                          className="flex justify-between items-center p-3 bg-muted rounded-lg"
                                          data-testid={`order-item-${item.menuItem.name.toLowerCase().replace(/\s+/g, '-')}`}
                                        >
                                          <div>
                                            <span className="font-medium">{item.menuItem.name}</span>
                                            <span className="text-muted-foreground ml-2">x{item.quantity}</span>
                                          </div>
                                          <span className="font-semibold">
                                            {formatCurrency(parseFloat(item.totalPrice))}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="flex justify-between items-center pt-4 border-t border-border mt-4">
                                      <span className="text-lg font-bold">Total:</span>
                                      <span className="text-lg font-bold" data-testid="order-details-total">
                                        {formatCurrency(parseFloat(order.total))}
                                      </span>
                                    </div>
                                  </div>

                                  {order.notes && (
                                    <div>
                                      <h4 className="font-semibold mb-2">Notes</h4>
                                      <p className="text-muted-foreground" data-testid="order-notes">
                                        {order.notes}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </DialogContent>
                            </Dialog>

                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => window.print()}
                              data-testid={`button-print-order-${order.orderNumber}`}
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Edit, AlertTriangle, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { insertInventoryItemSchema, insertSupplierSchema, type InventoryItemWithSupplier, type Supplier } from "@shared/schema";

export default function InventoryManagement() {
  const [editingItem, setEditingItem] = useState<InventoryItemWithSupplier | null>(null);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const inventoryForm = useForm({
    resolver: zodResolver(insertInventoryItemSchema),
    defaultValues: {
      name: "",
      unit: "",
      currentStock: "0",
      minimumStock: "0",
      costPerUnit: "0",
      supplierId: "",
      isActive: true,
    },
  });

  const supplierForm = useForm({
    resolver: zodResolver(insertSupplierSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      isActive: true,
    },
  });

  const { data: inventoryItems = [], isLoading: inventoryLoading } = useQuery<InventoryItemWithSupplier[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: suppliers = [] } = useQuery<Supplier[]>({
    queryKey: ["/api/suppliers"],
  });

  const createItemMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/inventory", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Inventory item created",
        description: "New inventory item has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      inventoryForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create inventory item",
      });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!editingItem) throw new Error("No item selected for editing");
      const response = await apiRequest("PUT", `/api/inventory/${editingItem.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Inventory item updated",
        description: "Inventory item has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      setEditingItem(null);
      inventoryForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update inventory item",
      });
    },
  });

  const createSupplierMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/suppliers", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Supplier created",
        description: "New supplier has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      supplierForm.reset();
      setShowSupplierForm(false);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create supplier",
      });
    },
  });

  const onInventorySubmit = (data: any) => {
    if (editingItem) {
      updateItemMutation.mutate(data);
    } else {
      createItemMutation.mutate(data);
    }
  };

  const onSupplierSubmit = (data: any) => {
    createSupplierMutation.mutate(data);
  };

  const startEditing = (item: InventoryItemWithSupplier) => {
    setEditingItem(item);
    inventoryForm.reset({
      name: item.name,
      unit: item.unit,
      currentStock: item.currentStock,
      minimumStock: item.minimumStock,
      costPerUnit: item.costPerUnit,
      supplierId: item.supplierId || "",
      isActive: item.isActive,
    });
  };

  const getStockStatus = (currentStock: string, minimumStock: string) => {
    const current = parseFloat(currentStock);
    const minimum = parseFloat(minimumStock);
    
    if (current === 0) {
      return { status: "out-of-stock", label: "Out of Stock", color: "bg-red-500" };
    } else if (current <= minimum) {
      return { status: "low-stock", label: "Low Stock", color: "bg-yellow-500" };
    } else {
      return { status: "in-stock", label: "In Stock", color: "bg-green-500" };
    }
  };

  if (inventoryLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" data-testid="inventory-management">
      {/* Add/Edit Inventory Item */}
      <Card className="h-fit" data-testid="inventory-form-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle data-testid="inventory-form-title">
              {editingItem ? "Edit Inventory Item" : "Add Inventory Item"}
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowSupplierForm(!showSupplierForm)}
              data-testid="button-toggle-supplier-form"
            >
              <Plus className="h-4 w-4 mr-2" />
              {showSupplierForm ? "Hide" : "Add Supplier"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Supplier Form */}
          {showSupplierForm && (
            <div className="p-4 border border-border rounded-lg bg-muted/50" data-testid="supplier-form-section">
              <h4 className="font-semibold mb-4" data-testid="supplier-form-title">Add New Supplier</h4>
              <Form {...supplierForm}>
                <form onSubmit={supplierForm.handleSubmit(onSupplierSubmit)} className="space-y-4" data-testid="supplier-form">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={supplierForm.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="supplier-name-label">Supplier Name</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter supplier name" data-testid="input-supplier-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={supplierForm.control}
                      name="contactPerson"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="supplier-contact-label">Contact Person</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter contact person" data-testid="input-supplier-contact" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={supplierForm.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="supplier-phone-label">Phone</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter phone number" data-testid="input-supplier-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={supplierForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel data-testid="supplier-email-label">Email</FormLabel>
                          <FormControl>
                            <Input {...field} type="email" placeholder="Enter email" data-testid="input-supplier-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={supplierForm.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="supplier-address-label">Address</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter supplier address" data-testid="input-supplier-address" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className="w-full btn-accent"
                    disabled={createSupplierMutation.isPending}
                    data-testid="button-submit-supplier"
                  >
                    {createSupplierMutation.isPending ? (
                      <div className="flex items-center space-x-2">
                        <div className="loading-spinner w-4 h-4" />
                        <span>Creating...</span>
                      </div>
                    ) : (
                      "Add Supplier"
                    )}
                  </Button>
                </form>
              </Form>
            </div>
          )}

          {/* Inventory Item Form */}
          <Form {...inventoryForm}>
            <form onSubmit={inventoryForm.handleSubmit(onInventorySubmit)} className="space-y-4" data-testid="inventory-item-form">
              <FormField
                control={inventoryForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="inventory-name-label">Item Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter item name" data-testid="input-inventory-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={inventoryForm.control}
                  name="unit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="inventory-unit-label">Unit</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="kg, pcs, L, etc." data-testid="input-inventory-unit" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={inventoryForm.control}
                  name="costPerUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="inventory-cost-label">Cost per Unit (₱)</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" placeholder="0.00" data-testid="input-inventory-cost" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={inventoryForm.control}
                  name="currentStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="inventory-current-stock-label">Current Stock</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" placeholder="0" data-testid="input-inventory-current-stock" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={inventoryForm.control}
                  name="minimumStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="inventory-minimum-stock-label">Minimum Stock Alert</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" placeholder="0" data-testid="input-inventory-minimum-stock" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={inventoryForm.control}
                name="supplierId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="inventory-supplier-label">Supplier</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-inventory-supplier">
                          <SelectValue placeholder="Select supplier" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {suppliers.map((supplier) => (
                          <SelectItem key={supplier.id} value={supplier.id}>
                            {supplier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  className="flex-1 btn-accent"
                  disabled={createItemMutation.isPending || updateItemMutation.isPending}
                  data-testid="button-submit-inventory-item"
                >
                  {(createItemMutation.isPending || updateItemMutation.isPending) ? (
                    <div className="flex items-center space-x-2">
                      <div className="loading-spinner w-4 h-4" />
                      <span>{editingItem ? "Updating..." : "Creating..."}</span>
                    </div>
                  ) : (
                    editingItem ? "Update Item" : "Add Item"
                  )}
                </Button>
                
                {editingItem && (
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => {
                      setEditingItem(null);
                      inventoryForm.reset();
                    }}
                    data-testid="button-cancel-edit-inventory"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Inventory List */}
      <Card className="h-fit" data-testid="inventory-list-card">
        <CardHeader>
          <CardTitle data-testid="inventory-list-title">Inventory Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto" data-testid="inventory-list">
            {inventoryItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-inventory-items">
                No inventory items found
              </div>
            ) : (
              inventoryItems.map((item) => {
                const stockStatus = getStockStatus(item.currentStock, item.minimumStock);
                return (
                  <div 
                    key={item.id} 
                    className="p-4 bg-muted rounded-lg"
                    data-testid={`inventory-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold flex items-center gap-2" data-testid={`inventory-item-name-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        {item.name}
                        <div className={`w-3 h-3 rounded-full ${stockStatus.color}`} />
                      </h4>
                      <div className="flex items-center space-x-2">
                        <Badge 
                          variant={stockStatus.status === "in-stock" ? "default" : "destructive"}
                          className="text-xs"
                          data-testid={`inventory-status-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          {stockStatus.label}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditing(item)}
                          data-testid={`button-edit-inventory-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p data-testid={`inventory-stock-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        Stock: {item.currentStock} {item.unit} • Min: {item.minimumStock} {item.unit}
                      </p>
                      <p data-testid={`inventory-cost-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        Cost: {formatCurrency(parseFloat(item.costPerUnit))}/{item.unit}
                      </p>
                      {item.supplier && (
                        <p data-testid={`inventory-supplier-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                          Supplier: {item.supplier.name}
                          {item.supplier.phone && ` • ${item.supplier.phone}`}
                        </p>
                      )}
                    </div>
                    
                    {stockStatus.status !== "in-stock" && (
                      <div className="flex items-center mt-2 text-xs text-muted-foreground">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        {stockStatus.status === "out-of-stock" 
                          ? "Item is out of stock" 
                          : "Stock is running low"
                        }
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Edit, Trash2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { insertMenuItemSchema, insertMenuCompositionSchema, type MenuItemWithCategory, type MenuCategory, type InventoryItem } from "@shared/schema";
import { z } from "zod";

const menuItemFormSchema = insertMenuItemSchema.extend({
  compositions: z.array(z.object({
    inventoryItemId: z.string(),
    quantityRequired: z.string().min(1),
  })).optional(),
});

type MenuItemFormData = z.infer<typeof menuItemFormSchema>;

export default function MenuManagement() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemWithCategory | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<MenuItemFormData>({
    resolver: zodResolver(menuItemFormSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "",
      categoryId: "",
      imageUrl: "",
      isAvailable: true,
      isActive: true,
      displayOrder: 0,
      compositions: [],
    },
  });

  const { data: menuItems = [], isLoading: menuLoading } = useQuery<MenuItemWithCategory[]>({
    queryKey: ["/api/menu-items", { admin: true }],
    queryFn: async () => {
      const response = await fetch("/api/menu-items?admin=true");
      if (!response.ok) throw new Error("Failed to fetch menu items");
      return response.json();
    },
  });

  const { data: categories = [] } = useQuery<MenuCategory[]>({
    queryKey: ["/api/menu-categories"],
  });

  const { data: inventoryItems = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const createItemMutation = useMutation({
    mutationFn: async (data: MenuItemFormData) => {
      const { compositions, ...itemData } = data;
      const response = await apiRequest("POST", "/api/menu-items", itemData);
      const newItem = await response.json();
      
      // Create compositions if any
      if (compositions && compositions.length > 0) {
        for (const comp of compositions) {
          await apiRequest("POST", "/api/menu-compositions", {
            menuItemId: newItem.id,
            inventoryItemId: comp.inventoryItemId,
            quantityRequired: comp.quantityRequired,
          });
        }
      }
      
      return newItem;
    },
    onSuccess: () => {
      toast({
        title: "Menu item created",
        description: "New menu item has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsAddDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create menu item",
      });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async (data: MenuItemFormData) => {
      if (!editingItem) throw new Error("No item selected for editing");
      
      const { compositions, ...itemData } = data;
      const response = await apiRequest("PUT", `/api/menu-items/${editingItem.id}`, itemData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Menu item updated",
        description: "Menu item has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setEditingItem(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update menu item",
      });
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: async ({ id, isAvailable }: { id: string; isAvailable: boolean }) => {
      const response = await apiRequest("PUT", `/api/menu-items/${id}`, { isAvailable });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
  });

  const onSubmit = (data: MenuItemFormData) => {
    if (editingItem) {
      updateItemMutation.mutate(data);
    } else {
      createItemMutation.mutate(data);
    }
  };

  const startEditing = (item: MenuItemWithCategory) => {
    setEditingItem(item);
    form.reset({
      name: item.name,
      description: item.description || "",
      price: item.price,
      categoryId: item.categoryId || "",
      imageUrl: item.imageUrl || "",
      isAvailable: item.isAvailable,
      isActive: item.isActive,
      displayOrder: item.displayOrder || 0,
    });
  };

  const addComposition = () => {
    const compositions = form.getValues("compositions") || [];
    form.setValue("compositions", [...compositions, { inventoryItemId: "", quantityRequired: "" }]);
  };

  const removeComposition = (index: number) => {
    const compositions = form.getValues("compositions") || [];
    form.setValue("compositions", compositions.filter((_, i) => i !== index));
  };

  if (menuLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" data-testid="menu-management">
      {/* Add/Edit Menu Item */}
      <Card className="h-fit" data-testid="menu-form-card">
        <CardHeader>
          <CardTitle data-testid="menu-form-title">
            {editingItem ? "Edit Menu Item" : "Add Menu Item"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="menu-item-form">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="menu-name-label">Item Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter item name" data-testid="input-menu-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="menu-description-label">Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Enter item description" rows={3} data-testid="input-menu-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="menu-price-label">Price (₱)</FormLabel>
                      <FormControl>
                        <Input {...field} type="number" step="0.01" placeholder="0.00" data-testid="input-menu-price" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="menu-category-label">Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-menu-category">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="menu-image-label">Image URL</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://example.com/image.jpg" data-testid="input-menu-image" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Compositions */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <FormLabel data-testid="menu-compositions-label">Composite Items</FormLabel>
                  <Button type="button" variant="outline" size="sm" onClick={addComposition} data-testid="button-add-composition">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>
                
                {form.watch("compositions")?.map((_, index) => (
                  <div key={index} className="flex gap-2" data-testid={`composition-${index}`}>
                    <Select
                      value={form.watch(`compositions.${index}.inventoryItemId`)}
                      onValueChange={(value) => form.setValue(`compositions.${index}.inventoryItemId`, value)}
                    >
                      <SelectTrigger className="flex-1" data-testid={`select-composition-item-${index}`}>
                        <SelectValue placeholder="Select ingredient" />
                      </SelectTrigger>
                      <SelectContent>
                        {inventoryItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name} ({item.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Qty"
                      className="w-24"
                      value={form.watch(`compositions.${index}.quantityRequired`)}
                      onChange={(e) => form.setValue(`compositions.${index}.quantityRequired`, e.target.value)}
                      data-testid={`input-composition-quantity-${index}`}
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => removeComposition(index)}
                      data-testid={`button-remove-composition-${index}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  className="flex-1 btn-accent"
                  disabled={createItemMutation.isPending || updateItemMutation.isPending}
                  data-testid="button-submit-menu-item"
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
                      form.reset();
                    }}
                    data-testid="button-cancel-edit"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Menu Items List */}
      <Card className="h-fit" data-testid="menu-items-card">
        <CardHeader>
          <CardTitle data-testid="menu-items-title">Current Menu Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto" data-testid="menu-items-list">
            {menuItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-menu-items">
                No menu items found
              </div>
            ) : (
              menuItems.map((item) => (
                <div 
                  key={item.id} 
                  className="flex justify-between items-start p-4 bg-muted rounded-lg"
                  data-testid={`menu-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold" data-testid={`menu-item-name-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        {item.name}
                      </h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleAvailabilityMutation.mutate({ 
                          id: item.id, 
                          isAvailable: !item.isAvailable 
                        })}
                        data-testid={`button-toggle-availability-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {item.isAvailable ? (
                          <Eye className="h-4 w-4 text-green-600" />
                        ) : (
                          <EyeOff className="h-4 w-4 text-red-600" />
                        )}
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      {formatCurrency(parseFloat(item.price))} • {item.category?.name || "No category"}
                    </p>
                    {(item as any).cost && (
                      <div className="text-xs text-muted-foreground" data-testid={`menu-item-cost-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                        Cost: {formatCurrency(parseFloat((item as any).cost))} • 
                        Profit: {formatCurrency(parseFloat((item as any).profit))} ({(item as any).profitMargin}%)
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge 
                        variant={item.isAvailable ? "default" : "destructive"}
                        className="text-xs"
                        data-testid={`menu-item-status-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </Badge>
                      {item.category && (
                        <Badge variant="secondary" className="text-xs">
                          {item.category.name}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEditing(item)}
                      data-testid={`button-edit-menu-item-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

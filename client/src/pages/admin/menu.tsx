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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/currency";
import { insertMenuItemSchema, insertMenuCompositionSchema, insertMenuCategorySchema, insertMenuVariationSchema, insertMenuAddonSchema, type MenuItemWithCategory, type MenuCategory, type InventoryItem, type MenuVariation, type MenuAddon } from "@shared/schema";
import { z } from "zod";

const menuItemFormSchema = insertMenuItemSchema.extend({
  compositions: z.array(z.object({
    inventoryItemId: z.string(),
    quantityRequired: z.string().min(1),
  })).optional(),
});

type MenuItemFormData = z.infer<typeof menuItemFormSchema>;

const categoryFormSchema = insertMenuCategorySchema.extend({
  displayOrder: z.coerce.number().min(0),
});

const variationFormSchema = insertMenuVariationSchema.extend({
  displayOrder: z.coerce.number().min(0),
  priceAdjustment: z.coerce.number(),
  quantityMultiplier: z.coerce.number().min(0.01),
});

const addonFormSchema = insertMenuAddonSchema.extend({
  displayOrder: z.coerce.number().min(0),
  price: z.coerce.number().min(0),
  quantityRequired: z.coerce.number().min(0.01),
});

type CategoryFormData = z.infer<typeof categoryFormSchema>;
type VariationFormData = z.infer<typeof variationFormSchema>;
type AddonFormData = z.infer<typeof addonFormSchema>;

export default function MenuManagement() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemWithCategory | null>(null);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<MenuCategory | null>(null);
  
  // Variation management state
  const [editingVariation, setEditingVariation] = useState<MenuVariation | null>(null);
  const [isVariationDialogOpen, setIsVariationDialogOpen] = useState(false);
  const [deletingVariation, setDeletingVariation] = useState<MenuVariation | null>(null);
  
  // Add-on management state  
  const [editingAddon, setEditingAddon] = useState<MenuAddon | null>(null);
  const [isAddonDialogOpen, setIsAddonDialogOpen] = useState(false);
  const [deletingAddon, setDeletingAddon] = useState<MenuAddon | null>(null);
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

  const categoryForm = useForm<CategoryFormData>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      displayOrder: 0,
      isActive: true,
    },
  });

  const variationForm = useForm<VariationFormData>({
    resolver: zodResolver(variationFormSchema),
    defaultValues: {
      menuItemId: "",
      name: "",
      priceAdjustment: 0,
      inventoryItemId: "",
      quantityMultiplier: 1,
      isDefault: false,
      isActive: true,
      displayOrder: 0,
    },
  });

  const addonForm = useForm<AddonFormData>({
    resolver: zodResolver(addonFormSchema),
    defaultValues: {
      name: "",
      price: 0,
      inventoryItemId: "",
      quantityRequired: 1,
      categoryId: "",
      isActive: true,
      displayOrder: 0,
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

  const { data: categories = [], isLoading: categoriesLoading, isError: categoriesError } = useQuery<MenuCategory[]>({
    queryKey: ["/api/menu-categories"],
  });

  const { data: inventoryItems = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: variations = [], isLoading: variationsLoading, isError: variationsError } = useQuery<MenuVariation[]>({
    queryKey: ["/api/menu-variations"],
  });

  const { data: addons = [], isLoading: addonsLoading, isError: addonsError } = useQuery<MenuAddon[]>({
    queryKey: ["/api/menu-addons"],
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
      
      // Update the menu item first
      const response = await apiRequest("PUT", `/api/menu-items/${editingItem.id}`, itemData);
      const updatedItem = await response.json();
      
      // Get existing compositions to compare
      const existingCompositionsResponse = await apiRequest("GET", `/api/menu-compositions/${editingItem.id}`);
      const existingCompositions = await existingCompositionsResponse.json();
      
      // Delete all existing compositions first
      for (const existingComp of existingCompositions) {
        await apiRequest("DELETE", `/api/menu-compositions/${existingComp.id}`);
      }
      
      // Create new compositions if any
      if (compositions && compositions.length > 0) {
        for (const comp of compositions) {
          if (comp.inventoryItemId && comp.quantityRequired) {
            await apiRequest("POST", "/api/menu-compositions", {
              menuItemId: updatedItem.id,
              inventoryItemId: comp.inventoryItemId,
              quantityRequired: comp.quantityRequired,
            });
          }
        }
      }
      
      return updatedItem;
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

  // Category mutations
  const createCategoryMutation = useMutation({
    mutationFn: async (data: CategoryFormData) => {
      const response = await apiRequest("POST", "/api/menu-categories", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Category created",
        description: "New category has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsCategoryDialogOpen(false);
      categoryForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create category",
      });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async (data: CategoryFormData) => {
      if (!editingCategory) throw new Error("No category selected for editing");
      const response = await apiRequest("PUT", `/api/menu-categories/${editingCategory.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Category updated",
        description: "Category has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setEditingCategory(null);
      setIsCategoryDialogOpen(false);
      categoryForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update category",
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/menu-categories/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Category deleted",
        description: "Category has been deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Deletion failed",
        description: error.message || "Failed to delete category",
      });
    },
  });

  // Variation mutations
  const createVariationMutation = useMutation({
    mutationFn: async (data: VariationFormData) => {
      const response = await apiRequest("POST", "/api/menu-variations", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Variation created",
        description: "New variation has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-variations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsVariationDialogOpen(false);
      variationForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create variation",
      });
    },
  });

  const updateVariationMutation = useMutation({
    mutationFn: async (data: VariationFormData) => {
      if (!editingVariation?.id) throw new Error("No variation selected");
      const response = await apiRequest("PUT", `/api/menu-variations/${editingVariation.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Variation updated",
        description: "Variation has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-variations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsVariationDialogOpen(false);
      setEditingVariation(null);
      variationForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update variation",
      });
    },
  });

  const deleteVariationMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/menu-variations/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Variation deleted",
        description: "Variation has been deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-variations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Deletion failed",
        description: error.message || "Failed to delete variation",
      });
    },
  });

  // Add-on mutations
  const createAddonMutation = useMutation({
    mutationFn: async (data: AddonFormData) => {
      const response = await apiRequest("POST", "/api/menu-addons", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Add-on created",
        description: "New add-on has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-addons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsAddonDialogOpen(false);
      addonForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create add-on",
      });
    },
  });

  const updateAddonMutation = useMutation({
    mutationFn: async (data: AddonFormData) => {
      if (!editingAddon?.id) throw new Error("No add-on selected");
      const response = await apiRequest("PUT", `/api/menu-addons/${editingAddon.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Add-on updated",
        description: "Add-on has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-addons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
      setIsAddonDialogOpen(false);
      setEditingAddon(null);
      addonForm.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update add-on",
      });
    },
  });

  const deleteAddonMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/menu-addons/${id}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Add-on deleted",
        description: "Add-on has been deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-addons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menu-items"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Deletion failed",
        description: error.message || "Failed to delete add-on",
      });
    },
  });

  const onCategorySubmit = (data: CategoryFormData) => {
    if (editingCategory) {
      updateCategoryMutation.mutate(data);
    } else {
      createCategoryMutation.mutate(data);
    }
  };

  const startEditingCategory = (category: MenuCategory) => {
    setEditingCategory(category);
    setIsCategoryDialogOpen(true);
    categoryForm.reset({
      name: category.name,
      displayOrder: category.displayOrder,
      isActive: category.isActive,
    });
  };

  const startAddingCategory = () => {
    setEditingCategory(null);
    setIsCategoryDialogOpen(true);
    categoryForm.reset();
  };

  // Variation helper functions
  const onVariationSubmit = (data: VariationFormData) => {
    if (editingVariation) {
      updateVariationMutation.mutate(data);
    } else {
      createVariationMutation.mutate(data);
    }
  };

  const startEditingVariation = (variation: MenuVariation) => {
    setEditingVariation(variation);
    setIsVariationDialogOpen(true);
    variationForm.reset({
      menuItemId: variation.menuItemId,
      name: variation.name,
      priceAdjustment: Number(variation.priceAdjustment),
      inventoryItemId: variation.inventoryItemId || "",
      quantityMultiplier: Number(variation.quantityMultiplier),
      isDefault: variation.isDefault,
      isActive: variation.isActive,
      displayOrder: variation.displayOrder,
    });
  };

  const startAddingVariation = () => {
    setEditingVariation(null);
    setIsVariationDialogOpen(true);
    variationForm.reset();
  };

  // Add-on helper functions
  const onAddonSubmit = (data: AddonFormData) => {
    if (editingAddon) {
      updateAddonMutation.mutate(data);
    } else {
      createAddonMutation.mutate(data);
    }
  };

  const startEditingAddon = (addon: MenuAddon) => {
    setEditingAddon(addon);
    setIsAddonDialogOpen(true);
    addonForm.reset({
      name: addon.name,
      price: Number(addon.price),
      inventoryItemId: addon.inventoryItemId || "",
      quantityRequired: Number(addon.quantityRequired),
      categoryId: addon.categoryId || "",
      isActive: addon.isActive,
      displayOrder: addon.displayOrder,
    });
  };

  const startAddingAddon = () => {
    setEditingAddon(null);
    setIsAddonDialogOpen(true);
    addonForm.reset();
  };

  const startEditing = async (item: MenuItemWithCategory) => {
    setEditingItem(item);
    
    // Load existing compositions for this menu item
    let existingCompositions: any[] = [];
    try {
      const compositionsResponse = await apiRequest("GET", `/api/menu-compositions/${item.id}`);
      existingCompositions = await compositionsResponse.json();
    } catch (error) {
      console.error("Failed to load menu compositions:", error);
    }
    
    form.reset({
      name: item.name,
      description: item.description ?? "",
      price: item.price,
      categoryId: item.categoryId ?? "",
      imageUrl: item.imageUrl ?? "",
      isAvailable: item.isAvailable,
      isActive: item.isActive,
      displayOrder: item.displayOrder || 0,
      compositions: existingCompositions.map(comp => ({
        inventoryItemId: comp.inventoryItemId,
        quantityRequired: comp.quantityRequired.toString(),
      })),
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
    <div className="space-y-8">
      {/* Category Management Section */}
      <Card data-testid="category-management-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle data-testid="category-management-title">Category Management</CardTitle>
            <Button onClick={startAddingCategory} data-testid="button-add-category">
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {categoriesLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="loading-spinner w-6 h-6" />
              <span className="ml-2 text-muted-foreground">Loading categories...</span>
            </div>
          ) : categoriesError ? (
            <div className="text-center py-8">
              <p className="text-destructive" data-testid="categories-error">
                Failed to load categories. Please try again.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((category) => (
              <div 
                key={category.id} 
                className="flex justify-between items-center p-4 bg-muted rounded-lg"
                data-testid={`category-item-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <div className="flex-1">
                  <h4 className="font-semibold" data-testid={`category-name-${category.name.toLowerCase().replace(/\s+/g, '-')}`}>
                    {category.name}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Order: {category.displayOrder}
                  </p>
                  <Badge 
                    variant={category.isActive ? "default" : "destructive"}
                    className="text-xs mt-1"
                    data-testid={`category-status-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {category.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEditingCategory(category)}
                    data-testid={`button-edit-category-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeletingCategory(category)}
                    disabled={deleteCategoryMutation.isPending}
                    data-testid={`button-delete-category-${category.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                </div>
              ))}
            </div>
          )}
          {!categoriesLoading && !categoriesError && categories.length === 0 && (
            <p className="text-muted-foreground text-center py-8" data-testid="no-categories-message">
              No categories found. Add your first category to get started.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Category Add/Edit Dialog */}
      <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
        <DialogContent data-testid="category-dialog">
          <DialogHeader>
            <DialogTitle data-testid="category-dialog-title">
              {editingCategory ? "Edit Category" : "Add Category"}
            </DialogTitle>
          </DialogHeader>
          <Form {...categoryForm}>
            <form onSubmit={categoryForm.handleSubmit(onCategorySubmit)} className="space-y-4" data-testid="category-form">
              <FormField
                control={categoryForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="category-name-label">Category Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter category name" data-testid="input-category-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={categoryForm.control}
                name="displayOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="category-order-label">Display Order</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        placeholder="0" 
                        data-testid="input-category-order"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={categoryForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel data-testid="category-active-label">Active Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable or disable this category
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-category-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCategoryDialogOpen(false)}
                  data-testid="button-cancel-category"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                  data-testid="button-submit-category"
                >
                  {editingCategory ? "Update Category" : "Create Category"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation */}
      <AlertDialog open={!!deletingCategory} onOpenChange={() => setDeletingCategory(null)}>
        <AlertDialogContent data-testid="delete-category-alert">
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="delete-category-title">Delete Category</AlertDialogTitle>
            <AlertDialogDescription data-testid="delete-category-description">
              Are you sure you want to delete the category "{deletingCategory?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-category">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingCategory) {
                  deleteCategoryMutation.mutate(deletingCategory.id);
                  setDeletingCategory(null);
                }
              }}
              disabled={deleteCategoryMutation.isPending}
              data-testid="button-confirm-delete-category"
            >
              {deleteCategoryMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Variation Management Section */}
      <Card className="mb-8" data-testid="variation-management-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle data-testid="variation-management-title">Menu Variations</CardTitle>
            <Button 
              onClick={startAddingVariation}
              data-testid="button-add-variation"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Variation
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {variationsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="loading-spinner w-6 h-6" />
              <span className="ml-2 text-muted-foreground">Loading variations...</span>
            </div>
          ) : variationsError ? (
            <div className="text-center py-8">
              <p className="text-destructive" data-testid="variations-error">
                Failed to load variations. Please try again.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {variations.map((variation) => {
                const menuItem = menuItems.find(item => item.id === variation.menuItemId);
                const inventoryItem = inventoryItems.find(item => item.id === variation.inventoryItemId);
                return (
                  <div 
                    key={variation.id} 
                    className="flex flex-col justify-between p-4 bg-muted rounded-lg"
                    data-testid={`variation-item-${variation.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium" data-testid={`variation-name-${variation.id}`}>
                          {variation.name}
                        </h3>
                        <div className="flex gap-1">
                          {variation.isDefault && (
                            <Badge variant="outline" data-testid={`variation-default-${variation.id}`}>
                              Default
                            </Badge>
                          )}
                          <Badge 
                            variant={variation.isActive ? "default" : "secondary"}
                            data-testid={`variation-status-${variation.id}`}
                          >
                            {variation.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p data-testid={`variation-menu-item-${variation.id}`}>
                          Menu Item: {menuItem?.name || "Unknown"}
                        </p>
                        <p data-testid={`variation-price-adjustment-${variation.id}`}>
                          Price Adjustment: {formatCurrency(Number(variation.priceAdjustment))}
                        </p>
                        {inventoryItem && (
                          <p data-testid={`variation-inventory-${variation.id}`}>
                            Inventory: {inventoryItem.name}
                          </p>
                        )}
                        <p data-testid={`variation-multiplier-${variation.id}`}>
                          Quantity Multiplier: {variation.quantityMultiplier}x
                        </p>
                        <p data-testid={`variation-order-${variation.id}`}>
                          Display Order: {variation.displayOrder}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEditingVariation(variation)}
                        data-testid={`button-edit-variation-${variation.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeletingVariation(variation)}
                        disabled={deleteVariationMutation.isPending}
                        data-testid={`button-delete-variation-${variation.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {!variationsLoading && !variationsError && variations.length === 0 && (
            <p className="text-muted-foreground text-center py-8" data-testid="no-variations-message">
              No variations found. Add your first variation to get started.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Add-on Management Section */}
      <Card className="mb-8" data-testid="addon-management-card">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle data-testid="addon-management-title">Menu Add-ons</CardTitle>
            <Button 
              onClick={startAddingAddon}
              data-testid="button-add-addon"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Add-on
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {addonsLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="loading-spinner w-6 h-6" />
              <span className="ml-2 text-muted-foreground">Loading add-ons...</span>
            </div>
          ) : addonsError ? (
            <div className="text-center py-8">
              <p className="text-destructive" data-testid="addons-error">
                Failed to load add-ons. Please try again.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {addons.map((addon) => {
                const category = categories.find(cat => cat.id === addon.categoryId);
                const inventoryItem = inventoryItems.find(item => item.id === addon.inventoryItemId);
                return (
                  <div 
                    key={addon.id} 
                    className="flex flex-col justify-between p-4 bg-muted rounded-lg"
                    data-testid={`addon-item-${addon.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium" data-testid={`addon-name-${addon.id}`}>
                          {addon.name}
                        </h3>
                        <Badge 
                          variant={addon.isActive ? "default" : "secondary"}
                          data-testid={`addon-status-${addon.id}`}
                        >
                          {addon.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <p data-testid={`addon-price-${addon.id}`}>
                          Price: {formatCurrency(Number(addon.price))}
                        </p>
                        {category && (
                          <p data-testid={`addon-category-${addon.id}`}>
                            Category: {category.name}
                          </p>
                        )}
                        {inventoryItem && (
                          <p data-testid={`addon-inventory-${addon.id}`}>
                            Inventory: {inventoryItem.name}
                          </p>
                        )}
                        <p data-testid={`addon-quantity-${addon.id}`}>
                          Quantity Required: {addon.quantityRequired}
                        </p>
                        <p data-testid={`addon-order-${addon.id}`}>
                          Display Order: {addon.displayOrder}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEditingAddon(addon)}
                        data-testid={`button-edit-addon-${addon.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeletingAddon(addon)}
                        disabled={deleteAddonMutation.isPending}
                        data-testid={`button-delete-addon-${addon.name.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {!addonsLoading && !addonsError && addons.length === 0 && (
            <p className="text-muted-foreground text-center py-8" data-testid="no-addons-message">
              No add-ons found. Add your first add-on to get started.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Menu Item Management Section */}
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
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basic" data-testid="tab-basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="variations" data-testid="tab-variations">Variations</TabsTrigger>
                  <TabsTrigger value="addons" data-testid="tab-addons">Add-ons</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic" className="space-y-4 mt-4">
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

                </TabsContent>
                
                <TabsContent value="variations" className="space-y-4 mt-4">
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Variations management will be available here.</p>
                    <p className="text-sm">Create variations like sizes, temperatures, etc.</p>
                  </div>
                </TabsContent>
                
                <TabsContent value="addons" className="space-y-4 mt-4">
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Add-ons management will be available here.</p>
                    <p className="text-sm">Create add-ons like extra shots, toppings, etc.</p>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex gap-2 mt-4">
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

      {/* Variation Add/Edit Dialog */}
      <Dialog open={isVariationDialogOpen} onOpenChange={setIsVariationDialogOpen}>
        <DialogContent data-testid="variation-dialog">
          <DialogHeader>
            <DialogTitle data-testid="variation-dialog-title">
              {editingVariation ? "Edit Variation" : "Add New Variation"}
            </DialogTitle>
          </DialogHeader>
          <Form {...variationForm}>
            <form onSubmit={variationForm.handleSubmit(onVariationSubmit)} className="space-y-4">
              <FormField
                control={variationForm.control}
                name="menuItemId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-menu-item-label">Menu Item</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-variation-menu-item">
                          <SelectValue placeholder="Select a menu item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {menuItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-name-label">Variation Name</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="e.g., Small, Medium, Large" 
                        data-testid="input-variation-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="priceAdjustment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-price-label">Price Adjustment</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01" 
                        placeholder="0.00" 
                        data-testid="input-variation-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="inventoryItemId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-inventory-label">Inventory Item (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-variation-inventory">
                          <SelectValue placeholder="Select an inventory item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {inventoryItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="quantityMultiplier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-multiplier-label">Quantity Multiplier</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01" 
                        placeholder="1.00" 
                        data-testid="input-variation-multiplier"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="displayOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="variation-order-label">Display Order</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        placeholder="0" 
                        data-testid="input-variation-order"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="isDefault"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel data-testid="variation-default-label">Default Variation</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Mark this as the default variation for the menu item
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-variation-default"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={variationForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel data-testid="variation-active-label">Active Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable or disable this variation
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-variation-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsVariationDialogOpen(false)}
                  data-testid="button-cancel-variation"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createVariationMutation.isPending || updateVariationMutation.isPending}
                  data-testid="button-save-variation"
                >
                  {createVariationMutation.isPending || updateVariationMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Variation Confirmation */}
      <AlertDialog open={!!deletingVariation} onOpenChange={() => setDeletingVariation(null)}>
        <AlertDialogContent data-testid="delete-variation-alert">
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="delete-variation-title">Delete Variation</AlertDialogTitle>
            <AlertDialogDescription data-testid="delete-variation-description">
              Are you sure you want to delete the variation "{deletingVariation?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-variation">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingVariation) {
                  deleteVariationMutation.mutate(deletingVariation.id);
                  setDeletingVariation(null);
                }
              }}
              disabled={deleteVariationMutation.isPending}
              data-testid="button-confirm-delete-variation"
            >
              {deleteVariationMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add-on Add/Edit Dialog */}
      <Dialog open={isAddonDialogOpen} onOpenChange={setIsAddonDialogOpen}>
        <DialogContent data-testid="addon-dialog">
          <DialogHeader>
            <DialogTitle data-testid="addon-dialog-title">
              {editingAddon ? "Edit Add-on" : "Add New Add-on"}
            </DialogTitle>
          </DialogHeader>
          <Form {...addonForm}>
            <form onSubmit={addonForm.handleSubmit(onAddonSubmit)} className="space-y-4">
              <FormField
                control={addonForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-name-label">Add-on Name</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="e.g., Extra Shot, Extra Cheese" 
                        data-testid="input-addon-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addonForm.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-price-label">Price</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01" 
                        placeholder="0.00" 
                        data-testid="input-addon-price"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addonForm.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-category-label">Category (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-addon-category">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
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

              <FormField
                control={addonForm.control}
                name="inventoryItemId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-inventory-label">Inventory Item (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-addon-inventory">
                          <SelectValue placeholder="Select an inventory item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {inventoryItems.map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addonForm.control}
                name="quantityRequired"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-quantity-label">Quantity Required</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01" 
                        placeholder="1.00" 
                        data-testid="input-addon-quantity"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addonForm.control}
                name="displayOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="addon-order-label">Display Order</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        placeholder="0" 
                        data-testid="input-addon-order"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={addonForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel data-testid="addon-active-label">Active Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable or disable this add-on
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-addon-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddonDialogOpen(false)}
                  data-testid="button-cancel-addon"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createAddonMutation.isPending || updateAddonMutation.isPending}
                  data-testid="button-save-addon"
                >
                  {createAddonMutation.isPending || updateAddonMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Add-on Confirmation */}
      <AlertDialog open={!!deletingAddon} onOpenChange={() => setDeletingAddon(null)}>
        <AlertDialogContent data-testid="delete-addon-alert">
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="delete-addon-title">Delete Add-on</AlertDialogTitle>
            <AlertDialogDescription data-testid="delete-addon-description">
              Are you sure you want to delete the add-on "{deletingAddon?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-addon">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingAddon) {
                  deleteAddonMutation.mutate(deletingAddon.id);
                  setDeletingAddon(null);
                }
              }}
              disabled={deleteAddonMutation.isPending}
              data-testid="button-confirm-delete-addon"
            >
              {deleteAddonMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

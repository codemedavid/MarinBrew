import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertUserSchema, 
  insertSupplierSchema, 
  insertInventoryItemSchema, 
  insertMenuCategorySchema,
  insertMenuVariationSchema,
  insertMenuAddonSchema, 
  insertMenuItemSchema, 
  insertMenuCompositionSchema, 
  insertOrderSchema, 
  insertOrderItemSchema, 
  insertRecipeSchema,
  insertStockMovementSchema,
  insertAssemblySchema,
  insertAssemblyComponentSchema,
  insertPurchaseOrderSchema,
  insertPurchaseOrderItemSchema,
  insertReceiptSchema,
  insertReceiptItemSchema,
  insertExpenseEntrySchema,
  insertTimeEntrySchema,
  insertPayrollRunSchema,
  insertPayrollEntrySchema,
  insertSystemConfigSchema,
  loginSchema, 
  checkoutSchema 
} from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// JWT secret - require environment variable for security
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    console.error("FATAL: JWT_SECRET environment variable is required in production!");
    process.exit(1);
  } else {
    console.warn("WARNING: Using default JWT secret. Set JWT_SECRET environment variable in production!");
  }
}
const ACTUAL_JWT_SECRET = JWT_SECRET || "merinbrew-dev-jwt-secret-2025";
const SALT_ROUNDS = 10;

// Extended request interface for authentication
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    fullName: string;
    role: string;
    permissions: string[];
  };
}

// Authentication middleware
const authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, ACTUAL_JWT_SECRET) as any;
    
    const user = await storage.getUser(decoded.userId);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Invalid or inactive user" });
    }

    req.user = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
      permissions: user.permissions || []
    };
    
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
};

// Role-based authorization middleware
const authorize = (requiredRoles: string[] = [], requiredPermissions: string[] = []) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    // Check role requirements
    if (requiredRoles.length > 0 && !requiredRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient role permissions" });
    }

    // Check permission requirements
    if (requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.some(permission => 
        req.user!.permissions.includes(permission)
      );
      if (!hasPermission) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
    }

    next();
  };
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication endpoints
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(username);
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      // Compare with hashed password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username, role: user.role },
        ACTUAL_JWT_SECRET,
        { expiresIn: '8h' }
      );
      
      res.json({ 
        token,
        user: { 
          id: user.id, 
          username: user.username, 
          fullName: user.fullName,
          role: user.role,
          permissions: user.permissions 
        } 
      });
    } catch (error) {
      res.status(400).json({ message: "Invalid request data" });
    }
  });

  app.post("/api/auth/logout", authenticate, (req, res) => {
    // In a more sophisticated implementation, you'd blacklist the token
    res.json({ message: "Logged out successfully" });
  });

  // User management endpoints (admin only)
  app.get("/api/users", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({ ...user, password: undefined })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Protect inventory endpoints
  app.get("/api/inventory", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const inventory = await storage.getAllInventoryItems();
      res.json(inventory);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const inventoryData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(inventoryData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid inventory data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create inventory item" });
    }
  });

  app.put("/api/inventory/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertInventoryItemSchema.partial().parse(req.body);
      const item = await storage.updateInventoryItem(id, updateData);
      
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }
      
      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update inventory item" });
    }
  });

  // Protect menu management endpoints
  app.post("/api/menu-items", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const menuItemData = insertMenuItemSchema.parse(req.body);
      const item = await storage.createMenuItem(menuItemData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid menu item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create menu item" });
    }
  });

  app.post("/api/menu-categories", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const categoryData = insertMenuCategorySchema.parse(req.body);
      const category = await storage.createMenuCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create category" });
    }
  });

  app.post("/api/users", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Let storage layer handle password hashing to avoid double hashing
      const user = await storage.createUser(userData);
      res.status(201).json({ ...user, password: undefined });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertUserSchema.partial().parse(req.body);
      const user = await storage.updateUser(id, updateData);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json({ ...user, password: undefined });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  // Supplier endpoints (protected - admin or inventory permission required)
  app.get("/api/suppliers", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const suppliers = await storage.getAllSuppliers();
      res.json(suppliers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch suppliers" });
    }
  });

  app.post("/api/suppliers", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const supplierData = insertSupplierSchema.parse(req.body);
      const supplier = await storage.createSupplier(supplierData);
      res.status(201).json(supplier);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid supplier data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create supplier" });
    }
  });

  // Inventory endpoints removed - use protected endpoints above

  // Menu category endpoints
  app.get("/api/menu-categories", async (req, res) => {
    try {
      const categories = await storage.getAllMenuCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching menu categories:", error);
      res.status(500).json({ message: "Failed to fetch menu categories" });
    }
  });

  // GET single category by ID
  app.get("/api/menu-categories/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const category = await storage.getMenuCategory(id);
      
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      res.json(category);
    } catch (error) {
      console.error("Error fetching menu category:", error);
      res.status(500).json({ message: "Failed to fetch menu category" });
    }
  });

  // UPDATE category
  app.put("/api/menu-categories/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertMenuCategorySchema.partial().parse(req.body);
      
      const category = await storage.updateMenuCategory(id, updateData);
      
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      res.json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      console.error("Error updating menu category:", error);
      res.status(500).json({ message: "Failed to update menu category" });
    }
  });

  // DELETE category (soft delete)
  app.delete("/api/menu-categories/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteMenuCategory(id);
      
      if (!success) {
        return res.status(404).json({ message: "Category not found" });
      }
      
      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu category:", error);
      res.status(500).json({ message: "Failed to delete menu category" });
    }
  });

  // POST menu-categories removed - use protected endpoint above

  // Menu variation endpoints
  app.get("/api/menu-variations", async (req, res) => {
    try {
      const variations = await storage.getAllMenuVariations();
      res.json(variations);
    } catch (error) {
      console.error("Error fetching menu variations:", error);
      res.status(500).json({ message: "Failed to fetch menu variations" });
    }
  });

  // Category filter route MUST come before :id route to avoid shadowing
  app.get("/api/menu-variations/category/:categoryId", async (req, res) => {
    try {
      const { categoryId } = req.params;
      const variations = await storage.getVariationsByCategory(categoryId);
      res.json(variations);
    } catch (error) {
      console.error("Error fetching variations by category:", error);
      res.status(500).json({ message: "Failed to fetch variations by category" });
    }
  });

  app.get("/api/menu-variations/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const variation = await storage.getMenuVariation(id);
      
      if (!variation) {
        return res.status(404).json({ message: "Variation not found" });
      }
      
      res.json(variation);
    } catch (error) {
      console.error("Error fetching menu variation:", error);
      res.status(500).json({ message: "Failed to fetch menu variation" });
    }
  });

  app.post("/api/menu-variations", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const variationData = insertMenuVariationSchema.parse(req.body);
      const variation = await storage.createMenuVariation(variationData);
      res.status(201).json(variation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid variation data", errors: error.errors });
      }
      console.error("Error creating menu variation:", error);
      res.status(500).json({ message: "Failed to create menu variation" });
    }
  });

  app.put("/api/menu-variations/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertMenuVariationSchema.partial().parse(req.body);
      
      const variation = await storage.updateMenuVariation(id, updateData);
      
      if (!variation) {
        return res.status(404).json({ message: "Variation not found" });
      }
      
      res.json(variation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid variation data", errors: error.errors });
      }
      console.error("Error updating menu variation:", error);
      res.status(500).json({ message: "Failed to update menu variation" });
    }
  });

  app.delete("/api/menu-variations/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteMenuVariation(id);
      
      if (!success) {
        return res.status(404).json({ message: "Variation not found" });
      }
      
      res.json({ message: "Variation deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu variation:", error);
      res.status(500).json({ message: "Failed to delete menu variation" });
    }
  });

  // Menu add-on endpoints
  app.get("/api/menu-addons", async (req, res) => {
    try {
      const addons = await storage.getAllMenuAddons();
      res.json(addons);
    } catch (error) {
      console.error("Error fetching menu addons:", error);
      res.status(500).json({ message: "Failed to fetch menu addons" });
    }
  });

  // Category filter route MUST come before :id route to avoid shadowing
  app.get("/api/menu-addons/category/:categoryId", async (req, res) => {
    try {
      const { categoryId } = req.params;
      const addons = await storage.getAddonsByCategory(categoryId);
      res.json(addons);
    } catch (error) {
      console.error("Error fetching addons by category:", error);
      res.status(500).json({ message: "Failed to fetch addons by category" });
    }
  });

  app.get("/api/menu-addons/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const addon = await storage.getMenuAddon(id);
      
      if (!addon) {
        return res.status(404).json({ message: "Add-on not found" });
      }
      
      res.json(addon);
    } catch (error) {
      console.error("Error fetching menu addon:", error);
      res.status(500).json({ message: "Failed to fetch menu addon" });
    }
  });

  app.post("/api/menu-addons", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const addonData = insertMenuAddonSchema.parse(req.body);
      const addon = await storage.createMenuAddon(addonData);
      res.status(201).json(addon);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid addon data", errors: error.errors });
      }
      console.error("Error creating menu addon:", error);
      res.status(500).json({ message: "Failed to create menu addon" });
    }
  });

  app.put("/api/menu-addons/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertMenuAddonSchema.partial().parse(req.body);
      
      const addon = await storage.updateMenuAddon(id, updateData);
      
      if (!addon) {
        return res.status(404).json({ message: "Add-on not found" });
      }
      
      res.json(addon);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid addon data", errors: error.errors });
      }
      console.error("Error updating menu addon:", error);
      res.status(500).json({ message: "Failed to update menu addon" });
    }
  });

  app.delete("/api/menu-addons/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteMenuAddon(id);
      
      if (!success) {
        return res.status(404).json({ message: "Add-on not found" });
      }
      
      res.json({ message: "Add-on deleted successfully" });
    } catch (error) {
      console.error("Error deleting menu addon:", error);
      res.status(500).json({ message: "Failed to delete menu addon" });
    }
  });

  // Menu item endpoints
  app.get("/api/menu-items", async (req, res) => {
    try {
      const adminView = req.query.admin === 'true';
      let items;
      
      if (adminView) {
        items = await storage.getAllMenuItems();
        // Add cost and profit calculations for admin view
        for (const item of items) {
          const cost = await storage.calculateMenuItemCost(item.id);
          const price = parseFloat(item.price);
          const profit = price - cost;
          const profitMargin = price > 0 ? (profit / price) * 100 : 0;
          
          (item as any).cost = cost.toFixed(2);
          (item as any).profit = profit.toFixed(2);
          (item as any).profitMargin = profitMargin.toFixed(1);
        }
      } else {
        items = await storage.getMenuItemsForCustomer();
      }
      
      res.json(items);
    } catch (error) {
      console.error("Error fetching menu items:", error);
      res.status(500).json({ message: "Failed to fetch menu items" });
    }
  });

  // POST menu-items removed - use protected endpoint above

  app.put("/api/menu-items/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertMenuItemSchema.partial().parse(req.body);
      const item = await storage.updateMenuItem(id, updateData);
      
      if (!item) {
        return res.status(404).json({ message: "Menu item not found" });
      }
      
      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update menu item" });
    }
  });

  // Menu composition endpoints
  app.post("/api/menu-compositions", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const compositionData = insertMenuCompositionSchema.parse(req.body);
      const composition = await storage.createMenuComposition(compositionData);
      res.status(201).json(composition);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid composition data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create menu composition" });
    }
  });

  app.get("/api/menu-compositions/:menuItemId", async (req, res) => {
    try {
      const { menuItemId } = req.params;
      const compositions = await storage.getMenuCompositions(menuItemId);
      res.json(compositions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch menu compositions" });
    }
  });

  app.delete("/api/menu-compositions/:id", authenticate, authorize([], ['menu']), async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteMenuComposition(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Menu composition not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete menu composition" });
    }
  });

  // Order endpoints
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const order = await storage.getOrder(id);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      console.log("Order request received:", JSON.stringify(req.body, null, 2));
      const orderData = checkoutSchema.parse(req.body);
      console.log("Parsed order data:", JSON.stringify(orderData, null, 2));
      
      // Calculate totals
      let subtotal = 0;
      const orderItems = [];
      
      for (const item of orderData.items) {
        const menuItem = await storage.getMenuItem(item.menuItemId);
        if (!menuItem) {
          return res.status(400).json({ message: `Menu item not found: ${item.name}` });
        }
        
        const itemTotal = parseFloat(menuItem.price) * item.quantity;
        subtotal += itemTotal;
        
        orderItems.push({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: menuItem.price,
          totalPrice: itemTotal.toFixed(2),
        });
      }
      
      const insertOrder = {
        customerName: orderData.customerName,
        customerPhone: orderData.customerPhone,
        customerAddress: orderData.customerAddress,
        orderType: orderData.orderType,
        orderSource: 'messenger' as const,
        status: 'pending' as const,
        paymentMethod: orderData.paymentMethod,
        subtotal: subtotal.toFixed(2),
        total: subtotal.toFixed(2),
        notes: null,
        createdBy: null,
      };
      
      const order = await storage.createOrder(insertOrder, orderItems);
      res.status(201).json(order);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // POS order endpoint (protected - POS permission required)
  app.post("/api/pos/orders", authenticate, authorize([], ['pos']), async (req, res) => {
    try {
      const { items, orderType, customerName, paymentMethod, createdBy } = req.body;
      
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Items array is required" });
      }
      
      // Calculate totals
      let subtotal = 0;
      const orderItems = [];
      
      for (const item of items) {
        const menuItem = await storage.getMenuItem(item.menuItemId);
        if (!menuItem) {
          return res.status(400).json({ message: `Menu item not found: ${item.name}` });
        }
        
        const itemTotal = parseFloat(menuItem.price) * item.quantity;
        subtotal += itemTotal;
        
        orderItems.push({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          unitPrice: menuItem.price,
          totalPrice: itemTotal.toFixed(2),
        });
      }
      
      const insertOrder = {
        customerName: customerName || null,
        customerPhone: null,
        customerAddress: null,
        orderType: orderType || 'dine-in',
        orderSource: 'pos' as const,
        status: 'completed' as const,
        paymentMethod: paymentMethod || 'cash',
        subtotal: subtotal.toFixed(2),
        total: subtotal.toFixed(2),
        notes: null,
        createdBy: createdBy || null,
      };
      
      const order = await storage.createOrder(insertOrder, orderItems);
      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to create POS order" });
    }
  });

  // GET /api/pos/orders - Fetch POS orders
  app.get("/api/pos/orders", async (req, res) => {
    try {
      const orders = await storage.getAllOrders();
      // Filter for POS orders only
      const posOrders = orders.filter(order => order.orderSource === 'pos');
      res.json(posOrders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch POS orders" });
    }
  });

  app.put("/api/orders/:id/status", authenticate, authorize([], ['orders']), async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      const order = await storage.updateOrderStatus(id, status);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // Stock checking endpoint
  app.get("/api/menu-items/:id/availability", async (req, res) => {
    try {
      const { id } = req.params;
      const isAvailable = await storage.checkMenuItemAvailability(id);
      res.json({ available: isAvailable });
    } catch (error) {
      res.status(500).json({ message: "Failed to check availability" });
    }
  });

  // ============================================================
  // COMPREHENSIVE API ROUTES FOR ADVANCED INVENTORY MANAGEMENT
  // ============================================================

  // Recipes/Composite Items Management (CRUD)
  app.post("/api/recipes", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const recipeData = insertRecipeSchema.parse(req.body);
      const recipe = await storage.createRecipe(recipeData);
      res.status(201).json(recipe);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid recipe data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create recipe" });
    }
  });

  app.get("/api/recipes/composite/:compositeItemId", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { compositeItemId } = req.params;
      const recipes = await storage.getRecipesByCompositeItem(compositeItemId);
      res.json(recipes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch recipes" });
    }
  });

  app.put("/api/recipes/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertRecipeSchema.partial().parse(req.body);
      const recipe = await storage.updateRecipe(id, updateData);
      
      if (!recipe) {
        return res.status(404).json({ message: "Recipe not found" });
      }
      
      res.json(recipe);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update recipe" });
    }
  });

  app.delete("/api/recipes/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteRecipe(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Recipe not found" });
      }
      
      res.json({ message: "Recipe deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete recipe" });
    }
  });

  // Stock Movements Management
  app.post("/api/stock-movements", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const movementData = insertStockMovementSchema.parse(req.body);
      const movement = await storage.createStockMovement(movementData);
      res.status(201).json(movement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid movement data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create stock movement" });
    }
  });

  app.get("/api/stock-movements", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { itemId, movementType } = req.query;
      const movements = await storage.getStockMovements(
        itemId as string, 
        movementType as string
      );
      res.json(movements);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock movements" });
    }
  });

  // Assembly Management
  app.post("/api/assemblies", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const assemblyData = insertAssemblySchema.parse(req.body);
      const assembly = await storage.createAssembly(assemblyData);
      res.status(201).json(assembly);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid assembly data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create assembly" });
    }
  });

  app.get("/api/assemblies", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const assemblies = await storage.getAllAssemblies();
      res.json(assemblies);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch assemblies" });
    }
  });

  app.get("/api/assemblies/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const assembly = await storage.getAssembly(id);
      
      if (!assembly) {
        return res.status(404).json({ message: "Assembly not found" });
      }
      
      res.json(assembly);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch assembly" });
    }
  });

  app.put("/api/assemblies/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertAssemblySchema.partial().parse(req.body);
      const assembly = await storage.updateAssembly(id, updateData);
      
      if (!assembly) {
        return res.status(404).json({ message: "Assembly not found" });
      }
      
      res.json(assembly);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update assembly" });
    }
  });

  app.post("/api/assembly-components", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const componentData = insertAssemblyComponentSchema.parse(req.body);
      const component = await storage.createAssemblyComponent(componentData);
      res.status(201).json(component);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid component data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create assembly component" });
    }
  });

  app.put("/api/assembly-components/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertAssemblyComponentSchema.partial().parse(req.body);
      const component = await storage.updateAssemblyComponent(id, updateData);
      
      if (!component) {
        return res.status(404).json({ message: "Assembly component not found" });
      }
      
      res.json(component);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update assembly component" });
    }
  });

  // Purchase Orders Management
  app.post("/api/purchase-orders", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { purchaseOrder, items } = req.body;
      const poData = insertPurchaseOrderSchema.parse(purchaseOrder);
      const itemsData = z.array(insertPurchaseOrderItemSchema).parse(items);
      
      const po = await storage.createPurchaseOrder(poData, itemsData);
      res.status(201).json(po);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid purchase order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create purchase order" });
    }
  });

  app.get("/api/purchase-orders", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const purchaseOrders = await storage.getAllPurchaseOrders();
      res.json(purchaseOrders);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch purchase orders" });
    }
  });

  app.get("/api/purchase-orders/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const purchaseOrder = await storage.getPurchaseOrder(id);
      
      if (!purchaseOrder) {
        return res.status(404).json({ message: "Purchase order not found" });
      }
      
      res.json(purchaseOrder);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch purchase order" });
    }
  });

  app.put("/api/purchase-orders/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertPurchaseOrderSchema.partial().parse(req.body);
      const purchaseOrder = await storage.updatePurchaseOrder(id, updateData);
      
      if (!purchaseOrder) {
        return res.status(404).json({ message: "Purchase order not found" });
      }
      
      res.json(purchaseOrder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update purchase order" });
    }
  });

  // Receipts Management (with partial receipt support)
  app.post("/api/receipts", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { receipt, items } = req.body;
      const receiptData = insertReceiptSchema.parse(receipt);
      const itemsData = z.array(insertReceiptItemSchema).parse(items);
      
      const createdReceipt = await storage.createReceipt(receiptData, itemsData);
      res.status(201).json(createdReceipt);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid receipt data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create receipt" });
    }
  });

  app.get("/api/receipts", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const receipts = await storage.getAllReceipts();
      res.json(receipts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch receipts" });
    }
  });

  app.get("/api/receipts/:id", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const receipt = await storage.getReceipt(id);
      
      if (!receipt) {
        return res.status(404).json({ message: "Receipt not found" });
      }
      
      res.json(receipt);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch receipt" });
    }
  });

  // Expense Tracking
  app.post("/api/expenses", authenticate, authorize([], ['accounting']), async (req, res) => {
    try {
      const expenseData = insertExpenseEntrySchema.parse(req.body);
      const expense = await storage.createExpenseEntry(expenseData);
      res.status(201).json(expense);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid expense data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create expense entry" });
    }
  });

  app.get("/api/expenses", authenticate, authorize([], ['accounting']), async (req, res) => {
    try {
      const expenses = await storage.getAllExpenseEntries();
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch expenses" });
    }
  });

  app.put("/api/expenses/:id", authenticate, authorize([], ['accounting']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertExpenseEntrySchema.partial().parse(req.body);
      const expense = await storage.updateExpenseEntry(id, updateData);
      
      if (!expense) {
        return res.status(404).json({ message: "Expense entry not found" });
      }
      
      res.json(expense);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update expense entry" });
    }
  });

  // Time Tracking
  app.post("/api/time-entries", authenticate, authorize([], ['staff']), async (req, res) => {
    try {
      const timeData = insertTimeEntrySchema.parse(req.body);
      const timeEntry = await storage.createTimeEntry(timeData);
      res.status(201).json(timeEntry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid time entry data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create time entry" });
    }
  });

  app.get("/api/time-entries", authenticate, authorize([], ['staff']), async (req, res) => {
    try {
      const { userId } = req.query;
      const timeEntries = await storage.getAllTimeEntries(userId as string);
      res.json(timeEntries);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch time entries" });
    }
  });

  app.put("/api/time-entries/:id", authenticate, authorize([], ['staff']), async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertTimeEntrySchema.partial().parse(req.body);
      const timeEntry = await storage.updateTimeEntry(id, updateData);
      
      if (!timeEntry) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      
      res.json(timeEntry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update time entry" });
    }
  });

  app.post("/api/clock-in", authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const { location } = req.body;
      const timeEntry = await storage.clockIn(req.user!.id, location);
      res.status(201).json(timeEntry);
    } catch (error) {
      res.status(500).json({ message: "Failed to clock in" });
    }
  });

  app.post("/api/clock-out", authenticate, async (req: AuthenticatedRequest, res) => {
    try {
      const timeEntry = await storage.clockOut(req.user!.id);
      
      if (!timeEntry) {
        return res.status(400).json({ message: "No active time entry found" });
      }
      
      res.json(timeEntry);
    } catch (error) {
      res.status(500).json({ message: "Failed to clock out" });
    }
  });

  // Payroll Management
  app.post("/api/payroll-runs", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const payrollData = insertPayrollRunSchema.parse(req.body);
      const payrollRun = await storage.createPayrollRun(payrollData);
      res.status(201).json(payrollRun);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid payroll run data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create payroll run" });
    }
  });

  app.get("/api/payroll-runs", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const payrollRuns = await storage.getAllPayrollRuns();
      res.json(payrollRuns);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch payroll runs" });
    }
  });

  app.get("/api/payroll-runs/:id", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const { id } = req.params;
      const payrollRun = await storage.getPayrollRun(id);
      
      if (!payrollRun) {
        return res.status(404).json({ message: "Payroll run not found" });
      }
      
      res.json(payrollRun);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch payroll run" });
    }
  });

  app.post("/api/payroll-runs/:id/generate-entries", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const { id } = req.params;
      const entries = await storage.generatePayrollEntries(id);
      res.json(entries);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate payroll entries" });
    }
  });

  // System Configuration (for valuation methods, etc.)
  app.get("/api/system-config/:key", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const { key } = req.params;
      const config = await storage.getSystemConfig(key);
      
      if (!config) {
        return res.status(404).json({ message: "Configuration not found" });
      }
      
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch system configuration" });
    }
  });

  app.post("/api/system-config", authenticate, authorize(['admin'], []), async (req, res) => {
    try {
      const configData = insertSystemConfigSchema.parse(req.body);
      const config = await storage.setSystemConfig(configData);
      res.status(201).json(config);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid configuration data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to set system configuration" });
    }
  });

  // Advanced Inventory Operations
  app.get("/api/inventory/:id/with-recipes", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const item = await storage.getInventoryItemWithRecipes(id);
      
      if (!item) {
        return res.status(404).json({ message: "Inventory item not found" });
      }
      
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory item with recipes" });
    }
  });

  app.get("/api/inventory/:id/cost", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { id } = req.params;
      const cost = await storage.calculateCompositeItemCost(id);
      res.json({ itemId: id, cost: cost.toFixed(2) });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate item cost" });
    }
  });

  app.get("/api/inventory/valuation", authenticate, authorize([], ['inventory']), async (req, res) => {
    try {
      const { method = 'weighted_average' } = req.query;
      const valuation = await storage.getInventoryValuation(method as 'fifo' | 'weighted_average' | 'lifo');
      res.json(valuation);
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate inventory valuation" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertSupplierSchema, insertInventoryItemSchema, insertMenuCategorySchema, insertMenuItemSchema, insertMenuCompositionSchema, insertOrderSchema, insertOrderItemSchema, loginSchema, checkoutSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// JWT secret - require environment variable for security
const JWT_SECRET = process.env.JWT_SECRET || "merinbrew-dev-jwt-secret-2025";
if (!process.env.JWT_SECRET) {
  console.warn("WARNING: Using default JWT secret. Set JWT_SECRET environment variable in production!");
}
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
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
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
        JWT_SECRET,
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

  // POST menu-categories removed - use protected endpoint above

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

  const httpServer = createServer(app);
  return httpServer;
}

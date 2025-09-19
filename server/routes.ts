import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertSupplierSchema, insertInventoryItemSchema, insertMenuCategorySchema, insertMenuItemSchema, insertMenuCompositionSchema, insertOrderSchema, insertOrderItemSchema, loginSchema, checkoutSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication endpoints
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(username);
      if (!user || user.password !== password || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // In production, use proper JWT tokens
      res.json({ 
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

  // User management endpoints
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users.map(user => ({ ...user, password: undefined })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json({ ...user, password: undefined });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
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

  // Supplier endpoints
  app.get("/api/suppliers", async (req, res) => {
    try {
      const suppliers = await storage.getAllSuppliers();
      res.json(suppliers);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch suppliers" });
    }
  });

  app.post("/api/suppliers", async (req, res) => {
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

  // Inventory endpoints
  app.get("/api/inventory", async (req, res) => {
    try {
      const items = await storage.getAllInventoryItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch inventory items" });
    }
  });

  app.post("/api/inventory", async (req, res) => {
    try {
      const itemData = insertInventoryItemSchema.parse(req.body);
      const item = await storage.createInventoryItem(itemData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid inventory item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create inventory item" });
    }
  });

  app.put("/api/inventory/:id", async (req, res) => {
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

  app.post("/api/menu-categories", async (req, res) => {
    try {
      const categoryData = insertMenuCategorySchema.parse(req.body);
      const category = await storage.createMenuCategory(categoryData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid category data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create menu category" });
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

  app.post("/api/menu-items", async (req, res) => {
    try {
      const itemData = insertMenuItemSchema.parse(req.body);
      const item = await storage.createMenuItem(itemData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid menu item data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create menu item" });
    }
  });

  app.put("/api/menu-items/:id", async (req, res) => {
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
  app.post("/api/menu-compositions", async (req, res) => {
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

  app.delete("/api/menu-compositions/:id", async (req, res) => {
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

  // POS order endpoint
  app.post("/api/pos/orders", async (req, res) => {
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

  app.put("/api/orders/:id/status", async (req, res) => {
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

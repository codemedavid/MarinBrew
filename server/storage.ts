import { 
  type User, 
  type InsertUser,
  type Supplier,
  type InsertSupplier,
  type InventoryItem,
  type InsertInventoryItem,
  type InventoryItemWithSupplier,
  type MenuCategory,
  type InsertMenuCategory,
  type MenuItem,
  type InsertMenuItem,
  type MenuItemWithCategory,
  type MenuComposition,
  type InsertMenuComposition,
  type Order,
  type InsertOrder,
  type OrderWithItems,
  type OrderItem,
  type InsertOrderItem,
  users,
  suppliers,
  inventoryItems,
  menuCategories,
  menuItems,
  menuCompositions,
  orders,
  orderItems
} from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, desc, sql, and } from "drizzle-orm";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcrypt";

export interface IStorage {
  // User management
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  
  // Supplier management
  getAllSuppliers(): Promise<Supplier[]>;
  getSupplier(id: string): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: string, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  
  // Inventory management
  getAllInventoryItems(): Promise<InventoryItemWithSupplier[]>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: string, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined>;
  updateInventoryStock(id: string, newStock: number): Promise<InventoryItem | undefined>;
  
  // Menu category management
  getAllMenuCategories(): Promise<MenuCategory[]>;
  createMenuCategory(category: InsertMenuCategory): Promise<MenuCategory>;
  
  // Menu item management
  getAllMenuItems(): Promise<MenuItemWithCategory[]>;
  getMenuItemsForCustomer(): Promise<MenuItemWithCategory[]>; // Only available items
  getMenuItem(id: string): Promise<MenuItem | undefined>;
  createMenuItem(item: InsertMenuItem): Promise<MenuItem>;
  updateMenuItem(id: string, item: Partial<InsertMenuItem>): Promise<MenuItem | undefined>;
  
  // Menu composition management
  createMenuComposition(composition: InsertMenuComposition): Promise<MenuComposition>;
  getMenuCompositions(menuItemId: string): Promise<MenuComposition[]>;
  deleteMenuComposition(id: string): Promise<boolean>;
  
  // Order management
  getAllOrders(): Promise<OrderWithItems[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder, items: InsertOrderItem[]): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  
  // Stock checking
  checkMenuItemAvailability(menuItemId: string): Promise<boolean>;
  calculateMenuItemCost(menuItemId: string): Promise<number>;
}

// Database connection with SSL configuration
const neonSql = neon(process.env.DATABASE_URL!, {
  fetchConnectionCache: true,
  pipelineConnect: false
});
const db = drizzle(neonSql);

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select({
      id: users.id,
      username: users.username,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      permissions: users.permissions,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    }).from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0]; // Keep password for authentication purposes
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // Hash password before storing
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(insertUser.password, saltRounds);
    
    const userWithHashedPassword = {
      ...insertUser,
      password: hashedPassword
    };
    
    const result = await db.insert(users).values(userWithHashedPassword).returning();
    
    // Never return password in response
    const { password, ...userWithoutPassword } = result[0];
    return userWithoutPassword as User;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined> {
    let dataToUpdate = { ...updateData };
    
    // Hash password if it's being updated
    if (updateData.password) {
      const saltRounds = 12;
      dataToUpdate.password = await bcrypt.hash(updateData.password, saltRounds);
    }
    
    const result = await db.update(users).set(dataToUpdate).where(eq(users.id, id)).returning({
      id: users.id,
      username: users.username,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      permissions: users.permissions,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    });
    
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select({
      id: users.id,
      username: users.username,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      permissions: users.permissions,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    }).from(users);
  }

  // Supplier methods
  async getAllSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers).where(eq(suppliers.isActive, true));
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    const result = await db.select().from(suppliers).where(eq(suppliers.id, id)).limit(1);
    return result[0];
  }

  async createSupplier(insertSupplier: InsertSupplier): Promise<Supplier> {
    const result = await db.insert(suppliers).values(insertSupplier).returning();
    return result[0];
  }

  async updateSupplier(id: string, updateData: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const result = await db.update(suppliers).set(updateData).where(eq(suppliers.id, id)).returning();
    return result[0];
  }

  // Inventory methods
  async getAllInventoryItems(): Promise<InventoryItemWithSupplier[]> {
    const result = await db
      .select({
        id: inventoryItems.id,
        name: inventoryItems.name,
        unit: inventoryItems.unit,
        currentStock: inventoryItems.currentStock,
        minimumStock: inventoryItems.minimumStock,
        costPerUnit: inventoryItems.costPerUnit,
        supplierId: inventoryItems.supplierId,
        isActive: inventoryItems.isActive,
        supplier: suppliers
      })
      .from(inventoryItems)
      .leftJoin(suppliers, eq(inventoryItems.supplierId, suppliers.id))
      .where(eq(inventoryItems.isActive, true));
    
    return result;
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    const result = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id)).limit(1);
    return result[0];
  }

  async createInventoryItem(insertItem: InsertInventoryItem): Promise<InventoryItem> {
    const result = await db.insert(inventoryItems).values(insertItem).returning();
    return result[0];
  }

  async updateInventoryItem(id: string, updateData: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined> {
    const result = await db.update(inventoryItems).set(updateData).where(eq(inventoryItems.id, id)).returning();
    return result[0];
  }

  async updateInventoryStock(id: string, newStock: number): Promise<InventoryItem | undefined> {
    const result = await db.update(inventoryItems)
      .set({ currentStock: newStock.toString() })
      .where(eq(inventoryItems.id, id))
      .returning();
    return result[0];
  }

  // Menu category methods
  async getAllMenuCategories(): Promise<MenuCategory[]> {
    return await db.select().from(menuCategories)
      .where(eq(menuCategories.isActive, true))
      .orderBy(menuCategories.displayOrder);
  }

  async createMenuCategory(insertCategory: InsertMenuCategory): Promise<MenuCategory> {
    const result = await db.insert(menuCategories).values(insertCategory).returning();
    return result[0];
  }

  // Menu item methods
  async getAllMenuItems(): Promise<MenuItemWithCategory[]> {
    const result = await db
      .select({
        id: menuItems.id,
        name: menuItems.name,
        description: menuItems.description,
        price: menuItems.price,
        categoryId: menuItems.categoryId,
        imageUrl: menuItems.imageUrl,
        isAvailable: menuItems.isAvailable,
        isActive: menuItems.isActive,
        displayOrder: menuItems.displayOrder,
        category: menuCategories
      })
      .from(menuItems)
      .leftJoin(menuCategories, eq(menuItems.categoryId, menuCategories.id))
      .where(eq(menuItems.isActive, true))
      .orderBy(menuItems.displayOrder);

    // Get compositions for each menu item
    const enrichedItems = await Promise.all(
      result.map(async (item) => {
        const compositions = await db
          .select({
            id: menuCompositions.id,
            menuItemId: menuCompositions.menuItemId,
            inventoryItemId: menuCompositions.inventoryItemId,
            quantityRequired: menuCompositions.quantityRequired,
            inventoryItem: inventoryItems
          })
          .from(menuCompositions)
          .leftJoin(inventoryItems, eq(menuCompositions.inventoryItemId, inventoryItems.id))
          .where(eq(menuCompositions.menuItemId, item.id));

        return {
          ...item,
          compositions
        };
      })
    );

    return enrichedItems;
  }

  async getMenuItemsForCustomer(): Promise<MenuItemWithCategory[]> {
    const allItems = await this.getAllMenuItems();
    const availableItems = [];

    for (const item of allItems) {
      const isAvailable = await this.checkMenuItemAvailability(item.id);
      if (isAvailable) {
        availableItems.push(item);
      }
    }

    return availableItems;
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    const result = await db.select().from(menuItems).where(eq(menuItems.id, id)).limit(1);
    return result[0];
  }

  async createMenuItem(insertItem: InsertMenuItem): Promise<MenuItem> {
    const result = await db.insert(menuItems).values(insertItem).returning();
    return result[0];
  }

  async updateMenuItem(id: string, updateData: Partial<InsertMenuItem>): Promise<MenuItem | undefined> {
    const result = await db.update(menuItems).set(updateData).where(eq(menuItems.id, id)).returning();
    return result[0];
  }

  // Menu composition methods
  async createMenuComposition(insertComposition: InsertMenuComposition): Promise<MenuComposition> {
    const result = await db.insert(menuCompositions).values(insertComposition).returning();
    return result[0];
  }

  async getMenuCompositions(menuItemId: string): Promise<MenuComposition[]> {
    return await db.select().from(menuCompositions).where(eq(menuCompositions.menuItemId, menuItemId));
  }

  async deleteMenuComposition(id: string): Promise<boolean> {
    const result = await db.delete(menuCompositions).where(eq(menuCompositions.id, id));
    return result.rowCount! > 0;
  }

  // Order methods
  async getAllOrders(): Promise<OrderWithItems[]> {
    const ordersResult = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        customerAddress: orders.customerAddress,
        orderType: orders.orderType,
        orderSource: orders.orderSource,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        subtotal: orders.subtotal,
        total: orders.total,
        notes: orders.notes,
        createdBy: orders.createdBy,
        createdAt: orders.createdAt,
        updatedAt: orders.updatedAt,
        createdByUser: users
      })
      .from(orders)
      .leftJoin(users, eq(orders.createdBy, users.id))
      .orderBy(desc(orders.createdAt));

    const enrichedOrders = await Promise.all(
      ordersResult.map(async (order) => {
        const items = await db
          .select({
            id: orderItems.id,
            orderId: orderItems.orderId,
            menuItemId: orderItems.menuItemId,
            quantity: orderItems.quantity,
            unitPrice: orderItems.unitPrice,
            totalPrice: orderItems.totalPrice,
            menuItem: menuItems
          })
          .from(orderItems)
          .leftJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
          .where(eq(orderItems.orderId, order.id));

        return {
          ...order,
          items
        };
      })
    );

    return enrichedOrders;
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const result = await this.getAllOrders();
    return result.find(order => order.id === id);
  }

  async createOrder(insertOrder: InsertOrder, items: InsertOrderItem[]): Promise<Order> {
    // Pre-validate inventory availability if this is a POS order
    if (insertOrder.orderSource === 'pos') {
      const inventoryRequirements = new Map<string, number>();
      
      // Calculate total required quantities per inventory item
      for (const orderItem of items) {
        const compositions = await this.getMenuCompositions(orderItem.menuItemId);
        for (const composition of compositions) {
          const currentRequired = inventoryRequirements.get(composition.inventoryItemId) || 0;
          const additionalRequired = parseFloat(composition.quantityRequired) * orderItem.quantity;
          inventoryRequirements.set(composition.inventoryItemId, currentRequired + additionalRequired);
        }
      }
      
      // Check if we have sufficient stock for all items
      for (const [inventoryItemId, requiredQuantity] of inventoryRequirements) {
        const inventoryItem = await this.getInventoryItem(inventoryItemId);
        if (!inventoryItem || !inventoryItem.isActive) {
          throw new Error(`Inventory item ${inventoryItemId} not found or inactive`);
        }
        
        const currentStock = parseFloat(inventoryItem.currentStock);
        if (currentStock < requiredQuantity) {
          throw new Error(`Insufficient stock for ${inventoryItem.name}. Required: ${requiredQuantity}, Available: ${currentStock}`);
        }
      }
    }

    // Generate unique order number using timestamp + random component
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 5);
    const orderNumber = `#${timestamp}${random}`.toUpperCase();

    const orderData = {
      ...insertOrder,
      orderNumber
    };

    try {
      // Start transaction-like operation
      const result = await db.insert(orders).values(orderData).returning();
      const order = result[0];

      try {
        // Create order items
        const orderItemsWithOrderId = items.map(item => ({
          ...item,
          orderId: order.id
        }));

        await db.insert(orderItems).values(orderItemsWithOrderId);

        // Update inventory stock if order is for POS
        if (insertOrder.orderSource === 'pos') {
          try {
            await this.deductInventoryStock(items);
          } catch (inventoryError) {
            // Clean up order items if inventory deduction fails
            await db.delete(orderItems).where(eq(orderItems.orderId, order.id));
            throw inventoryError;
          }
        }

        return order;
      } catch (error) {
        // Compensating delete if order items or inventory update fails
        try {
          await db.delete(orderItems).where(eq(orderItems.orderId, order.id));
        } catch (cleanupError) {
          // If cleanup fails, log but don't mask original error
          console.error('Failed to cleanup order items:', cleanupError);
        }
        await db.delete(orders).where(eq(orders.id, order.id));
        throw error;
      }
    } catch (error) {
      throw new Error(`Failed to create order: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const result = await db.update(orders)
      .set({ 
        status: status as any,
        updatedAt: new Date()
      })
      .where(eq(orders.id, id))
      .returning();
    return result[0];
  }

  // Stock management
  async checkMenuItemAvailability(menuItemId: string): Promise<boolean> {
    const compositions = await this.getMenuCompositions(menuItemId);
    
    for (const composition of compositions) {
      const inventoryItem = await this.getInventoryItem(composition.inventoryItemId);
      if (!inventoryItem || !inventoryItem.isActive) return false;
      
      const currentStock = parseFloat(inventoryItem.currentStock);
      const requiredQuantity = parseFloat(composition.quantityRequired);
      
      if (currentStock < requiredQuantity) return false;
    }
    
    return true;
  }

  async calculateMenuItemCost(menuItemId: string): Promise<number> {
    const compositions = await this.getMenuCompositions(menuItemId);
    let totalCost = 0;
    
    for (const composition of compositions) {
      const inventoryItem = await this.getInventoryItem(composition.inventoryItemId);
      if (inventoryItem) {
        const costPerUnit = parseFloat(inventoryItem.costPerUnit);
        const quantityRequired = parseFloat(composition.quantityRequired);
        totalCost += costPerUnit * quantityRequired;
      }
    }
    
    return totalCost;
  }

  private async deductInventoryStock(items: InsertOrderItem[]): Promise<void> {
    for (const orderItem of items) {
      const compositions = await this.getMenuCompositions(orderItem.menuItemId);
      
      for (const composition of compositions) {
        const requiredQuantity = parseFloat(composition.quantityRequired) * orderItem.quantity;
        
        // Use atomic conditional update to prevent overselling
        const result = await db.update(inventoryItems)
          .set({ 
            currentStock: sql`GREATEST(0, CAST(current_stock AS DECIMAL) - ${requiredQuantity})::TEXT`
          })
          .where(
            and(
              eq(inventoryItems.id, composition.inventoryItemId),
              sql`CAST(current_stock AS DECIMAL) >= ${requiredQuantity}`
            )
          )
          .returning();
          
        if (result.length === 0) {
          throw new Error(`Insufficient stock for inventory item ${composition.inventoryItemId}. Required: ${requiredQuantity}`);
        }
      }
    }
  }
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private suppliers: Map<string, Supplier> = new Map();
  private inventoryItems: Map<string, InventoryItem> = new Map();
  private menuCategories: Map<string, MenuCategory> = new Map();
  private menuItems: Map<string, MenuItem> = new Map();
  private menuCompositions: Map<string, MenuComposition> = new Map();
  private orders: Map<string, Order> = new Map();
  private orderItems: Map<string, OrderItem> = new Map();
  private orderCounter = 1;

  constructor() {
    this.initializeData();
  }

  private async initializeData() {
    // Create default admin user with hashed password
    const adminId = randomUUID();
    const hashedPassword = await bcrypt.hash("admin123", 10);
    this.users.set(adminId, {
      id: adminId,
      username: "admin",
      password: hashedPassword,
      fullName: "Administrator",
      email: "admin@merinbrew.com",
      role: "admin",
      permissions: ["pos", "orders", "menu", "inventory", "staff"],
      isActive: true,
      createdAt: new Date(),
    });

    // Create sample staff user
    const staffId = randomUUID();
    const staffPassword = await bcrypt.hash("staff123", 10);
    this.users.set(staffId, {
      id: staffId,
      username: "cashier",
      password: staffPassword,
      fullName: "Cashier Staff",
      email: "cashier@merinbrew.com",
      role: "cashier",
      permissions: ["pos", "orders"],
      isActive: true,
      createdAt: new Date(),
    });

    // Create suppliers
    const supplier1Id = randomUUID();
    this.suppliers.set(supplier1Id, {
      id: supplier1Id,
      name: "Premium Coffee Co.",
      contactPerson: "Juan Dela Cruz",
      phone: "+63 917 123 4567",
      email: "supplier@premiumcoffee.com",
      address: "Makati City, Metro Manila",
      isActive: true,
    });

    const supplier2Id = randomUUID();
    this.suppliers.set(supplier2Id, {
      id: supplier2Id,
      name: "Fresh Dairy Supply",
      contactPerson: "Maria Santos",
      phone: "+63 918 765 4321",
      email: "contact@freshdairy.com",
      address: "Quezon City, Metro Manila",
      isActive: true,
    });

    // Create inventory items
    const coffeeBeansId = randomUUID();
    this.inventoryItems.set(coffeeBeansId, {
      id: coffeeBeansId,
      name: "Coffee Beans",
      unit: "kg",
      currentStock: "15.00",
      minimumStock: "5.00",
      costPerUnit: "450.00",
      supplierId: supplier1Id,
      isActive: true,
    });
    console.log(`[INVENTORY DEBUG] Created Coffee Beans with ID: ${coffeeBeansId}`);

    const milkId = randomUUID();
    this.inventoryItems.set(milkId, {
      id: milkId,
      name: "Fresh Milk",
      unit: "L",
      currentStock: "8.00",
      minimumStock: "5.00",
      costPerUnit: "65.00",
      supplierId: supplier2Id,
      isActive: true,
    });

    const caramelSyrupId = randomUUID();
    this.inventoryItems.set(caramelSyrupId, {
      id: caramelSyrupId,
      name: "Caramel Syrup",
      unit: "L",
      currentStock: "0.00", // Out of stock
      minimumStock: "2.00",
      costPerUnit: "280.00",
      supplierId: supplier1Id,
      isActive: true,
    });

    // Create menu categories
    const coffeeCategory = randomUUID();
    this.menuCategories.set(coffeeCategory, {
      id: coffeeCategory,
      name: "Coffee",
      displayOrder: 1,
      isActive: true,
    });

    const pastriesCategory = randomUUID();
    this.menuCategories.set(pastriesCategory, {
      id: pastriesCategory,
      name: "Pastries",
      displayOrder: 2,
      isActive: true,
    });

    // Create menu items
    const cappuccinoId = randomUUID();
    this.menuItems.set(cappuccinoId, {
      id: cappuccinoId,
      name: "Cappuccino",
      description: "Rich espresso with steamed milk and velvety foam",
      price: "120.00",
      categoryId: coffeeCategory,
      imageUrl: "https://images.unsplash.com/photo-1572442388796-11668a67e53d",
      isAvailable: true,
      isActive: true,
      displayOrder: 1,
    });

    const americanoId = randomUUID();
    this.menuItems.set(americanoId, {
      id: americanoId,
      name: "Americano",
      description: "Bold espresso shots with hot water for a clean taste",
      price: "95.00",
      categoryId: coffeeCategory,
      imageUrl: "https://images.unsplash.com/photo-1509785307050-d4066910ec1e",
      isAvailable: true,
      isActive: true,
      displayOrder: 2,
    });

    const caramelMacchiatoId = randomUUID();
    this.menuItems.set(caramelMacchiatoId, {
      id: caramelMacchiatoId,
      name: "Caramel Macchiato",
      description: "Sweet caramel with espresso and steamed milk",
      price: "145.00",
      categoryId: coffeeCategory,
      imageUrl: "https://images.unsplash.com/photo-1541167760496-1628856ab772",
      isAvailable: false, // Out of stock due to caramel syrup
      isActive: true,
      displayOrder: 3,
    });

    // Create menu compositions
    const cappuccinoComposition1 = randomUUID();
    this.menuCompositions.set(cappuccinoComposition1, {
      id: cappuccinoComposition1,
      menuItemId: cappuccinoId,
      inventoryItemId: coffeeBeansId,
      quantityRequired: "0.025", // 25g coffee beans
    });

    const cappuccinoComposition2 = randomUUID();
    this.menuCompositions.set(cappuccinoComposition2, {
      id: cappuccinoComposition2,
      menuItemId: cappuccinoId,
      inventoryItemId: milkId,
      quantityRequired: "0.15", // 150ml milk
    });

    const caramelComposition = randomUUID();
    this.menuCompositions.set(caramelComposition, {
      id: caramelComposition,
      menuItemId: caramelMacchiatoId,
      inventoryItemId: caramelSyrupId,
      quantityRequired: "0.02", // 20ml caramel syrup
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    
    // Hash password before storing
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    
    const user: User = {
      ...insertUser,
      id,
      password: hashedPassword,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    let dataToUpdate = { ...updateData };
    
    // Hash password if it's being updated
    if (updateData.password) {
      const saltRounds = 10;
      dataToUpdate.password = await bcrypt.hash(updateData.password, saltRounds);
    }
    
    const updatedUser = { ...user, ...dataToUpdate };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Supplier methods
  async getAllSuppliers(): Promise<Supplier[]> {
    return Array.from(this.suppliers.values()).filter(s => s.isActive);
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    return this.suppliers.get(id);
  }

  async createSupplier(insertSupplier: InsertSupplier): Promise<Supplier> {
    const id = randomUUID();
    const supplier: Supplier = { ...insertSupplier, id };
    this.suppliers.set(id, supplier);
    return supplier;
  }

  async updateSupplier(id: string, updateData: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const supplier = this.suppliers.get(id);
    if (!supplier) return undefined;
    
    const updatedSupplier = { ...supplier, ...updateData };
    this.suppliers.set(id, updatedSupplier);
    return updatedSupplier;
  }

  // Inventory methods
  async getAllInventoryItems(): Promise<InventoryItemWithSupplier[]> {
    const items = Array.from(this.inventoryItems.values())
      .filter(item => item.isActive);
    
    console.log(`[INVENTORY DEBUG] getAllInventoryItems returning ${items.length} items:`);
    items.forEach(item => {
      console.log(`  - ${item.name} (ID: ${item.id.substring(0, 8)}..., Stock: ${item.currentStock})`);
    });
    
    return items.map(item => ({
        ...item,
        supplier: item.supplierId ? this.suppliers.get(item.supplierId) || null : null,
      }));
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    return this.inventoryItems.get(id);
  }

  async createInventoryItem(insertItem: InsertInventoryItem): Promise<InventoryItem> {
    const id = randomUUID();
    const item: InventoryItem = { ...insertItem, id };
    this.inventoryItems.set(id, item);
    return item;
  }

  async updateInventoryItem(id: string, updateData: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined> {
    const item = this.inventoryItems.get(id);
    if (!item) {
      console.log(`[INVENTORY DEBUG] updateInventoryItem: Item with ID ${id} not found`);
      return undefined;
    }
    
    console.log(`[INVENTORY DEBUG] updateInventoryItem: Updating ${item.name} (ID: ${id.substring(0, 8)}...)`);
    console.log(`  Before: Stock ${item.currentStock}, Min: ${item.minimumStock}`);
    
    const updatedItem = { ...item, ...updateData };
    this.inventoryItems.set(id, updatedItem);
    
    console.log(`  After: Stock ${updatedItem.currentStock}, Min: ${updatedItem.minimumStock}`);
    return updatedItem;
  }

  async updateInventoryStock(id: string, newStock: number): Promise<InventoryItem | undefined> {
    const item = this.inventoryItems.get(id);
    if (!item) return undefined;
    
    const updatedItem = { ...item, currentStock: newStock.toString() };
    this.inventoryItems.set(id, updatedItem);
    return updatedItem;
  }

  // Menu category methods
  async getAllMenuCategories(): Promise<MenuCategory[]> {
    return Array.from(this.menuCategories.values())
      .filter(cat => cat.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async createMenuCategory(insertCategory: InsertMenuCategory): Promise<MenuCategory> {
    const id = randomUUID();
    const category: MenuCategory = { ...insertCategory, id };
    this.menuCategories.set(id, category);
    return category;
  }

  // Menu item methods
  async getAllMenuItems(): Promise<MenuItemWithCategory[]> {
    return Array.from(this.menuItems.values())
      .filter(item => item.isActive)
      .map(item => this.enrichMenuItem(item))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async getMenuItemsForCustomer(): Promise<MenuItemWithCategory[]> {
    const allItems = await this.getAllMenuItems();
    const availableItems = [];

    for (const item of allItems) {
      const isAvailable = await this.checkMenuItemAvailability(item.id);
      if (isAvailable) {
        availableItems.push(item);
      }
    }

    return availableItems;
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    return this.menuItems.get(id);
  }

  async createMenuItem(insertItem: InsertMenuItem): Promise<MenuItem> {
    const id = randomUUID();
    const item: MenuItem = { ...insertItem, id };
    this.menuItems.set(id, item);
    return item;
  }

  async updateMenuItem(id: string, updateData: Partial<InsertMenuItem>): Promise<MenuItem | undefined> {
    const item = this.menuItems.get(id);
    if (!item) return undefined;
    
    const updatedItem = { ...item, ...updateData };
    this.menuItems.set(id, updatedItem);
    return updatedItem;
  }

  private enrichMenuItem(item: MenuItem): MenuItemWithCategory {
    const category = item.categoryId ? this.menuCategories.get(item.categoryId) || null : null;
    const compositions = Array.from(this.menuCompositions.values())
      .filter(comp => comp.menuItemId === item.id)
      .map(comp => ({
        ...comp,
        inventoryItem: this.inventoryItems.get(comp.inventoryItemId)!,
      }));

    return {
      ...item,
      category,
      compositions,
    };
  }

  // Menu composition methods
  async createMenuComposition(insertComposition: InsertMenuComposition): Promise<MenuComposition> {
    const id = randomUUID();
    const composition: MenuComposition = { ...insertComposition, id };
    this.menuCompositions.set(id, composition);
    return composition;
  }

  async getMenuCompositions(menuItemId: string): Promise<MenuComposition[]> {
    return Array.from(this.menuCompositions.values())
      .filter(comp => comp.menuItemId === menuItemId);
  }

  async deleteMenuComposition(id: string): Promise<boolean> {
    return this.menuCompositions.delete(id);
  }

  // Order methods
  async getAllOrders(): Promise<OrderWithItems[]> {
    return Array.from(this.orders.values())
      .map(order => this.enrichOrder(order))
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const order = this.orders.get(id);
    return order ? this.enrichOrder(order) : undefined;
  }

  async createOrder(insertOrder: InsertOrder, items: InsertOrderItem[]): Promise<Order> {
    const id = randomUUID();
    const orderNumber = `#${this.orderCounter.toString().padStart(3, '0')}`;
    this.orderCounter++;

    const order: Order = {
      ...insertOrder,
      id,
      orderNumber,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.orders.set(id, order);

    // Create order items
    items.forEach(insertItem => {
      const itemId = randomUUID();
      const orderItem: OrderItem = {
        ...insertItem,
        id: itemId,
        orderId: id,
      };
      this.orderItems.set(itemId, orderItem);
    });

    // Update inventory stock if order is for POS
    if (insertOrder.orderSource === 'pos') {
      await this.deductInventoryStock(items);
    }

    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    
    const updatedOrder = { 
      ...order, 
      status: status as any,
      updatedAt: new Date(),
    };
    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  private enrichOrder(order: Order): OrderWithItems {
    const items = Array.from(this.orderItems.values())
      .filter(item => item.orderId === order.id)
      .map(item => ({
        ...item,
        menuItem: this.menuItems.get(item.menuItemId)!,
      }));

    const createdByUser = order.createdBy ? this.users.get(order.createdBy) || null : null;

    return {
      ...order,
      items,
      createdByUser,
    };
  }

  // Stock management
  async checkMenuItemAvailability(menuItemId: string): Promise<boolean> {
    const compositions = await this.getMenuCompositions(menuItemId);
    
    for (const composition of compositions) {
      const inventoryItem = this.inventoryItems.get(composition.inventoryItemId);
      if (!inventoryItem || !inventoryItem.isActive) return false;
      
      const currentStock = parseFloat(inventoryItem.currentStock);
      const requiredQuantity = parseFloat(composition.quantityRequired);
      
      if (currentStock < requiredQuantity) return false;
    }
    
    return true;
  }

  async calculateMenuItemCost(menuItemId: string): Promise<number> {
    const compositions = await this.getMenuCompositions(menuItemId);
    let totalCost = 0;
    
    for (const composition of compositions) {
      const inventoryItem = this.inventoryItems.get(composition.inventoryItemId);
      if (inventoryItem) {
        const costPerUnit = parseFloat(inventoryItem.costPerUnit);
        const quantityRequired = parseFloat(composition.quantityRequired);
        totalCost += costPerUnit * quantityRequired;
      }
    }
    
    return totalCost;
  }

  private async deductInventoryStock(items: InsertOrderItem[]): Promise<void> {
    for (const orderItem of items) {
      const compositions = await this.getMenuCompositions(orderItem.menuItemId);
      
      for (const composition of compositions) {
        const inventoryItem = this.inventoryItems.get(composition.inventoryItemId);
        if (inventoryItem) {
          const currentStock = parseFloat(inventoryItem.currentStock);
          const requiredQuantity = parseFloat(composition.quantityRequired) * orderItem.quantity;
          const newStock = Math.max(0, currentStock - requiredQuantity);
          
          await this.updateInventoryStock(composition.inventoryItemId, newStock);
        }
      }
    }
  }
}

export const storage = new MemStorage();

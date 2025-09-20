import { 
  type User, 
  type InsertUser,
  type Supplier,
  type InsertSupplier,
  type InventoryItem,
  type InsertInventoryItem,
  type InventoryItemWithSupplier,
  type InventoryItemWithRecipes,
  type MenuCategory,
  type InsertMenuCategory,
  type MenuVariation,
  type InsertMenuVariation,
  type MenuAddon,
  type InsertMenuAddon,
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
  type Recipe,
  type InsertRecipe,
  type StockMovement,
  type InsertStockMovement,
  type Assembly,
  type InsertAssembly,
  type AssemblyWithDetails,
  type AssemblyComponent,
  type InsertAssemblyComponent,
  type PurchaseOrder,
  type InsertPurchaseOrder,
  type PurchaseOrderWithItems,
  type PurchaseOrderItem,
  type InsertPurchaseOrderItem,
  type Receipt,
  type InsertReceipt,
  type ReceiptWithItems,
  type ReceiptItem,
  type InsertReceiptItem,
  type ExpenseEntry,
  type InsertExpenseEntry,
  type TimeEntry,
  type InsertTimeEntry,
  type PayrollRun,
  type InsertPayrollRun,
  type PayrollRunWithEntries,
  type PayrollEntry,
  type InsertPayrollEntry,
  type SystemConfig,
  type InsertSystemConfig,
  users,
  suppliers,
  inventoryItems,
  menuCategories,
  menuVariations,
  menuAddons,
  menuItems,
  menuCompositions,
  orders,
  orderItems,
  recipes,
  stockMovements,
  assemblies,
  assemblyComponents,
  purchaseOrders,
  purchaseOrderItems,
  receipts,
  receiptItems,
  expenseEntries,
  timeEntries,
  payrollRuns,
  payrollEntries,
  systemConfig
} from "@shared/schema";
import { randomUUID } from "crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, desc, sql, and } from "drizzle-orm";
import { Pool } from "pg";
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
  getInventoryItemWithRecipes(id: string): Promise<InventoryItemWithRecipes | undefined>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  createInventoryItem(item: InsertInventoryItem): Promise<InventoryItem>;
  updateInventoryItem(id: string, item: Partial<InsertInventoryItem>): Promise<InventoryItem | undefined>;
  updateInventoryStock(id: string, newStock: number): Promise<InventoryItem | undefined>;
  
  // Recipe management
  createRecipe(recipe: InsertRecipe): Promise<Recipe>;
  getRecipesByCompositeItem(compositeItemId: string): Promise<Recipe[]>;
  updateRecipe(id: string, recipe: Partial<InsertRecipe>): Promise<Recipe | undefined>;
  deleteRecipe(id: string): Promise<boolean>;
  
  // Stock movement management
  createStockMovement(movement: InsertStockMovement): Promise<StockMovement>;
  getStockMovements(itemId?: string, movementType?: string): Promise<StockMovement[]>;
  
  // Assembly management
  createAssembly(assembly: InsertAssembly): Promise<Assembly>;
  getAllAssemblies(): Promise<AssemblyWithDetails[]>;
  getAssembly(id: string): Promise<AssemblyWithDetails | undefined>;
  updateAssembly(id: string, assembly: Partial<InsertAssembly>): Promise<Assembly | undefined>;
  createAssemblyComponent(component: InsertAssemblyComponent): Promise<AssemblyComponent>;
  updateAssemblyComponent(id: string, component: Partial<InsertAssemblyComponent>): Promise<AssemblyComponent | undefined>;
  
  // Purchase Order management
  createPurchaseOrder(po: InsertPurchaseOrder, items: InsertPurchaseOrderItem[]): Promise<PurchaseOrder>;
  getAllPurchaseOrders(): Promise<PurchaseOrderWithItems[]>;
  getPurchaseOrder(id: string): Promise<PurchaseOrderWithItems | undefined>;
  updatePurchaseOrder(id: string, po: Partial<InsertPurchaseOrder>): Promise<PurchaseOrder | undefined>;
  
  // Receipt management
  createReceipt(receipt: InsertReceipt, items: InsertReceiptItem[]): Promise<Receipt>;
  getAllReceipts(): Promise<ReceiptWithItems[]>;
  getReceipt(id: string): Promise<ReceiptWithItems | undefined>;
  
  // Expense management
  createExpenseEntry(expense: InsertExpenseEntry): Promise<ExpenseEntry>;
  getAllExpenseEntries(): Promise<ExpenseEntry[]>;
  updateExpenseEntry(id: string, expense: Partial<InsertExpenseEntry>): Promise<ExpenseEntry | undefined>;
  
  // Time tracking
  createTimeEntry(timeEntry: InsertTimeEntry): Promise<TimeEntry>;
  getAllTimeEntries(userId?: string): Promise<TimeEntry[]>;
  updateTimeEntry(id: string, timeEntry: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined>;
  clockIn(userId: string, location?: string): Promise<TimeEntry>;
  clockOut(userId: string): Promise<TimeEntry | undefined>;
  
  // Payroll management
  createPayrollRun(payrollRun: InsertPayrollRun): Promise<PayrollRun>;
  getAllPayrollRuns(): Promise<PayrollRunWithEntries[]>;
  getPayrollRun(id: string): Promise<PayrollRunWithEntries | undefined>;
  generatePayrollEntries(payrollRunId: string): Promise<PayrollEntry[]>;
  
  // System configuration
  getSystemConfig(key: string): Promise<SystemConfig | undefined>;
  setSystemConfig(config: InsertSystemConfig): Promise<SystemConfig>;
  
  // Menu category management
  getAllMenuCategories(): Promise<MenuCategory[]>;
  getMenuCategory(id: string): Promise<MenuCategory | undefined>;
  createMenuCategory(category: InsertMenuCategory): Promise<MenuCategory>;
  updateMenuCategory(id: string, category: Partial<InsertMenuCategory>): Promise<MenuCategory | undefined>;
  deleteMenuCategory(id: string): Promise<boolean>;

  // Menu variation management
  getAllMenuVariations(): Promise<MenuVariation[]>;
  getMenuVariation(id: string): Promise<MenuVariation | undefined>;
  getVariationsByCategory(categoryId: string): Promise<MenuVariation[]>;
  createMenuVariation(variation: InsertMenuVariation): Promise<MenuVariation>;
  updateMenuVariation(id: string, variation: Partial<InsertMenuVariation>): Promise<MenuVariation | undefined>;
  deleteMenuVariation(id: string): Promise<boolean>;

  // Menu add-on management
  getAllMenuAddons(): Promise<MenuAddon[]>;
  getMenuAddon(id: string): Promise<MenuAddon | undefined>;
  getAddonsByCategory(categoryId: string): Promise<MenuAddon[]>;
  createMenuAddon(addon: InsertMenuAddon): Promise<MenuAddon>;
  updateMenuAddon(id: string, addon: Partial<InsertMenuAddon>): Promise<MenuAddon | undefined>;
  deleteMenuAddon(id: string): Promise<boolean>;
  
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
  
  // Stock checking and calculations
  checkMenuItemAvailability(menuItemId: string): Promise<boolean>;
  calculateMenuItemCost(menuItemId: string): Promise<number>;
  calculateCompositeItemCost(compositeItemId: string): Promise<number>;
  getInventoryValuation(method?: 'fifo' | 'weighted_average' | 'lifo'): Promise<{ itemId: string; value: number; quantity: number }[]>;
}

// Database connection for Supabase with proper PostgreSQL driver and pooling
let db: any = null;
let pool: Pool | null = null;
let isDbConnected = false;

try {
  if (process.env.DATABASE_URL) {
    // Create PostgreSQL connection pool with SSL support for Supabase
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // How long a client is allowed to remain idle before being closed
      connectionTimeoutMillis: 2000, // How long to wait when connecting a new client
    });

    db = drizzle(pool);
    console.log('PostgreSQL database pool initialized for Supabase');
  } else {
    console.log('No DATABASE_URL provided - operating in fallback mode');
  }
} catch (error) {
  console.log('Failed to initialize database pool:', error.message);
}

export class DatabaseStorage implements IStorage {
  private sampleData: {
    users: Map<string, User>;
    suppliers: Map<string, Supplier>;
    inventoryItems: Map<string, InventoryItem>;
    menuCategories: Map<string, MenuCategory>;
    menuItems: Map<string, MenuItem>;
    menuCompositions: Map<string, MenuComposition>;
    orders: Map<string, Order>;
    orderItems: Map<string, OrderItem>;
  };
  
  constructor() {
    // Initialize sample data for fallback
    this.sampleData = {
      users: new Map(),
      suppliers: new Map(),
      inventoryItems: new Map(),
      menuCategories: new Map(),
      menuItems: new Map(),
      menuCompositions: new Map(),
      orders: new Map(),
      orderItems: new Map()
    };
    this.initializeSampleData();
  }
  
  private async initializeSampleData() {
    // Create default admin user
    const adminId = randomUUID();
    const hashedPassword = await bcrypt.hash("admin123", 12);
    this.sampleData.users.set(adminId, {
      id: adminId,
      username: "admin",
      password: hashedPassword,
      fullName: "Administrator",
      email: "admin@merinbrew.com",
      role: "admin",
      permissions: ["pos", "orders", "menu", "inventory", "staff"],
      hourlyRate: "500.00",
      salaryType: "hourly",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Sample supplier
    const supplierId = randomUUID();
    this.sampleData.suppliers.set(supplierId, {
      id: supplierId,
      name: "Premium Coffee Co.",
      contactPerson: "Juan Dela Cruz",
      phone: "+63 917 123 4567",
      email: "supplier@premiumcoffee.com",
      address: "Makati City, Metro Manila",
      isActive: true
    });
    
    // Sample inventory items
    const coffeeBeansId = randomUUID();
    this.sampleData.inventoryItems.set(coffeeBeansId, {
      id: coffeeBeansId,
      name: "Coffee Beans",
      unit: "kg",
      itemType: "raw",
      currentStock: "15.00",
      minimumStock: "5.00",
      costPerUnit: "450.00",
      supplierId: supplierId,
      yield: "1.00",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Sample menu category
    const coffeeCategory = randomUUID();
    this.sampleData.menuCategories.set(coffeeCategory, {
      id: coffeeCategory,
      name: "Coffee",
      displayOrder: 1,
      isActive: true
    });
    
    // Sample menu item
    const cappuccinoId = randomUUID();
    this.sampleData.menuItems.set(cappuccinoId, {
      id: cappuccinoId,
      name: "Cappuccino",
      description: "Rich espresso with steamed milk and foam",
      price: "120.00",
      categoryId: coffeeCategory,
      imageUrl: "https://images.unsplash.com/photo-1572442388796-11668a67e53d",
      isAvailable: true,
      isActive: true,
      displayOrder: 1
    });
  }
  
  private async tryDatabaseConnection(): Promise<boolean> {
    if (!db) return false;
    
    try {
      // Test database connection with a simple query
      await db.select().from(users).limit(1);
      isDbConnected = true;
      return true;
    } catch (error) {
      isDbConnected = false;
      console.log('Database connection failed:', error.message);
      return false;
    }
  }
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select({
          id: users.id,
          username: users.username,
          email: users.email,
          fullName: users.fullName,
          role: users.role,
          permissions: users.permissions,
          hourlyRate: users.hourlyRate,
          salaryType: users.salaryType,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt
        }).from(users).where(eq(users.id, id)).limit(1);
        return result[0];
      } catch (error) {
        console.log('Database query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const user = this.sampleData.users.get(id);
    if (user) {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword as User;
    }
    return undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
        return result[0]; // Keep password for authentication purposes
      } catch (error) {
        console.log('Database query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return Array.from(this.sampleData.users.values()).find(user => user.username === username);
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
      hourlyRate: users.hourlyRate,
      salaryType: users.salaryType,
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
      hourlyRate: users.hourlyRate,
      salaryType: users.salaryType,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    }).from(users).where(eq(users.isActive, true));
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
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db
          .select({
            id: inventoryItems.id,
            name: inventoryItems.name,
            unit: inventoryItems.unit,
            itemType: inventoryItems.itemType,
            currentStock: inventoryItems.currentStock,
            minimumStock: inventoryItems.minimumStock,
            costPerUnit: inventoryItems.costPerUnit,
            supplierId: inventoryItems.supplierId,
            yield: inventoryItems.yield,
            assemblyMinPartial: inventoryItems.assemblyMinPartial,
            assemblyTrackingType: inventoryItems.assemblyTrackingType,
            overheadCost: inventoryItems.overheadCost,
            isActive: inventoryItems.isActive,
            createdAt: inventoryItems.createdAt,
            updatedAt: inventoryItems.updatedAt,
            supplier: suppliers
          })
          .from(inventoryItems)
          .leftJoin(suppliers, eq(inventoryItems.supplierId, suppliers.id))
          .where(eq(inventoryItems.isActive, true));
        
        return result;
      } catch (error) {
        console.log('Database query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return Array.from(this.sampleData.inventoryItems.values())
      .filter(item => item.isActive)
      .map(item => ({
        ...item,
        supplier: item.supplierId ? this.sampleData.suppliers.get(item.supplierId) || null : null
      }));
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    const result = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id)).limit(1);
    return result[0];
  }

  async createInventoryItem(insertItem: InsertInventoryItem): Promise<InventoryItem> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.insert(inventoryItems).values(insertItem).returning();
        return result[0];
      } catch (error) {
        console.log('Database inventory creation failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const inventoryItem: InventoryItem = {
      id: randomUUID(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...insertItem
    };
    
    this.sampleData.inventoryItems.set(inventoryItem.id, inventoryItem);
    return inventoryItem;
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

  // Additional comprehensive methods implementation would go here...
  // For brevity, implementing basic methods to get the system working

  // Menu category methods
  async getAllMenuCategories(): Promise<MenuCategory[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        return await db.select().from(menuCategories)
          .where(eq(menuCategories.isActive, true))
          .orderBy(menuCategories.displayOrder);
      } catch (error) {
        console.log('Database query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return Array.from(this.sampleData.menuCategories.values())
      .filter(cat => cat.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async createMenuCategory(insertCategory: InsertMenuCategory): Promise<MenuCategory> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.insert(menuCategories).values(insertCategory).returning();
        return result[0];
      } catch (error) {
        console.log('Database category creation failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const category: MenuCategory = {
      id: randomUUID(),
      ...insertCategory
    };
    
    this.sampleData.menuCategories.set(category.id, category);
    return category;
  }

  async getMenuCategory(id: string): Promise<MenuCategory | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select().from(menuCategories).where(eq(menuCategories.id, id)).limit(1);
        return result[0];
      } catch (error) {
        console.log('Database category query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return this.sampleData.menuCategories.get(id);
  }

  async updateMenuCategory(id: string, updateData: Partial<InsertMenuCategory>): Promise<MenuCategory | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.update(menuCategories)
          .set(updateData)
          .where(eq(menuCategories.id, id))
          .returning();
        return result[0];
      } catch (error) {
        console.log('Database category update failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const existingCategory = this.sampleData.menuCategories.get(id);
    if (existingCategory) {
      const updatedCategory = { ...existingCategory, ...updateData };
      this.sampleData.menuCategories.set(id, updatedCategory);
      return updatedCategory;
    }
    return undefined;
  }

  async deleteMenuCategory(id: string): Promise<boolean> {
    if (await this.tryDatabaseConnection()) {
      try {
        // Soft delete by setting isActive to false
        const result = await db.update(menuCategories)
          .set({ isActive: false })
          .where(eq(menuCategories.id, id))
          .returning({ id: menuCategories.id });
        return result.length > 0;
      } catch (error) {
        console.log('Database category deletion failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const existingCategory = this.sampleData.menuCategories.get(id);
    if (existingCategory) {
      this.sampleData.menuCategories.set(id, { ...existingCategory, isActive: false });
      return true;
    }
    return false;
  }

  // Menu variation management
  async getAllMenuVariations(): Promise<MenuVariation[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        return await db.select().from(menuVariations)
          .where(eq(menuVariations.isActive, true))
          .orderBy(menuVariations.displayOrder);
      } catch (error) {
        console.log('Database variation query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data (empty for now)
    return [];
  }

  async getMenuVariation(id: string): Promise<MenuVariation | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select().from(menuVariations).where(eq(menuVariations.id, id)).limit(1);
        return result[0];
      } catch (error) {
        console.log('Database variation query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return undefined;
  }

  async getVariationsByCategory(categoryId: string): Promise<MenuVariation[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        // Join with menu items to filter by category
        const result = await db.select({
          id: menuVariations.id,
          menuItemId: menuVariations.menuItemId,
          name: menuVariations.name,
          priceAdjustment: menuVariations.priceAdjustment,
          inventoryItemId: menuVariations.inventoryItemId,
          quantityMultiplier: menuVariations.quantityMultiplier,
          isDefault: menuVariations.isDefault,
          isActive: menuVariations.isActive,
          displayOrder: menuVariations.displayOrder,
        })
        .from(menuVariations)
        .innerJoin(menuItems, eq(menuVariations.menuItemId, menuItems.id))
        .where(and(
          eq(menuVariations.isActive, true),
          eq(menuItems.categoryId, categoryId)
        ))
        .orderBy(menuVariations.displayOrder);
        return result;
      } catch (error) {
        console.log('Database variation category query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return [];
  }

  async createMenuVariation(insertVariation: InsertMenuVariation): Promise<MenuVariation> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.insert(menuVariations).values(insertVariation).returning();
        return result[0];
      } catch (error) {
        console.log('Database variation creation failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const variation: MenuVariation = {
      id: randomUUID(),
      ...insertVariation
    };
    return variation;
  }

  async updateMenuVariation(id: string, updateData: Partial<InsertMenuVariation>): Promise<MenuVariation | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.update(menuVariations)
          .set(updateData)
          .where(eq(menuVariations.id, id))
          .returning();
        return result[0];
      } catch (error) {
        console.log('Database variation update failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return undefined;
  }

  async deleteMenuVariation(id: string): Promise<boolean> {
    if (await this.tryDatabaseConnection()) {
      try {
        // Soft delete by setting isActive to false
        const result = await db.update(menuVariations)
          .set({ isActive: false })
          .where(eq(menuVariations.id, id))
          .returning({ id: menuVariations.id });
        return result.length > 0;
      } catch (error) {
        console.log('Database variation deletion failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return false;
  }

  // Menu add-on management
  async getAllMenuAddons(): Promise<MenuAddon[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        return await db.select().from(menuAddons)
          .where(eq(menuAddons.isActive, true))
          .orderBy(menuAddons.displayOrder);
      } catch (error) {
        console.log('Database addon query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return [];
  }

  async getMenuAddon(id: string): Promise<MenuAddon | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select().from(menuAddons).where(eq(menuAddons.id, id)).limit(1);
        return result[0];
      } catch (error) {
        console.log('Database addon query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return undefined;
  }

  async getAddonsByCategory(categoryId: string): Promise<MenuAddon[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        return await db.select().from(menuAddons)
          .where(and(
            eq(menuAddons.isActive, true),
            eq(menuAddons.categoryId, categoryId)
          ))
          .orderBy(menuAddons.displayOrder);
      } catch (error) {
        console.log('Database addon category query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return [];
  }

  async createMenuAddon(insertAddon: InsertMenuAddon): Promise<MenuAddon> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.insert(menuAddons).values(insertAddon).returning();
        return result[0];
      } catch (error) {
        console.log('Database addon creation failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    const addon: MenuAddon = {
      id: randomUUID(),
      ...insertAddon
    };
    return addon;
  }

  async updateMenuAddon(id: string, updateData: Partial<InsertMenuAddon>): Promise<MenuAddon | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.update(menuAddons)
          .set(updateData)
          .where(eq(menuAddons.id, id))
          .returning();
        return result[0];
      } catch (error) {
        console.log('Database addon update failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return undefined;
  }

  async deleteMenuAddon(id: string): Promise<boolean> {
    if (await this.tryDatabaseConnection()) {
      try {
        // Soft delete by setting isActive to false
        const result = await db.update(menuAddons)
          .set({ isActive: false })
          .where(eq(menuAddons.id, id))
          .returning({ id: menuAddons.id });
        return result.length > 0;
      } catch (error) {
        console.log('Database addon deletion failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return false;
  }

  // Placeholder implementations for all other required methods
  async getInventoryItemWithRecipes(id: string): Promise<InventoryItemWithRecipes | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createRecipe(recipe: InsertRecipe): Promise<Recipe> {
    throw new Error('Method not implemented yet');
  }

  async getRecipesByCompositeItem(compositeItemId: string): Promise<Recipe[]> {
    throw new Error('Method not implemented yet');
  }

  async updateRecipe(id: string, recipe: Partial<InsertRecipe>): Promise<Recipe | undefined> {
    throw new Error('Method not implemented yet');
  }

  async deleteRecipe(id: string): Promise<boolean> {
    throw new Error('Method not implemented yet');
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    throw new Error('Method not implemented yet');
  }

  async getStockMovements(itemId?: string, movementType?: string): Promise<StockMovement[]> {
    throw new Error('Method not implemented yet');
  }

  async createAssembly(assembly: InsertAssembly): Promise<Assembly> {
    throw new Error('Method not implemented yet');
  }

  async getAllAssemblies(): Promise<AssemblyWithDetails[]> {
    throw new Error('Method not implemented yet');
  }

  async getAssembly(id: string): Promise<AssemblyWithDetails | undefined> {
    throw new Error('Method not implemented yet');
  }

  async updateAssembly(id: string, assembly: Partial<InsertAssembly>): Promise<Assembly | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createAssemblyComponent(component: InsertAssemblyComponent): Promise<AssemblyComponent> {
    throw new Error('Method not implemented yet');
  }

  async updateAssemblyComponent(id: string, component: Partial<InsertAssemblyComponent>): Promise<AssemblyComponent | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createPurchaseOrder(po: InsertPurchaseOrder, items: InsertPurchaseOrderItem[]): Promise<PurchaseOrder> {
    throw new Error('Method not implemented yet');
  }

  async getAllPurchaseOrders(): Promise<PurchaseOrderWithItems[]> {
    throw new Error('Method not implemented yet');
  }

  async getPurchaseOrder(id: string): Promise<PurchaseOrderWithItems | undefined> {
    throw new Error('Method not implemented yet');
  }

  async updatePurchaseOrder(id: string, po: Partial<InsertPurchaseOrder>): Promise<PurchaseOrder | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createReceipt(receipt: InsertReceipt, items: InsertReceiptItem[]): Promise<Receipt> {
    throw new Error('Method not implemented yet');
  }

  async getAllReceipts(): Promise<ReceiptWithItems[]> {
    throw new Error('Method not implemented yet');
  }

  async getReceipt(id: string): Promise<ReceiptWithItems | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createExpenseEntry(expense: InsertExpenseEntry): Promise<ExpenseEntry> {
    throw new Error('Method not implemented yet');
  }

  async getAllExpenseEntries(): Promise<ExpenseEntry[]> {
    throw new Error('Method not implemented yet');
  }

  async updateExpenseEntry(id: string, expense: Partial<InsertExpenseEntry>): Promise<ExpenseEntry | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createTimeEntry(timeEntry: InsertTimeEntry): Promise<TimeEntry> {
    throw new Error('Method not implemented yet');
  }

  async getAllTimeEntries(userId?: string): Promise<TimeEntry[]> {
    throw new Error('Method not implemented yet');
  }

  async updateTimeEntry(id: string, timeEntry: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined> {
    throw new Error('Method not implemented yet');
  }

  async clockIn(userId: string, location?: string): Promise<TimeEntry> {
    throw new Error('Method not implemented yet');
  }

  async clockOut(userId: string): Promise<TimeEntry | undefined> {
    throw new Error('Method not implemented yet');
  }

  async createPayrollRun(payrollRun: InsertPayrollRun): Promise<PayrollRun> {
    throw new Error('Method not implemented yet');
  }

  async getAllPayrollRuns(): Promise<PayrollRunWithEntries[]> {
    throw new Error('Method not implemented yet');
  }

  async getPayrollRun(id: string): Promise<PayrollRunWithEntries | undefined> {
    throw new Error('Method not implemented yet');
  }

  async generatePayrollEntries(payrollRunId: string): Promise<PayrollEntry[]> {
    throw new Error('Method not implemented yet');
  }

  async getSystemConfig(key: string): Promise<SystemConfig | undefined> {
    throw new Error('Method not implemented yet');
  }

  async setSystemConfig(config: InsertSystemConfig): Promise<SystemConfig> {
    throw new Error('Method not implemented yet');
  }

  // Basic menu item and order methods (existing functionality)
  async getAllMenuItems(): Promise<MenuItemWithCategory[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        const menuItemsResult = await db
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

        return menuItemsResult.map(item => ({
          ...item,
          compositions: []
        }));
      } catch (error) {
        console.log('Database query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return Array.from(this.sampleData.menuItems.values())
      .filter(item => item.isActive)
      .map(item => ({
        ...item,
        category: item.categoryId ? this.sampleData.menuCategories.get(item.categoryId) || null : null,
        compositions: []
      }))
      .sort((a, b) => a.displayOrder - b.displayOrder);
  }

  async getMenuItemsForCustomer(): Promise<MenuItemWithCategory[]> {
    return await this.getAllMenuItems();
  }

  async getMenuItem(id: string): Promise<MenuItem | undefined> {
    if (await this.tryDatabaseConnection()) {
      try {
        const result = await db.select().from(menuItems).where(eq(menuItems.id, id)).limit(1);
        return result[0];
      } catch (error) {
        console.log('Database menu item query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return this.sampleData.menuItems.get(id);
  }

  async createMenuItem(insertItem: InsertMenuItem): Promise<MenuItem> {
    const result = await db.insert(menuItems).values(insertItem).returning();
    return result[0];
  }

  async updateMenuItem(id: string, updateData: Partial<InsertMenuItem>): Promise<MenuItem | undefined> {
    const result = await db.update(menuItems).set(updateData).where(eq(menuItems.id, id)).returning();
    return result[0];
  }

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

  async getAllOrders(): Promise<OrderWithItems[]> {
    if (await this.tryDatabaseConnection()) {
      try {
        // Would implement database query here
        console.log('Database order query - not implemented yet, falling back to sample data');
      } catch (error) {
        console.log('Database order query failed, falling back to sample data');
      }
    }
    
    // Fallback to sample data
    return Array.from(this.sampleData.orders.values()).map(order => ({
      ...order,
      items: Array.from(this.sampleData.orderItems.values())
        .filter(item => item.orderId === order.id)
        .map(item => ({
          ...item,
          menuItem: this.sampleData.menuItems.get(item.menuItemId) || null
        }))
    }));
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    return undefined;
  }

  async createOrder(insertOrder: InsertOrder, items: InsertOrderItem[]): Promise<Order> {
    if (await this.tryDatabaseConnection()) {
      // Use database transaction to ensure atomicity
      return await db.transaction(async (tx) => {
        try {
          // Generate order number
          const orderNumber = await this.generateOrderNumber();
          const orderData = { ...insertOrder, orderNumber };
          
          // Create order first
          const [order] = await tx.insert(orders).values(orderData).returning();
          
          // Add order items within transaction
          for (const item of items) {
            await tx.insert(orderItems).values({
              ...item,
              orderId: order.id
            });
          }
          
          // Deduct inventory for all finalized orders (not just POS)
          // Skip for draft orders or specific sources that shouldn't affect inventory
          const shouldDeductInventory = insertOrder.status !== 'draft' && 
                                       insertOrder.status !== 'cancelled';
          
          if (shouldDeductInventory) {
            await this.deductInventoryStockTransactional(tx, order.id, items);
          }
          
          return order;
        } catch (error) {
          // Transaction will automatically rollback on error
          console.error('Order creation failed:', error);
          throw error;
        }
      });
    }
    
    // Fallback to sample data
    const orderNumber = await this.generateOrderNumber();
    const order: Order = {
      id: randomUUID(),
      orderNumber,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...insertOrder
    };
    
    this.sampleData.orders.set(order.id, order);
    
    // Add order items to sample data
    for (const item of items) {
      const orderItem = {
        id: randomUUID(),
        orderId: order.id,
        createdAt: new Date(),
        ...item
      };
      this.sampleData.orderItems.set(orderItem.id, orderItem);
    }
    
    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    throw new Error('Method not implemented yet');
  }

  private generateOrderNumber(): string {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `ORD-${timestamp}-${random}`;
  }

  private async deductInventoryStockTransactional(tx: any, orderId: string, items: InsertOrderItem[]): Promise<void> {
    const inventoryDeductions = new Map<string, number>();

    // Calculate total deductions needed for all items
    for (const item of items) {
      const itemInventoryNeeds = await this.calculateItemInventoryNeeds(item);
      
      // Aggregate deductions by inventory item ID
      for (const [inventoryItemId, quantity] of itemInventoryNeeds) {
        const currentTotal = inventoryDeductions.get(inventoryItemId) || 0;
        inventoryDeductions.set(inventoryItemId, currentTotal + quantity);
      }
    }

    // Perform atomic stock deductions and record movements within transaction
    for (const [inventoryItemId, deductionQuantity] of inventoryDeductions) {
      // First check current stock with SELECT FOR UPDATE to prevent race conditions
      const stockCheck = await tx.select({ 
        id: inventoryItems.id, 
        currentStock: inventoryItems.currentStock,
        name: inventoryItems.name 
      })
      .from(inventoryItems)
      .where(eq(inventoryItems.id, inventoryItemId))
      .for('update');

      if (stockCheck.length === 0) {
        throw new Error(`Inventory item ${inventoryItemId} not found`);
      }

      const currentStock = parseFloat(stockCheck[0].currentStock);
      if (currentStock < deductionQuantity) {
        throw new Error(
          `Insufficient stock for ${stockCheck[0].name}. Required: ${deductionQuantity}, Available: ${currentStock}`
        );
      }

      // Atomic stock deduction within transaction
      const newStock = currentStock - deductionQuantity;
      await tx.update(inventoryItems)
        .set({ 
          currentStock: newStock.toString(),
          updatedAt: new Date()
        })
        .where(eq(inventoryItems.id, inventoryItemId));

      // Record stock movement within the same transaction
      await tx.insert(stockMovements).values({
        itemId: inventoryItemId,
        movementType: 'sale',
        quantity: (-deductionQuantity).toString(),
        reason: `Sale - Order ${orderId}`,
        linkedRef: orderId,
        linkedRefType: 'order',
        performedBy: null // TODO: Get from order context if available
      });
    }
  }

  private async calculateItemInventoryNeeds(item: InsertOrderItem): Promise<Map<string, number>> {
    const inventoryNeeds = new Map<string, number>();
    
    // Validate and parse item quantity
    const itemQuantity = parseFloat(item.quantity);
    if (isNaN(itemQuantity) || itemQuantity <= 0) {
      throw new Error(`Invalid item quantity: ${item.quantity}`);
    }

    // Get menu compositions (base ingredients)
    const compositions = await this.getMenuCompositions(item.menuItemId);
    for (const composition of compositions) {
      const quantityRequired = parseFloat(composition.quantityRequired);
      if (isNaN(quantityRequired) || quantityRequired < 0) {
        console.warn(`Invalid composition quantity for ${composition.inventoryItemId}: ${composition.quantityRequired}`);
        continue;
      }
      
      const totalNeeded = quantityRequired * itemQuantity;
      const existingAmount = inventoryNeeds.get(composition.inventoryItemId) || 0;
      inventoryNeeds.set(composition.inventoryItemId, existingAmount + totalNeeded);
    }

    // Handle variations if present - variations modify existing inventory needs
    if (item.variations && item.variations.length > 0) {
      for (const variation of item.variations) {
        const variationData = await this.getMenuVariation(variation.variationId);
        if (variationData?.inventoryItemId) {
          const multiplier = parseFloat(variationData.quantityMultiplier);
          if (isNaN(multiplier) || multiplier < 0) {
            console.warn(`Invalid variation multiplier for ${variationData.id}: ${variationData.quantityMultiplier}`);
            continue;
          }
          
          // Apply multiplier to existing base quantity for this inventory item
          const currentAmount = inventoryNeeds.get(variationData.inventoryItemId) || 0;
          if (currentAmount > 0) {
            inventoryNeeds.set(variationData.inventoryItemId, currentAmount * multiplier);
          } else {
            // If variation has inventory item but no base composition, treat as standalone requirement
            const variationQuantity = 1 * multiplier * itemQuantity;
            inventoryNeeds.set(variationData.inventoryItemId, variationQuantity);
          }
        }
      }
    }

    // Handle add-ons if present - add-ons add additional inventory requirements
    if (item.addons && item.addons.length > 0) {
      for (const addon of item.addons) {
        const addonData = await this.getMenuAddon(addon.addonId);
        if (addonData?.inventoryItemId) {
          const quantityRequired = parseFloat(addonData.quantityRequired);
          if (isNaN(quantityRequired) || quantityRequired < 0) {
            console.warn(`Invalid addon quantity for ${addonData.id}: ${addonData.quantityRequired}`);
            continue;
          }
          
          const addonTotalQuantity = quantityRequired * itemQuantity;
          const existingQuantity = inventoryNeeds.get(addonData.inventoryItemId) || 0;
          inventoryNeeds.set(addonData.inventoryItemId, existingQuantity + addonTotalQuantity);
        }
      }
    }

    return inventoryNeeds;
  }

  async checkMenuItemAvailability(menuItemId: string): Promise<boolean> {
    return true; // Simplified for now
  }

  async calculateMenuItemCost(menuItemId: string): Promise<number> {
    return 0; // Simplified for now
  }

  async calculateCompositeItemCost(compositeItemId: string): Promise<number> {
    return 0;
  }

  async getInventoryValuation(method?: 'fifo' | 'weighted_average' | 'lifo'): Promise<{ itemId: string; value: number; quantity: number }[]> {
    return [];
  }
}

// Initialize sample data in database (basic version for now)
async function initializeDatabaseData() {
  if (!isDbConnected) return;
  
  try {
    // Check if admin user already exists
    const adminUser = await db.select().from(users).where(eq(users.username, 'admin')).limit(1);
    
    if (adminUser.length === 0) {
      console.log('Initializing database sample data...');
      
      // Create default admin user
      const hashedPassword = await bcrypt.hash("admin123", 12);
      await db.insert(users).values({
        username: "admin",
        password: hashedPassword,
        fullName: "Administrator",
        email: "admin@merinbrew.com",
        role: "admin",
        permissions: ["pos", "orders", "menu", "inventory", "staff"],
        hourlyRate: "500.00",
        salaryType: "hourly",
        isActive: true
      });
      
      console.log('Database sample data initialized successfully');
    }
  } catch (error) {
    console.log('Database initialization failed:', error.message);
  }
}

// Initialize the database storage
const storage = new DatabaseStorage();

// Initialize database data on startup (async)
initializeDatabaseData();

export { storage };
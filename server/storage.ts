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
  type InsertOrderItem
} from "@shared/schema";
import { randomUUID } from "crypto";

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

  private initializeData() {
    // Create default admin user
    const adminId = randomUUID();
    this.users.set(adminId, {
      id: adminId,
      username: "admin",
      password: "admin123", // In production, this should be hashed
      fullName: "Administrator",
      email: "admin@merinbrew.com",
      role: "admin",
      permissions: ["pos", "orders", "menu", "inventory", "staff"],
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
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updateData };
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
    return Array.from(this.inventoryItems.values())
      .filter(item => item.isActive)
      .map(item => ({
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
    if (!item) return undefined;
    
    const updatedItem = { ...item, ...updateData };
    this.inventoryItems.set(id, updatedItem);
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

import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRoleEnum = pgEnum("user_role", ["admin", "manager", "cashier", "barista", "kitchen", "inventory", "supplier", "accounting"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "preparing", "ready", "completed", "cancelled"]);
export const orderTypeEnum = pgEnum("order_type", ["dine-in", "takeout", "delivery"]);
export const orderSourceEnum = pgEnum("order_source", ["pos", "messenger", "web", "phone"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "gcash", "maya", "bank-transfer"]);
export const itemTypeEnum = pgEnum("item_type", ["raw", "composite"]);
export const assemblyStatusEnum = pgEnum("assembly_status", ["pending", "in_progress", "partially_completed", "completed", "cancelled"]);
export const movementTypeEnum = pgEnum("movement_type", ["receive", "inventory_count", "loss", "damage", "assembly_consumption", "assembly_production", "transfer", "sale"]);
export const purchaseOrderStatusEnum = pgEnum("purchase_order_status", ["draft", "sent", "confirmed", "partially_received", "completed", "cancelled"]);
export const valuationMethodEnum = pgEnum("valuation_method", ["fifo", "weighted_average", "lifo"]);
export const salaryTypeEnum = pgEnum("salary_type", ["hourly", "fixed_monthly", "piece_rate"]);
export const payrollStatusEnum = pgEnum("payroll_status", ["draft", "finalized", "paid"]);

// Users/Staff table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").unique(),
  role: userRoleEnum("role").notNull().default("cashier"),
  permissions: jsonb("permissions").$type<string[]>().default([]),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  salaryType: salaryTypeEnum("salary_type").default("hourly"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Suppliers table
export const suppliers = pgTable("suppliers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  isActive: boolean("is_active").notNull().default(true),
});

// Inventory/Composite items table
export const inventoryItems = pgTable("inventory_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // kg, pcs, L, etc.
  itemType: itemTypeEnum("item_type").notNull().default("raw"),
  currentStock: decimal("current_stock", { precision: 10, scale: 2 }).notNull().default("0"),
  minimumStock: decimal("minimum_stock", { precision: 10, scale: 2 }).notNull().default("0"),
  costPerUnit: decimal("cost_per_unit", { precision: 10, scale: 2 }).notNull(),
  supplierId: varchar("supplier_id").references(() => suppliers.id),
  // Composite item specific fields
  yield: decimal("yield", { precision: 10, scale: 2 }).default("1"), // How many finished units per assembly
  assemblyMinPartial: boolean("assembly_min_partial").default(false), // Allow partial assemblies
  assemblyTrackingType: text("assembly_tracking_type").default("per_batch"), // per_component or per_batch
  overheadCost: decimal("overhead_cost", { precision: 10, scale: 2 }).default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Menu categories
export const menuCategories = pgTable("menu_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  displayOrder: integer("display_order").default(0),
  isActive: boolean("is_active").notNull().default(true),
});

// Menu items table
export const menuItems = pgTable("menu_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  categoryId: varchar("category_id").references(() => menuCategories.id),
  imageUrl: text("image_url"),
  isAvailable: boolean("is_available").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  displayOrder: integer("display_order").default(0),
});

// Menu item compositions (what inventory items make up a menu item)
export const menuCompositions = pgTable("menu_compositions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  menuItemId: varchar("menu_item_id").notNull().references(() => menuItems.id),
  inventoryItemId: varchar("inventory_item_id").notNull().references(() => inventoryItems.id),
  quantityRequired: decimal("quantity_required", { precision: 10, scale: 2 }).notNull(),
});

// Menu item variations (sizes, types, etc.)
export const menuVariations = pgTable("menu_variations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  menuItemId: varchar("menu_item_id").notNull().references(() => menuItems.id),
  name: text("name").notNull(), // e.g., "Small", "Medium", "Large"
  priceAdjustment: decimal("price_adjustment", { precision: 10, scale: 2 }).default("0"), // +/- price
  inventoryItemId: varchar("inventory_item_id").references(() => inventoryItems.id), // If tied to inventory
  quantityMultiplier: decimal("quantity_multiplier", { precision: 5, scale: 2 }).default("1"), // For inventory consumption
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").notNull().default(true),
  displayOrder: integer("display_order").default(0),
});

// Menu add-ons (extras that can be added to items)
export const menuAddons = pgTable("menu_addons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // e.g., "Extra Shot", "Extra Cheese"
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  inventoryItemId: varchar("inventory_item_id").references(() => inventoryItems.id), // If tied to inventory
  quantityRequired: decimal("quantity_required", { precision: 10, scale: 2 }).default("1"), // For inventory consumption
  categoryId: varchar("category_id").references(() => menuCategories.id), // Optional grouping
  isActive: boolean("is_active").notNull().default(true),
  displayOrder: integer("display_order").default(0),
});

// Menu items that can have specific add-ons
export const menuItemAddons = pgTable("menu_item_addons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  menuItemId: varchar("menu_item_id").notNull().references(() => menuItems.id),
  addonId: varchar("addon_id").notNull().references(() => menuAddons.id),
  isRequired: boolean("is_required").default(false),
  maxQuantity: integer("max_quantity").default(1), // Max times this addon can be added
});

// Orders table
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerAddress: text("customer_address"),
  orderType: orderTypeEnum("order_type").notNull(),
  orderSource: orderSourceEnum("order_source").notNull(),
  status: orderStatusEnum("status").notNull().default("pending"),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Order items table
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  menuItemId: varchar("menu_item_id").notNull().references(() => menuItems.id),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  costPerUnit: decimal("cost_per_unit", { precision: 10, scale: 2 }), // COGS at time of sale
});

// Order item variations (what variation was selected)
export const orderItemVariations = pgTable("order_item_variations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderItemId: varchar("order_item_id").notNull().references(() => orderItems.id),
  variationId: varchar("variation_id").notNull().references(() => menuVariations.id),
  priceAdjustment: decimal("price_adjustment", { precision: 10, scale: 2 }).notNull(),
});

// Order item add-ons (what add-ons were selected)
export const orderItemAddons = pgTable("order_item_addons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderItemId: varchar("order_item_id").notNull().references(() => orderItems.id),
  addonId: varchar("addon_id").notNull().references(() => menuAddons.id),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
});

// Recipes - composite item components
export const recipes = pgTable("recipes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  compositeItemId: varchar("composite_item_id").notNull().references(() => inventoryItems.id),
  componentItemId: varchar("component_item_id").notNull().references(() => inventoryItems.id),
  quantityRequired: decimal("quantity_required", { precision: 10, scale: 2 }).notNull(),
  wastePercent: decimal("waste_percent", { precision: 5, scale: 2 }).default("0"),
  unit: text("unit").notNull(),
});

// Stock movements for all inventory transactions
export const stockMovements = pgTable("stock_movements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itemId: varchar("item_id").notNull().references(() => inventoryItems.id),
  movementType: movementTypeEnum("movement_type").notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(), // Can be negative
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }),
  reason: text("reason"),
  linkedRef: varchar("linked_ref"), // Reference to PO, assembly, order, etc.
  linkedRefType: text("linked_ref_type"), // "purchase_order", "assembly", "order", etc.
  location: text("location"),
  performedBy: varchar("performed_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Assembly/Production tracking
export const assemblies = pgTable("assemblies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  compositeItemId: varchar("composite_item_id").notNull().references(() => inventoryItems.id),
  targetQuantity: decimal("target_quantity", { precision: 10, scale: 2 }).notNull(),
  assembledQuantity: decimal("assembled_quantity", { precision: 10, scale: 2 }).default("0"),
  status: assemblyStatusEnum("status").notNull().default("pending"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  assignedTo: varchar("assigned_to").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Assembly component tracking for partial assemblies
export const assemblyComponents = pgTable("assembly_components", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assemblyId: varchar("assembly_id").notNull().references(() => assemblies.id),
  componentItemId: varchar("component_item_id").notNull().references(() => inventoryItems.id),
  requiredQuantity: decimal("required_quantity", { precision: 10, scale: 2 }).notNull(),
  consumedQuantity: decimal("consumed_quantity", { precision: 10, scale: 2 }).default("0"),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }),
});

// Purchase Orders
export const purchaseOrders = pgTable("purchase_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  poNumber: text("po_number").notNull().unique(),
  supplierId: varchar("supplier_id").notNull().references(() => suppliers.id),
  status: purchaseOrderStatusEnum("status").notNull().default("draft"),
  orderDate: timestamp("order_date").defaultNow(),
  expectedDate: timestamp("expected_date"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Purchase Order Line Items
export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  purchaseOrderId: varchar("purchase_order_id").notNull().references(() => purchaseOrders.id),
  itemId: varchar("item_id").notNull().references(() => inventoryItems.id),
  orderedQuantity: decimal("ordered_quantity", { precision: 10, scale: 2 }).notNull(),
  receivedQuantity: decimal("received_quantity", { precision: 10, scale: 2 }).default("0"),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }).notNull(),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }).notNull(),
});

// Supplier Receipts
export const receipts = pgTable("receipts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  receiptNumber: text("receipt_number").notNull().unique(),
  purchaseOrderId: varchar("purchase_order_id").references(() => purchaseOrders.id),
  supplierId: varchar("supplier_id").notNull().references(() => suppliers.id),
  receivedDate: timestamp("received_date").defaultNow(),
  receivedBy: varchar("received_by").references(() => users.id),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Receipt Line Items
export const receiptItems = pgTable("receipt_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  receiptId: varchar("receipt_id").notNull().references(() => receipts.id),
  itemId: varchar("item_id").notNull().references(() => inventoryItems.id),
  receivedQuantity: decimal("received_quantity", { precision: 10, scale: 2 }).notNull(),
  damagedQuantity: decimal("damaged_quantity", { precision: 10, scale: 2 }).default("0"),
  acceptedQuantity: decimal("accepted_quantity", { precision: 10, scale: 2 }).notNull(),
  unitCost: decimal("unit_cost", { precision: 10, scale: 2 }).notNull(),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }).notNull(),
});

// Expense tracking
export const expenseEntries = pgTable("expense_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("PHP"),
  category: text("category").notNull(),
  expenseDate: timestamp("expense_date").defaultNow(),
  notes: text("notes"),
  attachmentUrl: text("attachment_url"),
  linkedOrderId: varchar("linked_order_id").references(() => orders.id),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Time tracking
export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  clockIn: timestamp("clock_in").notNull(),
  clockOut: timestamp("clock_out"),
  regularHours: decimal("regular_hours", { precision: 5, scale: 2 }).default("0"),
  overtimeHours: decimal("overtime_hours", { precision: 5, scale: 2 }).default("0"),
  location: text("location"),
  notes: text("notes"),
  isLate: boolean("is_late").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Payroll runs
export const payrollRuns = pgTable("payroll_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  status: payrollStatusEnum("status").notNull().default("draft"),
  totalGrossPay: decimal("total_gross_pay", { precision: 10, scale: 2 }).default("0"),
  totalDeductions: decimal("total_deductions", { precision: 10, scale: 2 }).default("0"),
  totalNetPay: decimal("total_net_pay", { precision: 10, scale: 2 }).default("0"),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Payroll entries
export const payrollEntries = pgTable("payroll_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  payrollRunId: varchar("payroll_run_id").notNull().references(() => payrollRuns.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  regularHours: decimal("regular_hours", { precision: 5, scale: 2 }).default("0"),
  overtimeHours: decimal("overtime_hours", { precision: 5, scale: 2 }).default("0"),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }).notNull(),
  overtimeRate: decimal("overtime_rate", { precision: 10, scale: 2 }),
  grossPay: decimal("gross_pay", { precision: 10, scale: 2 }).notNull(),
  allowances: decimal("allowances", { precision: 10, scale: 2 }).default("0"),
  deductions: decimal("deductions", { precision: 10, scale: 2 }).default("0"),
  netPay: decimal("net_pay", { precision: 10, scale: 2 }).notNull(),
});

// System configuration
export const systemConfig = pgTable("system_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedBy: varchar("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSupplierSchema = createInsertSchema(suppliers).omit({
  id: true,
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMenuCategorySchema = createInsertSchema(menuCategories).omit({
  id: true,
});

export const insertMenuItemSchema = createInsertSchema(menuItems).omit({
  id: true,
});

export const insertMenuCompositionSchema = createInsertSchema(menuCompositions).omit({
  id: true,
});

export const insertMenuVariationSchema = createInsertSchema(menuVariations).omit({
  id: true,
});

export const insertMenuAddonSchema = createInsertSchema(menuAddons).omit({
  id: true,
});

export const insertMenuItemAddonSchema = createInsertSchema(menuItemAddons).omit({
  id: true,
});

export const insertOrderItemVariationSchema = createInsertSchema(orderItemVariations).omit({
  id: true,
});

export const insertOrderItemAddonSchema = createInsertSchema(orderItemAddons).omit({
  id: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  orderNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
  orderId: true, // Storage layer assigns this when creating the order
});

export const insertRecipeSchema = createInsertSchema(recipes).omit({
  id: true,
});

export const insertStockMovementSchema = createInsertSchema(stockMovements).omit({
  id: true,
  createdAt: true,
});

export const insertAssemblySchema = createInsertSchema(assemblies).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssemblyComponentSchema = createInsertSchema(assemblyComponents).omit({
  id: true,
});

export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({
  id: true,
  poNumber: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({
  id: true,
});

export const insertReceiptSchema = createInsertSchema(receipts).omit({
  id: true,
  receiptNumber: true,
  createdAt: true,
});

export const insertReceiptItemSchema = createInsertSchema(receiptItems).omit({
  id: true,
});

export const insertExpenseEntrySchema = createInsertSchema(expenseEntries).omit({
  id: true,
  createdAt: true,
});

export const insertTimeEntrySchema = createInsertSchema(timeEntries).omit({
  id: true,
  createdAt: true,
});

export const insertPayrollRunSchema = createInsertSchema(payrollRuns).omit({
  id: true,
  createdAt: true,
});

export const insertPayrollEntrySchema = createInsertSchema(payrollEntries).omit({
  id: true,
});

export const insertSystemConfigSchema = createInsertSchema(systemConfig).omit({
  id: true,
  updatedAt: true,
});

// Login schema
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Cart item schema for frontend
export const cartItemSchema = z.object({
  menuItemId: z.string(),
  name: z.string(),
  price: z.number(),
  quantity: z.number().min(1),
  imageUrl: z.string().optional(),
});

export const checkoutSchema = z.object({
  customerName: z.string().min(1, "Name is required"),
  customerPhone: z.string().min(1, "Phone is required"),
  customerAddress: z.string().optional(),
  orderType: z.enum(["dine-in", "takeout", "delivery"]),
  paymentMethod: z.enum(["cash", "gcash", "maya", "bank-transfer"]),
  items: z.array(cartItemSchema).min(1, "Cart cannot be empty"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type MenuCategory = typeof menuCategories.$inferSelect;
export type InsertMenuCategory = z.infer<typeof insertMenuCategorySchema>;
export type MenuItem = typeof menuItems.$inferSelect;
export type InsertMenuItem = z.infer<typeof insertMenuItemSchema>;
export type MenuComposition = typeof menuCompositions.$inferSelect;
export type InsertMenuComposition = z.infer<typeof insertMenuCompositionSchema>;
export type MenuVariation = typeof menuVariations.$inferSelect;
export type InsertMenuVariation = z.infer<typeof insertMenuVariationSchema>;
export type MenuAddon = typeof menuAddons.$inferSelect;
export type InsertMenuAddon = z.infer<typeof insertMenuAddonSchema>;
export type MenuItemAddon = typeof menuItemAddons.$inferSelect;
export type InsertMenuItemAddon = z.infer<typeof insertMenuItemAddonSchema>;
export type OrderItemVariation = typeof orderItemVariations.$inferSelect;
export type InsertOrderItemVariation = z.infer<typeof insertOrderItemVariationSchema>;
export type OrderItemAddon = typeof orderItemAddons.$inferSelect;
export type InsertOrderItemAddon = z.infer<typeof insertOrderItemAddonSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
export type Assembly = typeof assemblies.$inferSelect;
export type InsertAssembly = z.infer<typeof insertAssemblySchema>;
export type AssemblyComponent = typeof assemblyComponents.$inferSelect;
export type InsertAssemblyComponent = z.infer<typeof insertAssemblyComponentSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = z.infer<typeof insertPurchaseOrderItemSchema>;
export type Receipt = typeof receipts.$inferSelect;
export type InsertReceipt = z.infer<typeof insertReceiptSchema>;
export type ReceiptItem = typeof receiptItems.$inferSelect;
export type InsertReceiptItem = z.infer<typeof insertReceiptItemSchema>;
export type ExpenseEntry = typeof expenseEntries.$inferSelect;
export type InsertExpenseEntry = z.infer<typeof insertExpenseEntrySchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type PayrollRun = typeof payrollRuns.$inferSelect;
export type InsertPayrollRun = z.infer<typeof insertPayrollRunSchema>;
export type PayrollEntry = typeof payrollEntries.$inferSelect;
export type InsertPayrollEntry = z.infer<typeof insertPayrollEntrySchema>;
export type SystemConfig = typeof systemConfig.$inferSelect;
export type InsertSystemConfig = z.infer<typeof insertSystemConfigSchema>;
export type Login = z.infer<typeof loginSchema>;
export type CartItem = z.infer<typeof cartItemSchema>;
export type Checkout = z.infer<typeof checkoutSchema>;

// Extended types for queries
export type MenuItemWithCategory = MenuItem & {
  category: MenuCategory | null;
  compositions: (MenuComposition & {
    inventoryItem: InventoryItem;
  })[];
};

export type MenuItemWithDetails = MenuItem & {
  category: MenuCategory | null;
  compositions: (MenuComposition & {
    inventoryItem: InventoryItem;
  })[];
  variations: MenuVariation[];
  availableAddons: (MenuItemAddon & {
    addon: MenuAddon;
  })[];
};

export type OrderWithItems = Order & {
  items: (OrderItem & {
    menuItem: MenuItem;
  })[];
  createdByUser: User | null;
};

export type InventoryItemWithSupplier = InventoryItem & {
  supplier: Supplier | null;
};

export type InventoryItemWithRecipes = InventoryItem & {
  supplier: Supplier | null;
  recipes: (Recipe & {
    componentItem: InventoryItem;
  })[];
  usedInRecipes: (Recipe & {
    compositeItem: InventoryItem;
  })[];
};

export type AssemblyWithDetails = Assembly & {
  compositeItem: InventoryItem;
  assignedToUser: User | null;
  components: (AssemblyComponent & {
    componentItem: InventoryItem;
  })[];
};

export type PurchaseOrderWithItems = PurchaseOrder & {
  supplier: Supplier;
  items: (PurchaseOrderItem & {
    item: InventoryItem;
  })[];
  createdByUser: User | null;
};

export type ReceiptWithItems = Receipt & {
  supplier: Supplier;
  purchaseOrder: PurchaseOrder | null;
  items: (ReceiptItem & {
    item: InventoryItem;
  })[];
  receivedByUser: User | null;
};

export type PayrollRunWithEntries = PayrollRun & {
  entries: (PayrollEntry & {
    user: User;
  })[];
  createdByUser: User | null;
};

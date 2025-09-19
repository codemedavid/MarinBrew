import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Coffee, ShoppingCart, Menu as MenuIcon, X, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MenuItemCard from "@/components/menu-item-card";
import CartSidebar from "@/components/cart-sidebar";
import CheckoutModal from "@/components/checkout-modal";
import { useCart } from "@/hooks/use-cart";
import { useIsMobile } from "@/hooks/use-mobile";
import type { MenuItemWithCategory, MenuCategory } from "@shared/schema";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedOrderType, setSelectedOrderType] = useState<"dine-in" | "takeout" | "delivery">("dine-in");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isMobile = useIsMobile();
  const { items, totalItems } = useCart();

  const { data: menuItems = [], isLoading: menuLoading } = useQuery<MenuItemWithCategory[]>({
    queryKey: ["/api/menu-items"],
  });

  const { data: categories = [] } = useQuery<MenuCategory[]>({
    queryKey: ["/api/menu-categories"],
  });

  const filteredItems = selectedCategory === "all" 
    ? menuItems 
    : menuItems.filter(item => item.categoryId === selectedCategory);

  const toggleCart = () => setIsCartOpen(!isCartOpen);
  const openCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-effect border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Coffee className="h-6 w-6 text-primary-foreground" data-testid="logo-icon" />
              </div>
              <h1 className="text-2xl font-bold text-primary" data-testid="brand-name">MerinBrew</h1>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#menu" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-menu">
                Menu
              </a>
              <a href="#about" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-about">
                About
              </a>
              <a href="#contact" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-contact">
                Contact
              </a>
              <Link href="/admin/login">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" data-testid="nav-admin">
                  <Users className="h-4 w-4 mr-2" />
                  Admin
                </Button>
              </Link>
            </div>

            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleCart}
                className="relative p-2"
                data-testid="cart-button"
              >
                <ShoppingCart className="h-5 w-5" />
                {totalItems > 0 && (
                  <Badge 
                    className="absolute -top-1 -right-1 bg-accent text-accent-foreground text-xs min-w-[20px] h-5 flex items-center justify-center"
                    data-testid="cart-count"
                  >
                    {totalItems}
                  </Badge>
                )}
              </Button>
              
              {isMobile && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  data-testid="mobile-menu-toggle"
                >
                  {isMobileMenuOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobile && isMobileMenuOpen && (
          <div className="border-t border-border bg-card/95 backdrop-blur">
            <div className="px-4 py-4 space-y-4">
              <a href="#menu" className="block text-muted-foreground hover:text-foreground transition-colors" data-testid="mobile-nav-menu">
                Menu
              </a>
              <a href="#about" className="block text-muted-foreground hover:text-foreground transition-colors" data-testid="mobile-nav-about">
                About
              </a>
              <a href="#contact" className="block text-muted-foreground hover:text-foreground transition-colors" data-testid="mobile-nav-contact">
                Contact
              </a>
              <Link href="/admin/login">
                <span className="block text-muted-foreground hover:text-foreground transition-colors" data-testid="mobile-nav-admin">
                  Admin Login
                </span>
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative h-96 flex items-center justify-center">
        <div 
          className="absolute inset-0 bg-cover bg-center" 
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1920&h=1080')"
          }}
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative z-10 text-center text-white px-4">
          <h2 className="hero-title text-5xl md:text-6xl font-bold mb-4" data-testid="hero-title">
            Welcome to MerinBrew
          </h2>
          <p className="hero-subtitle text-xl md:text-2xl mb-8 text-gray-200" data-testid="hero-subtitle">
            Exceptional coffee, crafted with passion
          </p>
          <Button 
            onClick={() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-accent text-lg px-8 py-3 shadow-lg"
            data-testid="hero-order-button"
          >
            Order Now
          </Button>
        </div>
      </section>

      {/* Order Type Selection */}
      <section className="py-8 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold mb-2" data-testid="order-type-title">
              How would you like to enjoy your order?
            </h3>
            <p className="text-muted-foreground" data-testid="order-type-subtitle">
              Choose your preferred service option
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              { type: "dine-in", icon: "🍽️", title: "Dine In", description: "Enjoy your meal in our cozy café" },
              { type: "takeout", icon: "🥡", title: "Takeout", description: "Quick pickup for busy days" },
              { type: "delivery", icon: "🚚", title: "Delivery", description: "We'll bring it to your door" },
            ].map(({ type, icon, title, description }) => (
              <Button
                key={type}
                variant="outline"
                onClick={() => setSelectedOrderType(type as any)}
                className={`p-6 h-auto flex-col space-y-4 transition-all duration-200 hover:scale-105 ${
                  selectedOrderType === type ? 'order-type-active' : ''
                }`}
                data-testid={`order-type-${type}`}
              >
                <div className="text-3xl">{icon}</div>
                <div className="text-center">
                  <h4 className="text-lg font-semibold mb-2">{title}</h4>
                  <p className="text-sm text-muted-foreground">{description}</p>
                </div>
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Menu Section */}
      <section id="menu" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h3 className="text-4xl font-bold mb-4" data-testid="menu-title">Our Menu</h3>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto" data-testid="menu-subtitle">
              Discover our carefully crafted selection of premium coffee, delicious pastries, and satisfying meals
            </p>
          </div>

          {/* Menu Categories */}
          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <Button
              onClick={() => setSelectedCategory("all")}
              className={selectedCategory === "all" ? "btn-accent" : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"}
              data-testid="category-all"
            >
              All
            </Button>
            {categories.map((category) => (
              <Button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={selectedCategory === category.id ? "btn-accent" : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"}
                data-testid={`category-${category.name.toLowerCase()}`}
              >
                {category.name}
              </Button>
            ))}
          </div>

          {/* Menu Items Grid */}
          {menuLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-card rounded-xl overflow-hidden shadow-sm">
                  <div className="w-full h-48 bg-muted animate-pulse" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-muted rounded animate-pulse" />
                    <div className="h-3 bg-muted rounded animate-pulse w-3/4" />
                    <div className="h-8 bg-muted rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="menu-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" data-testid="menu-items-grid">
              {filteredItems.map((item) => (
                <MenuItemCard 
                  key={item.id} 
                  item={item} 
                  orderType={selectedOrderType}
                />
              ))}
            </div>
          )}

          {filteredItems.length === 0 && !menuLoading && (
            <div className="text-center py-12" data-testid="no-items-message">
              <p className="text-muted-foreground text-lg">No items found in this category.</p>
            </div>
          )}
        </div>
      </section>

      {/* Cart Sidebar */}
      <CartSidebar 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)}
        onCheckout={openCheckout}
      />

      {/* Checkout Modal */}
      <CheckoutModal 
        isOpen={isCheckoutOpen} 
        onClose={() => setIsCheckoutOpen(false)}
        orderType={selectedOrderType}
      />

      {/* Cart Overlay */}
      {isCartOpen && (
        <div 
          className="fixed inset-0 bg-black/30 z-40" 
          onClick={() => setIsCartOpen(false)}
          data-testid="cart-overlay"
        />
      )}
    </div>
  );
}

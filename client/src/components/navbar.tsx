import { useState } from "react";
import { Link } from "wouter";
import { Coffee, ShoppingCart, Menu as MenuIcon, X, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { useIsMobile } from "@/hooks/use-mobile";

interface NavbarProps {
  onCartToggle: () => void;
}

export default function Navbar({ onCartToggle }: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { totalItems } = useCart();
  const isMobile = useIsMobile();

  return (
    <nav className="sticky top-0 z-50 glass-effect border-b border-border" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/">
            <div className="flex items-center space-x-3 cursor-pointer" data-testid="navbar-logo">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Coffee className="h-6 w-6 text-primary-foreground" />
              </div>
              <h1 className="text-2xl font-bold text-primary">MerinBrew</h1>
            </div>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <a 
              href="#menu" 
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-menu-desktop"
            >
              Menu
            </a>
            <a 
              href="#about" 
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-about-desktop"
            >
              About
            </a>
            <a 
              href="#contact" 
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="nav-contact-desktop"
            >
              Contact
            </a>
            <Link href="/admin/login">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-muted-foreground hover:text-foreground"
                data-testid="nav-admin-desktop"
              >
                <Users className="h-4 w-4 mr-2" />
                Admin
              </Button>
            </Link>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Cart Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={onCartToggle}
              className="relative p-2"
              data-testid="navbar-cart-button"
            >
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <Badge 
                  className="absolute -top-1 -right-1 bg-accent text-accent-foreground text-xs min-w-[20px] h-5 flex items-center justify-center"
                  data-testid="navbar-cart-count"
                >
                  {totalItems}
                </Badge>
              )}
            </Button>
            
            {/* Mobile Menu Toggle */}
            {isMobile && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                data-testid="navbar-mobile-toggle"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobile && isMobileMenuOpen && (
        <div className="border-t border-border bg-card/95 backdrop-blur" data-testid="navbar-mobile-menu">
          <div className="px-4 py-4 space-y-4">
            <a 
              href="#menu" 
              className="block text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
              data-testid="nav-menu-mobile"
            >
              Menu
            </a>
            <a 
              href="#about" 
              className="block text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
              data-testid="nav-about-mobile"
            >
              About
            </a>
            <a 
              href="#contact" 
              className="block text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
              data-testid="nav-contact-mobile"
            >
              Contact
            </a>
            <Link href="/admin/login">
              <span 
                className="block text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
                data-testid="nav-admin-mobile"
              >
                Admin Login
              </span>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}

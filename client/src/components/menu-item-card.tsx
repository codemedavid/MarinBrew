import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/currency";
import type { MenuItemWithCategory } from "@shared/schema";

interface MenuItemCardProps {
  item: MenuItemWithCategory;
  orderType: "dine-in" | "takeout" | "delivery";
}

export default function MenuItemCard({ item }: MenuItemCardProps) {
  const { addItem } = useCart();
  const { toast } = useToast();

  const handleAddToCart = () => {
    addItem({
      menuItemId: item.id,
      name: item.name,
      price: parseFloat(item.price),
      quantity: 1,
      imageUrl: item.imageUrl || undefined,
    });

    toast({
      title: "Added to cart",
      description: `${item.name} has been added to your cart`,
    });
  };

  const isAvailable = item.isAvailable && item.isActive;

  return (
    <Card 
      className={`menu-item-card overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 ${
        !isAvailable ? 'opacity-60' : ''
      }`}
      data-testid={`menu-item-card-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {/* Image */}
      <div className="relative">
        <img 
          src={item.imageUrl || "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=300&fit=crop"}
          alt={item.name}
          className={`w-full h-48 object-cover ${!isAvailable ? 'grayscale' : ''}`}
          data-testid={`menu-item-image-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
        />
        {!isAvailable && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <Badge variant="destructive" className="text-sm">
              Out of Stock
            </Badge>
          </div>
        )}
        {item.category && (
          <Badge 
            variant="secondary" 
            className="absolute top-2 left-2 text-xs"
            data-testid={`menu-item-category-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {item.category.name}
          </Badge>
        )}
      </div>

      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h4 
            className="text-lg font-semibold line-clamp-1"
            data-testid={`menu-item-name-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {item.name}
          </h4>
          <span 
            className={`text-lg font-bold ${isAvailable ? 'text-accent' : 'text-muted-foreground'}`}
            data-testid={`menu-item-price-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {formatCurrency(parseFloat(item.price))}
          </span>
        </div>
        
        {item.description && (
          <p 
            className="text-muted-foreground text-sm mb-4 line-clamp-2"
            data-testid={`menu-item-description-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
          >
            {item.description}
          </p>
        )}
        
        <Button 
          onClick={handleAddToCart}
          disabled={!isAvailable}
          className={`w-full ${isAvailable ? 'btn-accent' : 'bg-muted text-muted-foreground cursor-not-allowed'}`}
          data-testid={`button-add-to-cart-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
        >
          {isAvailable ? (
            <>
              <Plus className="h-4 w-4 mr-2" />
              Add to Cart
            </>
          ) : (
            "Out of Stock"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

import { Switch, Route, useLocation } from "wouter";
import { Settings, Eye, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import POSSystem from "./pos";
import OrdersManagement from "./orders";
import MenuManagement from "./menu";
import InventoryManagement from "./inventory";
import StaffManagement from "./staff";

const tabs = [
  { id: "pos", label: "POS System", path: "/admin/pos" },
  { id: "orders", label: "Orders", path: "/admin/orders" },
  { id: "menu", label: "Menu Management", path: "/admin/menu" },
  { id: "inventory", label: "Inventory", path: "/admin/inventory" },
  { id: "staff", label: "Staff", path: "/admin/staff" },
];

export default function AdminDashboard() {
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    setLocation("/admin/login");
  };

  const currentTab = tabs.find(tab => location.startsWith(tab.path))?.id || "pos";

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Admin Navigation */}
      <nav className="bg-card border-b border-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Settings className="h-5 w-5 text-primary-foreground" data-testid="admin-dashboard-logo" />
              </div>
              <h1 className="text-xl font-bold text-primary" data-testid="admin-dashboard-title">
                MerinBrew Admin
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-muted-foreground" data-testid="admin-user-info">
                Welcome, {user?.fullName}
              </span>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setLocation("/")}
                data-testid="button-customer-view"
              >
                <Eye className="h-4 w-4 mr-2" />
                Customer View
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Admin Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-border">
            <nav className="-mb-px flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => (
                <Button
                  key={tab.id}
                  variant="ghost"
                  onClick={() => setLocation(tab.path)}
                  className={`border-b-2 rounded-none px-1 py-2 whitespace-nowrap ${
                    currentTab === tab.id 
                      ? "admin-tab-active border-accent text-accent" 
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid={`tab-${tab.id}`}
                >
                  {tab.label}
                </Button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <Switch>
          <Route path="/admin/pos" component={POSSystem} />
          <Route path="/admin/orders" component={OrdersManagement} />
          <Route path="/admin/menu" component={MenuManagement} />
          <Route path="/admin/inventory" component={InventoryManagement} />
          <Route path="/admin/staff" component={StaffManagement} />
          <Route path="/admin/*">
            <POSSystem />
          </Route>
        </Switch>
      </div>
    </div>
  );
}

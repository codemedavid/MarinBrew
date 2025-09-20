import { Switch, Route, useLocation } from "wouter";
import { Settings, Eye, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import POSSystem from "./pos";
import OrdersManagement from "./orders";
import MenuManagement from "./menu";
import InventoryManagement from "./inventory";
import StaffManagement from "./staff";

const allTabs = [
  { id: "pos", label: "POS System", path: "/admin/pos", permission: "pos" },
  { id: "orders", label: "Orders", path: "/admin/orders", permission: "orders" },
  { id: "menu", label: "Menu Management", path: "/admin/menu", permission: "menu" },
  { id: "inventory", label: "Inventory", path: "/admin/inventory", permission: "inventory" },
  { id: "staff", label: "Staff", path: "/admin/staff", permission: "staff" },
];

export default function AdminDashboard() {
  const [location, setLocation] = useLocation();
  const { user, logout } = useAuth();

  // Filter tabs based on user permissions
  const tabs = allTabs.filter(tab => 
    user?.permissions?.includes(tab.permission) || user?.role === 'admin'
  );

  // Redirect to first available tab if on base /admin path
  if (location === "/admin" && tabs.length > 0) {
    setLocation(tabs[0].path);
    return null;
  }

  const handleLogout = () => {
    logout();
    setLocation("/admin/login");
  };

  const currentTab = tabs.find(tab => location.startsWith(tab.path))?.id || tabs[0]?.id || "pos";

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

        {/* Tab Content - Also check permissions for route access */}
        <Switch>
          {(user?.permissions?.includes('pos') || user?.role === 'admin') && (
            <Route path="/admin/pos" component={POSSystem} />
          )}
          {(user?.permissions?.includes('orders') || user?.role === 'admin') && (
            <Route path="/admin/orders" component={OrdersManagement} />
          )}
          {(user?.permissions?.includes('menu') || user?.role === 'admin') && (
            <Route path="/admin/menu" component={MenuManagement} />
          )}
          {(user?.permissions?.includes('inventory') || user?.role === 'admin') && (
            <Route path="/admin/inventory" component={InventoryManagement} />
          )}
          {(user?.permissions?.includes('staff') || user?.role === 'admin') && (
            <Route path="/admin/staff" component={StaffManagement} />
          )}
          <Route path="/admin/*">
            {/* Default to first available tab */}
            {tabs.length > 0 && tabs[0].id === 'pos' ? <POSSystem /> : 
             tabs.length > 0 && tabs[0].id === 'orders' ? <OrdersManagement /> :
             <div className="text-center text-muted-foreground" data-testid="no-access">
               No access to admin sections. Contact administrator.
             </div>}
          </Route>
        </Switch>
      </div>
    </div>
  );
}

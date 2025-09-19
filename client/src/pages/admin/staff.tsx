import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Edit, UserCheck, UserX, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertUserSchema, type User } from "@shared/schema";

const permissions = [
  { id: "pos", label: "POS Access" },
  { id: "orders", label: "Order Management" },
  { id: "menu", label: "Menu Management" },
  { id: "inventory", label: "Inventory Access" },
  { id: "staff", label: "Staff Management" },
];

const roles = [
  { value: "cashier", label: "Cashier" },
  { value: "barista", label: "Barista" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" },
];

export default function StaffManagement() {
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      fullName: "",
      email: "",
      role: "cashier" as const,
      permissions: [] as string[],
      isActive: true,
    },
  });

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/users", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff member created",
        description: "New staff member has been added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Creation failed",
        description: error.message || "Failed to create staff member",
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!editingUser) throw new Error("No user selected for editing");
      const response = await apiRequest("PUT", `/api/users/${editingUser.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff member updated",
        description: "Staff member has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setEditingUser(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update staff member",
      });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/users/${id}`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Staff status updated",
        description: "Staff member status has been updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update staff status",
      });
    },
  });

  const onSubmit = (data: any) => {
    if (editingUser) {
      updateUserMutation.mutate(data);
    } else {
      createUserMutation.mutate(data);
    }
  };

  const startEditing = (user: User) => {
    setEditingUser(user);
    form.reset({
      username: user.username,
      password: "", // Don't pre-fill password for security
      fullName: user.fullName,
      email: user.email || "",
      role: user.role,
      permissions: user.permissions || [],
      isActive: user.isActive,
    });
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="loading-spinner w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" data-testid="staff-management">
      {/* Add/Edit Staff Member */}
      <Card className="h-fit" data-testid="staff-form-card">
        <CardHeader>
          <CardTitle data-testid="staff-form-title">
            {editingUser ? "Edit Staff Member" : "Add Staff Member"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="staff-form">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="staff-fullname-label">Full Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter full name" data-testid="input-staff-fullname" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="staff-email-label">Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="Enter email address" data-testid="input-staff-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="staff-username-label">Username</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter username" data-testid="input-staff-username" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="staff-password-label">
                        Password {editingUser && "(leave blank to keep current)"}
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            {...field} 
                            type={showPassword ? "text" : "password"}
                            placeholder={editingUser ? "Leave blank to keep current" : "Enter password"}
                            data-testid="input-staff-password"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                            data-testid="toggle-staff-password"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Eye className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="staff-role-label">Role</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-staff-role">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="permissions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="staff-permissions-label">Permissions</FormLabel>
                    <div className="space-y-3" data-testid="staff-permissions-list">
                      {permissions.map((permission) => (
                        <div key={permission.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={permission.id}
                            checked={field.value?.includes(permission.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                field.onChange([...(field.value || []), permission.id]);
                              } else {
                                field.onChange((field.value || []).filter((p: string) => p !== permission.id));
                              }
                            }}
                            data-testid={`checkbox-permission-${permission.id}`}
                          />
                          <label htmlFor={permission.id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                            {permission.label}
                          </label>
                        </div>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  className="flex-1 btn-accent"
                  disabled={createUserMutation.isPending || updateUserMutation.isPending}
                  data-testid="button-submit-staff"
                >
                  {(createUserMutation.isPending || updateUserMutation.isPending) ? (
                    <div className="flex items-center space-x-2">
                      <div className="loading-spinner w-4 h-4" />
                      <span>{editingUser ? "Updating..." : "Creating..."}</span>
                    </div>
                  ) : (
                    editingUser ? "Update Staff Member" : "Add Staff Member"
                  )}
                </Button>
                
                {editingUser && (
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => {
                      setEditingUser(null);
                      form.reset();
                    }}
                    data-testid="button-cancel-edit-staff"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Staff Members List */}
      <Card className="h-fit" data-testid="staff-list-card">
        <CardHeader>
          <CardTitle data-testid="staff-list-title">Staff Members</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto" data-testid="staff-list">
            {users.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground" data-testid="no-staff-members">
                No staff members found
              </div>
            ) : (
              users.map((user) => (
                <div 
                  key={user.id} 
                  className="p-4 bg-muted rounded-lg"
                  data-testid={`staff-member-${user.username}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h4 className="font-semibold flex items-center gap-2" data-testid={`staff-name-${user.username}`}>
                        {user.fullName}
                        <Badge 
                          variant={user.isActive ? "default" : "destructive"}
                          className="text-xs"
                          data-testid={`staff-status-${user.username}`}
                        >
                          {user.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </h4>
                      <p className="text-sm text-muted-foreground" data-testid={`staff-role-${user.username}`}>
                        {roles.find(r => r.value === user.role)?.label} • {user.email || user.username}
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActiveMutation.mutate({ 
                          id: user.id, 
                          isActive: !user.isActive 
                        })}
                        disabled={toggleActiveMutation.isPending}
                        data-testid={`button-toggle-active-${user.username}`}
                      >
                        {user.isActive ? (
                          <UserX className="h-4 w-4 text-destructive" />
                        ) : (
                          <UserCheck className="h-4 w-4 text-green-600" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditing(user)}
                        data-testid={`button-edit-staff-${user.username}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p data-testid={`staff-permissions-${user.username}`}>
                      <strong>Permissions:</strong> {
                        user.permissions && user.permissions.length > 0 
                          ? user.permissions.map(p => permissions.find(perm => perm.id === p)?.label).join(", ")
                          : "None"
                      }
                    </p>
                    {user.createdAt && (
                      <p data-testid={`staff-created-${user.username}`}>
                        <strong>Created:</strong> {formatDate(user.createdAt)}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

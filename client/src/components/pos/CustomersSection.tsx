import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Calendar,
  ChevronRight,
  Clock,
  Crown,
  DollarSign,
  Edit,
  Eye,
  Mail,
  Phone,
  Plus,
  Search,
  ShoppingCart,
  Star,
  TrendingUp,
  User,
  Users,
} from "lucide-react";

interface CustomersSectionProps {
  customers: any[];
  orders: any[];
}

export function CustomersSection({ customers, orders }: CustomersSectionProps) {
  const [customerSearch, setCustomerSearch] = useState("");

  const filteredCustomers = customers.filter((c: any) => {
    return !customerSearch || c.name?.toLowerCase().includes(customerSearch.toLowerCase()) || c.email?.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone?.includes(customerSearch);
  });

  return (
              <div className="space-y-4">
                {/* Header with search and action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                  <h2 className="text-lg sm:text-xl font-bold text-foreground">Customer Management</h2>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:flex-none">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input 
                        placeholder="Search customers..." 
                        className="w-full sm:w-64 bg-background border text-foreground pl-10 min-h-[44px] sm:h-9"
                        value={customerSearchQuery}
                        onChange={(e) => setCustomerSearchQuery(e.target.value)}
                        data-testid="input-customer-search"
                      />
                    </div>
                    <Button 
                      className="bg-[#C8A661] hover:bg-[#9A7209] min-h-[44px] sm:h-9"
                      onClick={() => setNewCustomerOpen(true)}
                      data-testid="button-new-customer"
                    >
                      <UserPlus className="w-4 h-4 mr-1" />
                      New Customer
                    </Button>
                  </div>
                </div>

                {/* Stats Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <Card className="bg-gradient-to-br from-primary to-primary/90 border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Customers</p>
                        <p className="text-3xl font-black text-foreground" data-testid="stat-total-customers">{customers.length}</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <Users className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Active</p>
                        <p className="text-3xl font-black text-green-400" data-testid="stat-active-customers">
                          {customers.filter((c: any) => c.status === "active").length}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Inactive</p>
                        <p className="text-3xl font-black text-[#C8A661]" data-testid="stat-inactive-customers">
                          {customers.filter((c: any) => c.status === "inactive").length}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <AlertCircle className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Revenue</p>
                        <p className="text-2xl font-black text-[#C8A661]" data-testid="stat-total-revenue">
                          ${customers.reduce((sum: number, c: any) => sum + c.lifetimeValue, 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Customer Cards Grid */}
                {customersLoading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 text-[#C8A661] animate-spin" />
                      <p className="text-muted-foreground text-sm">Loading customers...</p>
                    </div>
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-full bg-[#1e3a5f]/50 flex items-center justify-center mx-auto mb-4">
                        <Users className="w-8 h-8 text-[#C8A661]" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2">
                        {customerSearchQuery ? "No customers found" : "No customers yet"}
                      </h3>
                      <p className="text-muted-foreground text-sm mb-4">
                        {customerSearchQuery 
                          ? "Try adjusting your search query" 
                          : "Add your first customer to get started"}
                      </p>
                      {!customerSearchQuery && (
                        <Button 
                          className="bg-[#C8A661] hover:bg-[#9A7209]"
                          onClick={() => setNewCustomerOpen(true)}
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Add First Customer
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    {filteredCustomers.map((customer: any) => (
                      <Card 
                        key={customer.id} 
                        className="bg-card border hover:border-[#C8A661]/50 transition-colors"
                        data-testid={`card-customer-${customer.id}`}
                      >
                        <CardContent className="p-4">
                          {/* Customer Header */}
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="w-12 h-12">
                                <AvatarFallback className="bg-[#1e3a5f] text-white font-bold">
                                  {customer.contactName.split(" ").map((n: string) => n[0]).join("").substring(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-bold text-foreground" data-testid={`text-customer-name-${customer.id}`}>
                                  {customer.contactName}
                                </p>
                                <p className="text-xs text-muted-foreground">{customer.accountName}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge 
                                className={customer.status === "active" 
                                  ? "bg-green-500/20 text-green-400" 
                                  : "bg-red-500/20 text-red-400"
                                }
                                data-testid={`badge-customer-status-${customer.id}`}
                              >
                                {customer.status === "active" ? "Active" : "Inactive"}
                              </Badge>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground/70 hover:text-foreground" aria-label="More options">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          {/* Customer Stats */}
                          <div className="grid grid-cols-2 gap-3 mb-4">
                            <div className="bg-background rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-1">
                                <ShoppingCart className="w-3 h-3 text-muted-foreground/70" />
                                <p className="text-xs text-muted-foreground">Orders</p>
                              </div>
                              <p className="text-xl font-bold text-foreground" data-testid={`text-customer-orders-${customer.id}`}>
                                {customer.orderCount}
                              </p>
                            </div>
                            <div className="bg-background rounded-lg p-3">
                              <div className="flex items-center gap-2 mb-1">
                                <DollarSign className="w-3 h-3 text-[#C8A661]" />
                                <p className="text-xs text-muted-foreground">Lifetime Value</p>
                              </div>
                              <p className="text-xl font-bold text-[#C8A661]" data-testid={`text-customer-revenue-${customer.id}`}>
                                ${customer.lifetimeValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>

                          {/* Contact Info */}
                          <div className="space-y-2 text-sm">
                            {customer.phone && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Phone className="w-3.5 h-3.5" />
                                <span>{customer.phone}</span>
                              </div>
                            )}
                            {customer.email && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <Mail className="w-3.5 h-3.5" />
                                <span className="truncate">{customer.email}</span>
                              </div>
                            )}
                            {customer.address && (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <MapPin className="w-3.5 h-3.5" />
                                <span className="truncate">{customer.address}</span>
                              </div>
                            )}
                          </div>

                          {/* Footer with Last Visit */}
                          <div className="mt-4 pt-3 border-t border flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground/70">
                              <Clock className="w-3 h-3" />
                              <span>Last visit: {customer.lastVisit}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-foreground" aria-label="View customer">
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-[#C8A661]" aria-label="Edit customer">
                                <Edit className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
  );
}

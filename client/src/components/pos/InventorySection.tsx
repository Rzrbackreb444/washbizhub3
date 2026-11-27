import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  ChevronRight,
  DollarSign,
  Edit,
  Eye,
  Package,
  Plus,
  Search,
  ShoppingCart,
  TrendingDown,
} from "lucide-react";

interface InventorySectionProps {
  inventory: any[];
}

export function InventorySection({ inventory }: InventorySectionProps) {
  const [inventorySearch, setInventorySearch] = useState("");

  const filteredInventory = inventory.filter((item: any) => {
    return !inventorySearch || item.name?.toLowerCase().includes(inventorySearch.toLowerCase()) || item.sku?.toLowerCase().includes(inventorySearch.toLowerCase());
  });

  return (
              <div className="space-y-4" data-testid="inventory-section">
                {/* Header with Search and Actions */}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">Parts Inventory</h2>
                    <p className="text-muted-foreground text-sm">Manage parts, supplies, and equipment inventory</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input
                        placeholder="Search parts, SKU, vendor..."
                        className="w-72 bg-background border text-foreground pl-10 h-9"
                        value={inventorySearchQuery}
                        onChange={(e) => setInventorySearchQuery(e.target.value)}
                        data-testid="input-inventory-search"
                      />
                    </div>
                    <Select value={inventoryCategoryFilter} onValueChange={setInventoryCategoryFilter}>
                      <SelectTrigger className="w-40 bg-background border text-foreground h-9" data-testid="select-inventory-category">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="Parts">Parts</SelectItem>
                        <SelectItem value="Supplies">Supplies</SelectItem>
                        <SelectItem value="Chemicals">Chemicals</SelectItem>
                        <SelectItem value="Equipment">Equipment</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button 
                      className="bg-[#C8A661] hover:bg-[#9A7209] text-white h-9" 
                      onClick={() => setNewPartOpen(true)}
                      data-testid="button-new-part"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      New Part
                    </Button>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {/* Total Items */}
                  <Card className="bg-card border" data-testid="card-total-items">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-muted-foreground text-xs sm:text-xs uppercase tracking-wide mb-1">Total Items</p>
                          <p className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-total-inventory-items">
                            {inventoryStats.totalItems}
                          </p>
                        </div>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Total Value */}
                  <Card className="bg-card border" data-testid="card-total-value">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-muted-foreground text-xs sm:text-xs uppercase tracking-wide mb-1">Total Value</p>
                          <p className="text-2xl sm:text-3xl font-bold text-[#C8A661]" data-testid="text-total-inventory-value">
                            ${inventoryStats.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </p>
                        </div>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                          <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-[#C8A661]" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Low Stock Alerts */}
                  <Card className="bg-card border" data-testid="card-low-stock">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-muted-foreground text-xs sm:text-xs uppercase tracking-wide mb-1">Low Stock Alerts</p>
                          <p className="text-2xl sm:text-3xl font-bold text-[#C8A661]" data-testid="text-low-stock-count">
                            {inventoryStats.lowStockCount}
                          </p>
                        </div>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                          <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6 text-[#C8A661]" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Out of Stock */}
                  <Card className="bg-card border" data-testid="card-out-of-stock">
                    <CardContent className="p-3 sm:p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-muted-foreground text-xs sm:text-xs uppercase tracking-wide mb-1">Out of Stock</p>
                          <p className="text-2xl sm:text-3xl font-bold text-red-400" data-testid="text-out-of-stock-count">
                            {inventoryStats.outOfStockCount}
                          </p>
                        </div>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-red-500/20 flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5 sm:w-6 sm:h-6 text-red-400" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Inventory Table */}
                <Card className="bg-card border" data-testid="card-inventory-table">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-foreground text-lg flex items-center gap-2">
                      <Package className="w-5 h-5 text-[#C8A661]" />
                      Inventory Items
                      <Badge className="bg-muted/50 text-muted-foreground ml-2">{filteredInventory.length} items</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {inventoryLoading ? (
                      <div className="flex items-center justify-center py-12">
                        <RefreshCw className="w-6 h-6 animate-spin text-[#C8A661]" />
                        <span className="ml-2 text-muted-foreground">Loading inventory...</span>
                      </div>
                    ) : filteredInventory.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12">
                        <Package className="w-12 h-12 text-muted-foreground/20 mb-3" />
                        <p className="text-muted-foreground text-sm">
                          {inventorySearchQuery || inventoryCategoryFilter !== "all" 
                            ? "No items match your search criteria" 
                            : "No inventory items yet"}
                        </p>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-3 border-[#C8A661] text-[#C8A661] hover:bg-[#C8A661] hover:text-foreground"
                          onClick={() => setNewPartOpen(true)}
                          data-testid="button-add-first-part"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add Your First Part
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full" data-testid="table-inventory">
                          <thead>
                            <tr className="border-b border">
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Part Name / SKU</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Qty / Reorder</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Unit Price</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Value</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Vendor / Location</th>
                              <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
                              <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredInventory.map((item: any) => {
                              const stockStatus = getStockStatus(item.quantityOnHand, item.reorderPoint);
                              const totalValue = item.quantityOnHand * item.unitCost;
                              return (
                                <tr 
                                  key={item.id} 
                                  className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                                  data-testid={`row-inventory-${item.id}`}
                                >
                                  <td className="py-3 px-4">
                                    <div>
                                      <p className="text-white font-medium" data-testid={`text-part-name-${item.id}`}>{item.partName}</p>
                                      <p className="text-muted-foreground/70 text-xs" data-testid={`text-part-sku-${item.id}`}>{item.partNumber}</p>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <Badge 
                                      className={`
                                        ${item.category === "Parts" ? "bg-blue-500/20 text-blue-400" : ""}
                                        ${item.category === "Supplies" ? "bg-purple-500/20 text-purple-400" : ""}
                                        ${item.category === "Chemicals" ? "bg-emerald-500/20 text-emerald-400" : ""}
                                        ${item.category === "Equipment" ? "bg-[#C8A661]/20 text-[#C8A661]" : ""}
                                      `}
                                      data-testid={`badge-category-${item.id}`}
                                    >
                                      {item.category}
                                    </Badge>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-2">
                                      <span className={`font-bold ${item.quantityOnHand === 0 ? 'text-red-400' : item.quantityOnHand <= item.reorderPoint ? 'text-[#C8A661]' : 'text-white'}`} data-testid={`text-quantity-${item.id}`}>
                                        {item.quantityOnHand}
                                      </span>
                                      <span className="text-muted-foreground/50">/</span>
                                      <span className="text-muted-foreground text-sm" data-testid={`text-reorder-${item.id}`}>{item.reorderPoint}</span>
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-white" data-testid={`text-unit-price-${item.id}`}>
                                      ${item.unitCost.toFixed(2)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <span className="text-[#C8A661] font-medium" data-testid={`text-total-value-${item.id}`}>
                                      ${totalValue.toFixed(2)}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div>
                                      <p className="text-muted-foreground text-sm" data-testid={`text-vendor-${item.id}`}>
                                        {item.manufacturer || item.preferredVendorId || "-"}
                                      </p>
                                      {item.binLocation && (
                                        <p className="text-muted-foreground/70 text-xs flex items-center gap-1">
                                          <MapPin className="w-3 h-3" />
                                          {item.binLocation}
                                        </p>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <Badge 
                                      className={stockStatus.color}
                                      data-testid={`badge-stock-status-${item.id}`}
                                    >
                                      {stockStatus.label}
                                    </Badge>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1">
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-foreground" aria-label="View item">
                                        <Eye className="w-3.5 h-3.5" />
                                      </Button>
                                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground/70 hover:text-[#C8A661]" aria-label="Edit item">
                                        <Edit className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
  );
}

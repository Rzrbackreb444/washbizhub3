import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Ban,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  DollarSign,
  Edit,
  Eye,
  Filter,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  Truck,
  User,
  Zap,
} from "lucide-react";

interface OrdersSectionProps {
  orders: any[];
  settingsForm: any;
  updateOrderStatusMutation: any;
}

export function OrdersSection({ orders, settingsForm, updateOrderStatusMutation }: OrdersSectionProps) {
  const [orderFilter, setOrderFilter] = useState("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const filteredOrders = orders.filter((o: any) => {
    const matchesFilter = orderFilter === "all" || o.status === orderFilter;
    const matchesSearch = !orderSearch || o.orderNumber?.toLowerCase().includes(orderSearch.toLowerCase()) || o.customerName?.toLowerCase().includes(orderSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-white">Order Management</h2>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="S.O.A.P. tip" data-testid="tooltip-soap-orders">
                          <Lightbulb className="w-4 h-4 text-[#C8A661]" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs" style={{ background: "#09152B", border: "1px solid rgba(200,166,97,0.2)" }}>
                        <div className="space-y-1">
                          <p className="font-semibold text-[#C8A661] flex items-center gap-1">
                            <Lightbulb className="w-3 h-3" /> S.O.A.P. Tip
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <strong>Observe Customers:</strong> Watch order patterns to identify peak times and popular services. Use this data to optimize staffing and pricing.
                          </p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                      <Input
                        placeholder="Search orders..."
                        className="pl-9 w-64 h-9 text-white placeholder:text-white/30"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                        data-testid="input-search-orders"
                      />
                    </div>
                    <Select defaultValue="all">
                      <SelectTrigger className="w-32 h-9 text-white" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }} data-testid="select-order-status">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="weighing">Weighing</SelectItem>
                        <SelectItem value="washing">Washing</SelectItem>
                        <SelectItem value="drying">Drying</SelectItem>
                        <SelectItem value="folding">Folding</SelectItem>
                        <SelectItem value="ready">Ready</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button className="bg-[#C8A661] hover:bg-[#9A7209] h-9" onClick={() => setNewOrderOpen(true)}>
                      <Plus className="w-4 h-4 mr-1" />
                      New Order
                    </Button>
                  </div>
                </div>

                {/* WDF Order Status Pipeline - Visual Overview */}
                <div className="rounded-xl" style={{ background: "#09152B", border: "1px solid rgba(200,166,97,0.15)" }}>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#C8A661]" />
                        WDF Order Pipeline
                      </h3>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-white/8 text-white/50 border-white/10 text-xs no-default-active-elevate">
                          {orders.filter(o => o.status !== "completed" && o.status !== "cancelled").length} Active
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      {[
                        { key: "intake", label: "Intake", icon: Package, color: "bg-white/30" },
                        { key: "weighing", label: "Weighing", icon: Scale, color: "bg-[#C8A661]/70" },
                        { key: "washing", label: "Washing", icon: Droplets, color: "bg-[#C8A661]/80" },
                        { key: "drying", label: "Drying", icon: Wind, color: "bg-[#C8A661]/90" },
                        { key: "folding", label: "Folding", icon: Shirt, color: "bg-[#C8A661]" },
                        { key: "ready", label: "Ready", icon: CheckCircle2, color: "bg-emerald-500" },
                        { key: "picked_up", label: "Picked Up", icon: UserCheck, color: "bg-emerald-600" },
                      ].map((stage, idx, arr) => {
                        const stageCount = orders.filter(o => {
                          if (stage.key === "intake") return o.status === "pending";
                          if (stage.key === "picked_up") return o.status === "completed";
                          return o.status === stage.key;
                        }).length;
                        const StageIcon = stage.icon;
                        return (
                          <div key={stage.key} className="flex items-center flex-1">
                            <div className="flex flex-col items-center flex-1">
                              <div 
                                className={`relative w-12 h-12 rounded-full ${stage.color}/20 flex items-center justify-center cursor-pointer hover:${stage.color}/30 transition-colors group`}
                                data-testid={`pipeline-stage-${stage.key}`}
                              >
                                <StageIcon className={`w-5 h-5 ${stage.color.replace('bg-', 'text-')}`} />
                                {stageCount > 0 && (
                                  <span className={`absolute -top-1 -right-1 w-5 h-5 rounded-full ${stage.color} text-white text-xs flex items-center justify-center font-bold`}>
                                    {stageCount}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-white/40 mt-1 text-center">{stage.label}</span>
                            </div>
                            {idx < arr.length - 1 && (
                              <div className="flex-shrink-0 w-8 h-0.5 -mt-4" style={{ background: "rgba(200,166,97,0.2)" }} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Orders Table with Enhanced Features */}
                <div className="rounded-xl overflow-hidden overflow-x-auto" style={{ background: "#09152B", border: "1px solid rgba(200,166,97,0.15)" }}>
                  <table className="w-full text-sm min-w-[600px]">
                    <thead style={{ background: "rgba(255,255,255,0.03)" }}>
                      <tr>
                        <th className="text-left p-3 text-white/40 font-medium">Order #</th>
                        <th className="text-left p-3 text-white/40 font-medium">Customer</th>
                        <th className="text-left p-3 text-white/40 font-medium">Type</th>
                        <th className="text-right p-3 text-white/40 font-medium">Weight</th>
                        <th className="text-right p-3 text-white/40 font-medium">Total</th>
                        <th className="text-center p-3 text-white/40 font-medium">Status</th>
                        <th className="text-center p-3 text-white/40 font-medium">Time</th>
                        <th className="text-right p-3 text-white/40 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order, idx) => (
                        <tr 
                          key={order.id} 
                          className={`cursor-pointer transition-colors ${selectedOrderId === order.id ? '' : 'hover:bg-white/3'}`}
                          style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: selectedOrderId === order.id ? "rgba(200,166,97,0.08)" : (idx % 2 === 1 ? "rgba(255,255,255,0.015)" : "transparent") }}
                          onClick={() => {
                            setSelectedOrderId(order.id);
                            setOrderDetailOpen(true);
                          }}
                          data-testid={`order-row-${order.id}`}
                        >
                          <td className="p-3 font-mono text-white/60">{order.transactionNumber}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="w-7 h-7">
                                <AvatarFallback className="text-[#09152B] text-xs font-bold" style={{ background: "#C8A661" }}>
                                  {order.customerName.split(" ").map(n => n[0]).join("")}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-white/80">{order.customerName}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2 text-white/50">
                              {getOrderTypeIcon(order.orderType)}
                              <div className="flex flex-col gap-0.5">
                                <span className="capitalize text-sm">{order.orderType.replace(/_/g, " ")}</span>
                                {order.serviceTier && order.serviceTier !== "regular" && (
                                  <Badge 
                                    className={`text-xs w-fit ${
                                      order.serviceTier === "express_24hr" 
                                        ? "bg-[#C8A661]/20 text-[#C8A661]" 
                                        : "bg-red-500/20 text-red-400"
                                    }`}
                                  >
                                    {order.serviceTier === "express_24hr" ? "Express 24hr" : "Same Day Rush"}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-right text-foreground">{order.weight !== "-" ? `${order.weight} lbs` : "-"}</td>
                          <td className="p-3 text-right font-bold text-[#C8A661]">${order.total}</td>
                          <td className="p-3 text-center">
                            <Badge className={getStatusColor(order.status)}>
                              {order.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-center text-muted-foreground">{order.time}</td>
                          <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-muted-foreground hover:text-foreground" 
                                aria-label="View order"
                                onClick={() => {
                                  setSelectedOrderId(order.id);
                                  setOrderDetailOpen(true);
                                }}
                                data-testid={`button-view-order-${order.id}`}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" aria-label="Edit order">
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-7 w-7 text-muted-foreground hover:text-[#C8A661]" 
                                aria-label="Weigh order"
                                data-testid={`button-weigh-order-${order.id}`}
                              >
                                <Scale className="w-4 h-4" />
                              </Button>
                              {order.paymentStatus !== 'paid' && (
                                <Button size="sm" className="bg-green-600 text-white text-xs h-7" data-testid={`button-pay-${order.id}`}
                                  onClick={() => {
                                    setPaymentOrderId(order.id);
                                    setPaymentAmount(Math.round(parseFloat(order.total || '0') * 100));
                                    setPaymentTab("cash");
                                    setStripeClientSecret(null);
                                    setPaymentModalOpen(true);
                                  }}>
                                  <CreditCard className="w-3 h-3 mr-1" />Collect Payment
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Order Detail Panel (shown when order is selected) */}
                {selectedOrderId && orderDetailOpen && (() => {
                  const selectedOrder = orders.find(o => o.id === selectedOrderId);
                  if (!selectedOrder) return null;
                  
                  const pipelineStages = [
                    { key: "pending", label: "Intake", icon: Package },
                    { key: "weighing", label: "Weighing", icon: Scale },
                    { key: "washing", label: "Washing", icon: Droplets },
                    { key: "drying", label: "Drying", icon: Wind },
                    { key: "folding", label: "Folding", icon: Shirt },
                    { key: "ready", label: "Ready", icon: CheckCircle2 },
                    { key: "completed", label: "Picked Up", icon: UserCheck },
                  ];
                  
                  const currentStageIdx = pipelineStages.findIndex(s => s.key === selectedOrder.status);
                  
                  const foldingItems = [
                    { id: "shirts", label: "Shirts folded", icon: Shirt },
                    { id: "pants", label: "Pants folded", icon: Shirt },
                    { id: "towels", label: "Towels folded", icon: Layers },
                    { id: "sheets", label: "Sheets folded", icon: Layers },
                    { id: "delicates", label: "Delicates handled", icon: Sparkles },
                    { id: "special", label: "Special items", icon: Star },
                  ];
                  
                  const orderChecklist = foldingChecklist[selectedOrderId] || {};
                  const completedItems = Object.values(orderChecklist).filter(item => item.checked).length;
                  const checklistProgress = (completedItems / foldingItems.length) * 100;
                  
                  return (
                    <Card className="bg-card/90 backdrop-blur border border-[#C8A661]/30" data-testid="order-detail-panel">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Package className="w-5 h-5 text-[#C8A661]" />
                            Order {selectedOrder.transactionNumber}
                          </CardTitle>
                          <Button 
                            variant="ghost" 
                            size="icon" aria-label="Close order detail"
                            onClick={() => {
                              setSelectedOrderId(null);
                              setOrderDetailOpen(false);
                            }}
                            data-testid="button-close-order-detail"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-sm text-muted-foreground">{selectedOrder.customerName}</p>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Status Pipeline Visual */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Order Progress</h4>
                          <div className="relative">
                            <div className="flex items-center justify-between">
                              {pipelineStages.map((stage, idx) => {
                                const StageIcon = stage.icon;
                                const isCompleted = idx < currentStageIdx;
                                const isCurrent = idx === currentStageIdx;
                                const isPending = idx > currentStageIdx;
                                
                                return (
                                  <div key={stage.key} className="flex flex-col items-center flex-1 relative">
                                    <Button
                                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                                        isCompleted ? 'bg-green-500 text-white' :
                                        isCurrent ? 'bg-[#C8A661] text-white animate-pulse' :
                                        'bg-muted text-muted-foreground'
                                      }`}
                                      onClick={() => {
                                        if (!isCompleted && !isCurrent) {
                                          updateOrderStatusMutation.mutate({ 
                                            orderId: selectedOrderId, 
                                            status: stage.key 
                                          });
                                        }
                                      }}
                                      data-testid={`button-stage-${stage.key}`}
                                    >
                                      {isCompleted ? <Check className="w-4 h-4" /> : <StageIcon className="w-4 h-4" />}
                                    </Button>
                                    <span className={`text-[9px] mt-1 text-center ${isCurrent ? 'text-[#C8A661] font-semibold' : 'text-muted-foreground'}`}>
                                      {stage.label}
                                    </span>
                                    {idx < pipelineStages.length - 1 && (
                                      <div className={`absolute top-5 left-1/2 w-full h-0.5 ${isCompleted ? 'bg-green-500' : 'bg-muted'}`} style={{ transform: 'translateX(50%)' }} />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Weight & Price Tracking */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                            <Scale className="w-3 h-3" />
                            Weight & Pricing
                          </h4>
                          <div className="bg-background rounded-lg p-3 space-y-2">
                            {/* Service Tier Display */}
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm text-muted-foreground">Service Tier:</span>
                              <Badge 
                                className={`${
                                  selectedOrder.serviceTier === "express_24hr" 
                                    ? "bg-[#C8A661]/20 text-[#C8A661]" 
                                    : selectedOrder.serviceTier === "same_day_rush" 
                                      ? "bg-red-500/20 text-red-400"
                                      : "bg-slate-500/20 text-slate-300"
                                }`}
                              >
                                {selectedOrder.serviceTier === "express_24hr" ? "Express 24hr (+25%)" : 
                                 selectedOrder.serviceTier === "same_day_rush" ? "Same Day Rush (+75%)" : 
                                 "Regular"}
                              </Badge>
                            </div>
                            
                            <div className="flex items-center justify-between">
                              <span className="text-sm text-muted-foreground">Recorded Weight:</span>
                              <span className="text-lg font-bold text-foreground">{selectedOrder.weight !== "-" ? `${selectedOrder.weight} lbs` : "Not weighed"}</span>
                            </div>
                            <div className="flex items-center justify-between border-t border-border/50 pt-2">
                              <span className="text-sm text-muted-foreground">Base Rate:</span>
                              <span className="text-sm font-medium text-foreground">${settingsForm.pricePerPound || "1.50"}/lb</span>
                            </div>
                            
                            {selectedOrder.serviceTier && selectedOrder.serviceTier !== "regular" && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground flex items-center gap-1">
                                  <Zap className="w-3 h-3 text-[#C8A661]" />
                                  Tier Multiplier:
                                </span>
                                <span className="text-sm font-medium text-[#C8A661]">
                                  {selectedOrder.serviceTier === "express_24hr" ? "1.25×" : "1.75×"}
                                </span>
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between border-t border-border/50 pt-2">
                              <span className="text-sm font-semibold text-foreground">Order Total:</span>
                              <span className="text-lg font-bold text-[#C8A661]">${selectedOrder.total}</span>
                            </div>

                            {/* Payment Section */}
                            <div className="pt-4 border-t border-border/50 space-y-3">
                              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                                <CreditCard className="w-3 h-3" />
                                Payment Method
                              </h4>
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  variant={paymentMethod === "cash" ? "default" : "outline"}
                                  className={paymentMethod === "cash" ? "bg-[#C8A661] text-[#09152B]" : ""}
                                  onClick={() => setPaymentMethod("cash")}
                                  data-testid="button-pay-cash"
                                >
                                  <Coins className="w-4 h-4 mr-2" />
                                  Cash
                                </Button>
                                <Button
                                  variant={paymentMethod === "card" ? "default" : "outline"}
                                  className={paymentMethod === "card" ? "bg-[#C8A661] text-[#09152B]" : ""}
                                  onClick={() => setPaymentMethod("card")}
                                  data-testid="button-pay-card"
                                >
                                  <CreditCard className="w-4 h-4 mr-2" />
                                  Card
                                </Button>
                              </div>

                              <Button
                                className="w-full bg-[#22C55E] hover:bg-[#16a34a] text-white font-bold"
                                onClick={() => processPaymentMutation.mutate({ orderId: selectedOrderId!, method: paymentMethod })}
                                disabled={processPaymentMutation.isPending}
                                data-testid="button-process-payment"
                              >
                                {processPaymentMutation.isPending ? (
                                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                  <DollarSign className="w-4 h-4 mr-2" />
                                )}
                                {paymentMethod === "card" ? "Charge Card" : "Mark as Paid"}
                              </Button>

                              {clientSecret && (
                                <div className="p-3 bg-[#C8A661]/10 border border-[#C8A661]/30 rounded-lg space-y-2">
                                  <p className="text-xs text-[#C8A661] font-medium flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    Stripe Payment Intent Created
                                  </p>
                                  <Button 
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs"
                                    onClick={() => handleStripePayment(clientSecret)}
                                    disabled={isStripeLoading}
                                  >
                                    {isStripeLoading ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <CreditCard className="w-3 h-3 mr-2" />}
                                    Confirm Card Transaction
                                  </Button>
                                </div>
                              )}
                            </div>

                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full mt-2 border-[#C8A661]/50 text-[#C8A661] hover:bg-[#C8A661]/10"
                              data-testid="button-add-weight-adjustment"
                            >
                              <Scale className="w-3 h-3 mr-2" />
                              Update Weight
                            </Button>
                          </div>
                        </div>

                        {/* Folding Checklist */}
                        <Collapsible>
                          <CollapsibleTrigger asChild>
                            <div className="flex items-center justify-between cursor-pointer p-2 rounded-lg hover:bg-muted/30">
                              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                                <ListChecks className="w-3 h-3" />
                                Folding Checklist
                              </h4>
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-[#C8A661] transition-all" 
                                    style={{ width: `${checklistProgress}%` }} 
                                  />
                                </div>
                                <span className="text-xs text-muted-foreground">{completedItems}/{foldingItems.length}</span>
                                <ChevronDown className="w-4 h-4 text-muted-foreground" />
                              </div>
                            </div>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="space-y-2 mt-2">
                              {foldingItems.map(item => {
                                const itemState = orderChecklist[item.id] || { checked: false, notes: "" };
                                const ItemIcon = item.icon;
                                return (
                                  <div 
                                    key={item.id} 
                                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${itemState.checked ? 'bg-green-500/10' : 'bg-muted/30'}`}
                                  >
                                    <Checkbox
                                      checked={itemState.checked}
                                      onCheckedChange={(checked) => {
                                        setFoldingChecklist(prev => ({
                                          ...prev,
                                          [selectedOrderId]: {
                                            ...prev[selectedOrderId],
                                            [item.id]: { ...itemState, checked: !!checked }
                                          }
                                        }));
                                      }}
                                      data-testid={`checkbox-${item.id}`}
                                    />
                                    <ItemIcon className={`w-4 h-4 ${itemState.checked ? 'text-green-500' : 'text-muted-foreground'}`} />
                                    <span className={`flex-1 text-sm ${itemState.checked ? 'text-green-500 line-through' : 'text-foreground'}`}>
                                      {item.label}
                                    </span>
                                    <Input
                                      placeholder="Notes..."
                                      className="h-7 w-32 text-xs bg-background"
                                      value={itemState.notes}
                                      onChange={(e) => {
                                        setFoldingChecklist(prev => ({
                                          ...prev,
                                          [selectedOrderId]: {
                                            ...prev[selectedOrderId],
                                            [item.id]: { ...itemState, notes: e.target.value }
                                          }
                                        }));
                                      }}
                                      data-testid={`input-notes-${item.id}`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </CollapsibleContent>
                        </Collapsible>

                        {/* Quick Actions */}
                        <div className="flex gap-2 pt-2 border-t border-border/50">
                          <Button 
                            className="flex-1 bg-[#C8A661] hover:bg-[#9A7209]"
                            onClick={() => {
                              const nextStageIdx = currentStageIdx + 1;
                              if (nextStageIdx < pipelineStages.length) {
                                updateOrderStatusMutation.mutate({
                                  orderId: selectedOrderId,
                                  status: pipelineStages[nextStageIdx].key
                                });
                              }
                            }}
                            disabled={currentStageIdx >= pipelineStages.length - 1}
                            data-testid="button-advance-stage"
                          >
                            <ArrowRight className="w-4 h-4 mr-1" />
                            Advance Stage
                          </Button>
                          <Button variant="outline" className="border-muted-foreground/30">
                            <Printer className="w-4 h-4 mr-1" />
                            Print Tag
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}
              </div>
  );
}

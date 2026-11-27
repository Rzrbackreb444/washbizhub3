import { useState } from "react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PremiumProgressBar } from "@/components/premium-components";
import { SortableStopCard } from "./SortableStopCard";
import {
  Activity,
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  Droplets,
  GripVertical,
  Mail,
  MapPin,
  MapPinned,
  Navigation,
  Package,
  Pause,
  Phone,
  Play,
  Plus,
  Route,
  Search,
  SendHorizontal,
  Truck,
  User,
  Users,
  Zap,
} from "lucide-react";

interface RoutesSectionProps {
  routes: any[];
  selectedRouteId: string | null;
  setSelectedRouteId: (v: string | null) => void;
  selectedRouteData: any;
  dndSensors: any;
  handleDragEnd: (event: DragEndEvent) => void;
  sendNotificationMutation: any;
}

export function RoutesSection({
  routes,
  selectedRouteId,
  setSelectedRouteId,
  selectedRouteData,
  dndSensors,
  handleDragEnd,
  sendNotificationMutation,
}: RoutesSectionProps) {
  return (
              <div className="space-y-4">
                {/* Header with search and action */}
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-foreground">Route Management</h2>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                      <Input 
                        placeholder="Search routes..." 
                        className="w-64 bg-background border text-foreground pl-10 h-9"
                        value={routeSearchQuery}
                        onChange={(e) => setRouteSearchQuery(e.target.value)}
                        data-testid="input-route-search"
                      />
                    </div>
                    <Button 
                      className="bg-[#C8A661] hover:bg-[#9A7209] h-9"
                      onClick={() => setNewRouteOpen(true)}
                      data-testid="button-new-route"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      New Route
                    </Button>
                  </div>
                </div>

                {/* Real-time Status Panel */}
                <Card className="bg-card/80 backdrop-blur border border-[#C8A661]/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[#C8A661]" />
                        Live Route Status
                      </h3>
                      <Badge className="bg-green-500/20 text-green-400 text-xs">
                        <span className="w-2 h-2 rounded-full bg-green-400 mr-1.5 animate-pulse"></span>
                        Real-time
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-4">
                      <div className="bg-background rounded-lg p-2 sm:p-3 text-center">
                        <p className="text-lg sm:text-2xl font-bold text-blue-400">{routeStatusCounts.active}</p>
                        <p className="text-xs sm:text-xs text-muted-foreground">Active Routes</p>
                      </div>
                      <div className="bg-background rounded-lg p-2 sm:p-3 text-center">
                        <p className="text-lg sm:text-2xl font-bold text-foreground">
                          {routes.reduce((acc: number, r: any) => acc + (r.completedStops || 0), 0)}/{routes.reduce((acc: number, r: any) => acc + (r.totalStops || 0), 0)}
                        </p>
                        <p className="text-xs sm:text-xs text-muted-foreground">Stops Done</p>
                      </div>
                      <div className="bg-background rounded-lg p-2 sm:p-3 text-center">
                        <p className="text-lg sm:text-2xl font-bold text-green-400">94%</p>
                        <p className="text-xs sm:text-xs text-muted-foreground">On-Time Rate</p>
                      </div>
                      <div className="bg-background rounded-lg p-2 sm:p-3 text-center">
                        <p className="text-lg sm:text-2xl font-bold text-[#C8A661]">{routes.filter((r: any) => r.status === 'in_progress').length > 0 ? 2 : 0}</p>
                        <p className="text-xs sm:text-xs text-muted-foreground flex items-center justify-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Late Alerts
                        </p>
                      </div>
                      <div className="bg-background rounded-lg p-2 sm:p-3 text-center col-span-2 sm:col-span-1">
                        <p className="text-lg sm:text-2xl font-bold text-[#C8A661]">
                          ${routes.reduce((acc: number, r: any) => acc + (r.estimatedRevenue || 0), 0).toFixed(0)}
                        </p>
                        <p className="text-xs sm:text-xs text-muted-foreground">Est. Revenue</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Route Efficiency Analysis */}
                {(() => {
                  const totalStops = routes.reduce((a: number, r: any) => a + (r.totalStops || 0), 0);
                  const completedStops = routes.reduce((a: number, r: any) => a + (r.completedStops || 0), 0);
                  const totalRevenue = routes.reduce((a: number, r: any) => a + (r.estimatedRevenue || 0), 0);
                  const completionRate = totalStops > 0 ? (completedStops / totalStops * 100) : 0;
                  const revenuePerStop = totalStops > 0 ? totalRevenue / totalStops : 0;
                  const effGrade = completionRate >= 90 ? "A" : completionRate >= 80 ? "B" : completionRate >= 70 ? "C" : "Needs Work";
                  return (
                    <Card className="bg-card/80 backdrop-blur border border-[#C8A661]/20" data-testid="card-route-efficiency">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-[#C8A661]" />Route Efficiency Analysis
                          </h3>
                          <Badge className={effGrade === "A" ? "bg-green-500/20 text-green-400" : effGrade === "B" ? "bg-[#A3E635]/20 text-[#A3E635]" : effGrade === "C" ? "bg-[#C8A661]/20 text-[#C8A661]" : "bg-[#C8A661]/20 text-[#C8A661]"}>
                            Grade: {effGrade}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-xl font-bold text-foreground">{completionRate.toFixed(0)}%</p>
                            <p className="text-xs text-muted-foreground">Completion Rate</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-xl font-bold text-[#C8A661]">${revenuePerStop.toFixed(2)}</p>
                            <p className="text-xs text-muted-foreground">Revenue/Stop</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-xl font-bold text-foreground">{routes.length > 0 ? (totalStops / routes.length).toFixed(1) : "0"}</p>
                            <p className="text-xs text-muted-foreground">Stops/Route</p>
                          </div>
                          <div className="bg-background rounded-lg p-3 text-center">
                            <p className="text-xl font-bold text-green-400">94%</p>
                            <p className="text-xs text-muted-foreground">On-Time Rate</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}

                {/* Status Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <Card className="bg-gradient-to-br from-primary to-primary/90 border">
                    <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-xs text-muted-foreground uppercase tracking-wide">Total Routes</p>
                        <p className="text-2xl sm:text-3xl font-black text-foreground" data-testid="stat-total-routes">{routeStatusCounts.total}</p>
                      </div>
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-xs text-muted-foreground uppercase tracking-wide">Active Routes</p>
                        <p className="text-2xl sm:text-3xl font-black text-blue-400" data-testid="stat-active-routes">
                          {routeStatusCounts.active}
                        </p>
                      </div>
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                        <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-xs text-muted-foreground uppercase tracking-wide">Completed</p>
                        <p className="text-2xl sm:text-3xl font-black text-green-400" data-testid="stat-completed-routes">
                          {routeStatusCounts.completed}
                        </p>
                      </div>
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-3 sm:p-4 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-xs text-muted-foreground uppercase tracking-wide">Total Stops</p>
                        <p className="text-2xl sm:text-3xl font-black text-[#C8A661]" data-testid="stat-total-stops">
                          {routeStatusCounts.totalStops}
                        </p>
                      </div>
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Fuel Cost Estimator */}
                <Card className="bg-card border" data-testid="card-fuel-calculator">
                  <CardHeader className="pb-2 cursor-pointer" onClick={() => setFuelCalcOpen(p => !p)}>
                    <CardTitle className="text-base flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2"><Truck className="w-4 h-4 text-[#C8A661]" />Fuel Cost Estimator</span>
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${fuelCalcOpen ? "rotate-180" : ""}`} />
                    </CardTitle>
                  </CardHeader>
                  {fuelCalcOpen && (
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground">Avg miles per stop</Label><Input type="number" className="bg-background border h-8 text-sm" value={fuelForm.avgMilesPerStop} onChange={e => setFuelForm(p => ({ ...p, avgMilesPerStop: parseFloat(e.target.value) || 0 }))} data-testid="input-fuel-miles" /></div>
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground">MPG</Label><Input type="number" className="bg-background border h-8 text-sm" value={fuelForm.mpg} onChange={e => setFuelForm(p => ({ ...p, mpg: parseFloat(e.target.value) || 1 }))} data-testid="input-fuel-mpg" /></div>
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground">Fuel price ($/gal)</Label><Input type="number" step="0.01" className="bg-background border h-8 text-sm" value={fuelForm.fuelPrice} onChange={e => setFuelForm(p => ({ ...p, fuelPrice: parseFloat(e.target.value) || 0 }))} data-testid="input-fuel-price" /></div>
                      </div>
                      {(() => {
                        const stopsToday = routes.reduce((a: number, r: any) => a + (r.totalStops || 0), 0) || 20;
                        const totalMiles = stopsToday * fuelForm.avgMilesPerStop;
                        const gallons = totalMiles / (fuelForm.mpg || 1);
                        const fuelCostToday = gallons * fuelForm.fuelPrice;
                        const monthly = fuelCostToday * 26;
                        const costPerStop = stopsToday > 0 ? fuelCostToday / stopsToday : 0;
                        return (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {[
                              { label: "Est. miles today", value: totalMiles.toFixed(0) },
                              { label: "Fuel cost today", value: `$${fuelCostToday.toFixed(2)}` },
                              { label: "Monthly estimate", value: `$${monthly.toFixed(0)}` },
                              { label: "Cost per delivery", value: `$${costPerStop.toFixed(2)}` },
                            ].map((stat, i) => (
                              <div key={i} className="bg-background rounded-lg p-3 text-center">
                                <p className="text-lg font-bold text-foreground">{stat.value}</p>
                                <p className="text-xs text-muted-foreground">{stat.label}</p>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </CardContent>
                  )}
                </Card>

                {/* Driver Pay Calculator */}
                <Card className="bg-card border" data-testid="card-driver-calculator">
                  <CardHeader className="pb-2 cursor-pointer" onClick={() => setDriverCalcOpen(p => !p)}>
                    <CardTitle className="text-base flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2"><Users className="w-4 h-4 text-[#C8A661]" />Driver Pay Calculator</span>
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${driverCalcOpen ? "rotate-180" : ""}`} />
                    </CardTitle>
                  </CardHeader>
                  {driverCalcOpen && (
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground">Number of drivers</Label><Input type="number" className="bg-background border h-8 text-sm" value={driverForm.drivers} onChange={e => setDriverForm(p => ({ ...p, drivers: parseInt(e.target.value) || 1 }))} /></div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Pay type</Label>
                          <Select value={driverForm.payType} onValueChange={(v: any) => setDriverForm(p => ({ ...p, payType: v, rate: v === "hourly" ? 18 : v === "per_route" ? 85 : 2.50 }))}>
                            <SelectTrigger className="bg-background border h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="hourly">Per Hour</SelectItem>
                              <SelectItem value="per_route">Per Route</SelectItem>
                              <SelectItem value="per_stop">Per Stop</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1"><Label className="text-xs text-muted-foreground">Rate ($)</Label><Input type="number" step="0.5" className="bg-background border h-8 text-sm" value={driverForm.rate} onChange={e => setDriverForm(p => ({ ...p, rate: parseFloat(e.target.value) || 0 }))} /></div>
                        {driverForm.payType === "hourly" && <>
                          <div className="space-y-1"><Label className="text-xs text-muted-foreground">Hours/driver/day</Label><Input type="number" className="bg-background border h-8 text-sm" value={driverForm.hoursPerDay} onChange={e => setDriverForm(p => ({ ...p, hoursPerDay: parseFloat(e.target.value) || 0 }))} /></div>
                          <div className="space-y-1"><Label className="text-xs text-muted-foreground">Days/week</Label><Input type="number" className="bg-background border h-8 text-sm" value={driverForm.daysPerWeek} onChange={e => setDriverForm(p => ({ ...p, daysPerWeek: parseFloat(e.target.value) || 0 }))} /></div>
                        </>}
                      </div>
                      {(() => {
                        const stopsPerDay = routes.reduce((a: number, r: any) => a + (r.totalStops || 0), 0) || 20;
                        const routesPerDay = routes.length || 2;
                        let dailyCost = 0;
                        if (driverForm.payType === "hourly") dailyCost = driverForm.drivers * driverForm.rate * driverForm.hoursPerDay;
                        else if (driverForm.payType === "per_route") dailyCost = driverForm.drivers * driverForm.rate * routesPerDay;
                        else dailyCost = driverForm.drivers * driverForm.rate * stopsPerDay;
                        const weeklyCost = dailyCost * driverForm.daysPerWeek;
                        const monthlyCost = weeklyCost * 4.33;
                        const costPerDelivery = stopsPerDay > 0 ? dailyCost / stopsPerDay : 0;
                        const monthlyRouteRevenue = routes.reduce((a: number, r: any) => a + (r.estimatedRevenue || 0), 0) * 26;
                        const driverPct = monthlyRouteRevenue > 0 ? (monthlyCost / monthlyRouteRevenue * 100) : 0;
                        return (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                              {[
                                { label: "Daily driver cost", value: `$${dailyCost.toFixed(0)}` },
                                { label: "Weekly cost", value: `$${weeklyCost.toFixed(0)}` },
                                { label: "Monthly cost", value: `$${monthlyCost.toFixed(0)}` },
                                { label: "Cost/delivery", value: `$${costPerDelivery.toFixed(2)}` },
                              ].map((s, i) => (
                                <div key={i} className="bg-background rounded-lg p-3 text-center">
                                  <p className="text-lg font-bold text-foreground">{s.value}</p>
                                  <p className="text-xs text-muted-foreground">{s.label}</p>
                                </div>
                              ))}
                            </div>
                            {monthlyRouteRevenue > 0 && (
                              <div className={`p-3 rounded-lg text-sm ${driverPct > 30 ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}`}>
                                Driver costs = {driverPct.toFixed(1)}% of route revenue {driverPct > 30 ? "— Above 30% target — review pricing or route density" : "— Within healthy range"}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </CardContent>
                  )}
                </Card>

                {/* Route Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  <Card className="bg-card border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Zap className="w-4 h-4 text-[#C8A661]" />
                        Efficiency Score
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-2xl font-bold text-foreground">88%</p>
                          <p className="text-xs text-muted-foreground">+4% from last week</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-green-400 font-medium">Excellent</p>
                        </div>
                      </div>
                      <PremiumProgressBar value={88} className="mt-3 h-1.5" />
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-card border cursor-pointer hover:border-[#C8A661]/50 transition-colors" onClick={() => setFuelCalcOpen(true)}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Droplets className="w-4 h-4 text-blue-400" />
                        Fuel Estimator
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-2xl font-bold text-foreground">
                            ${((routes.reduce((acc: number, r: any) => acc + (r.totalStops || 0), 0) * fuelForm.avgMilesPerStop / fuelForm.mpg) * fuelForm.fuelPrice).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">Estimated for today</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Calculator">
                          <Calculator className="w-4 h-4 text-[#C8A661]" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border cursor-pointer hover:border-[#C8A661]/50 transition-colors" onClick={() => setDriverCalcOpen(true)}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#C8A661]" />
                        Driver Pay Calc
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-2xl font-bold text-foreground">
                            ${(driverForm.drivers * (driverForm.payType === 'hourly' ? driverForm.rate * driverForm.hoursPerDay : driverForm.rate)).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">Daily labor cost</p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Calculator">
                          <Calculator className="w-4 h-4 text-[#C8A661]" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {routesLoading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="w-8 h-8 text-[#C8A661] animate-spin" />
                      <p className="text-muted-foreground text-sm">Loading routes...</p>
                    </div>
                  </div>
                ) : filteredRoutes.length === 0 ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center">
                      <div className="w-16 h-16 rounded-full bg-[#1e3a5f]/50 flex items-center justify-center mx-auto mb-4">
                        <Truck className="w-8 h-8 text-[#C8A661]" />
                      </div>
                      <h3 className="text-lg font-bold text-foreground mb-2">
                        {routeSearchQuery ? "No routes found" : "No routes yet"}
                      </h3>
                      <p className="text-muted-foreground text-sm mb-4">
                        {routeSearchQuery 
                          ? "Try adjusting your search query" 
                          : "Create your first route to get started with pickups and deliveries"}
                      </p>
                      {!routeSearchQuery && (
                        <Button 
                          className="bg-[#C8A661] hover:bg-[#9A7209]"
                          onClick={() => setNewRouteOpen(true)}
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Create First Route
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Route Builder View Toggle */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant={!selectedRouteId ? "default" : "outline"}
                        size="sm"
                        className={!selectedRouteId ? "bg-[#C8A661] hover:bg-[#9A7209]" : ""}
                        onClick={() => setSelectedRouteId(null)}
                        data-testid="button-view-all-routes"
                      >
                        All Routes
                      </Button>
                      {selectedRouteId && (
                        <Badge className="bg-[#1e3a5f]/30 text-foreground">
                          Route Builder Active
                        </Badge>
                      )}
                    </div>
                    
                    {selectedRouteId ? (
                      /* Route Builder - Detail View with Stops */
                      (() => {
                        const selectedRoute = routes.find((r: any) => r.id === selectedRouteId);
                        if (!selectedRoute) return null;
                        
                        const routeStops = (selectedRouteData as any)?.stops || [];
                        const formatTime = (d: string | null) => {
                          if (!d) return "—";
                          return new Date(d).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
                        };
                        
                        return (
                          <div className="grid grid-cols-3 gap-4">
                            {/* Left Panel - Stop List with Drag & Drop */}
                            <div className="col-span-2 space-y-4">
                              <Card className="bg-card border">
                                <CardHeader className="pb-2">
                                  <div className="flex items-center justify-between">
                                    <CardTitle className="text-base flex items-center gap-2">
                                      <MapPinned className="w-4 h-4 text-[#C8A661]" />
                                      Route Stops ({routeStops.length})
                                    </CardTitle>
                                    <div className="flex items-center gap-2">
                                      <Button variant="outline" size="sm" className="h-8 border-muted-foreground/30" data-testid="button-optimize-route">
                                        <Zap className="w-3 h-3 mr-1 text-[#C8A661]" />
                                        Optimize
                                      </Button>
                                      <Button variant="outline" size="sm" className="h-8 border-muted-foreground/30" data-testid="button-add-stop">
                                        <Plus className="w-3 h-3 mr-1" />
                                        Add Stop
                                      </Button>
                                    </div>
                                  </div>
                                  <p className="text-xs text-muted-foreground">Drag stops to reorder the route</p>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                  <DndContext sensors={dndSensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                                    <SortableContext items={routeStops.map((s: any) => s.id)} strategy={verticalListSortingStrategy}>
                                      {routeStops.map((stop: any, idx: number) => (
                                        <SortableStopCard key={stop.id} stop={stop} idx={idx} />
                                      ))}
                                    </SortableContext>
                                  </DndContext>
                                  {routeStops.length === 0 && (
                                    <div className="text-center py-8 text-muted-foreground">
                                      <MapPinned className="w-8 h-8 mx-auto mb-2 opacity-40" />
                                      <p className="text-sm">No stops on this route yet</p>
                                      <p className="text-xs">Add stops to build your pickup/delivery route</p>
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                              
                              {/* Notification Triggers */}
                              <Card className="bg-card border">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <Bell className="w-4 h-4 text-[#C8A661]" />
                                    Customer Notifications
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="flex gap-3">
                                  <Button 
                                    variant="outline" 
                                    className="flex-1 border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                                    onClick={() => {
                                      const currentStop = routeStops.find((s: any) => s.status === 'in_transit');
                                      if (currentStop) {
                                        sendNotificationMutation.mutate({ stopId: currentStop.id, type: "en_route" });
                                      }
                                    }}
                                    data-testid="button-send-enroute-notification"
                                  >
                                    <SendHorizontal className="w-4 h-4 mr-2" />
                                    Send "Driver En Route"
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    className="flex-1 border-green-500/30 text-green-400 hover:bg-green-500/10"
                                    onClick={() => {
                                      const lastCompleted = [...routeStops].reverse().find((s: any) => s.status === 'completed');
                                      if (lastCompleted) {
                                        sendNotificationMutation.mutate({ stopId: lastCompleted.id, type: "completed" });
                                      }
                                    }}
                                    data-testid="button-send-completed-notification"
                                  >
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    Send "Delivery Completed"
                                  </Button>
                                </CardContent>
                              </Card>
                            </div>
                            
                            {/* Right Panel - Route Info & Driver */}
                            <div className="space-y-4">
                              {/* Route Info Card */}
                              <Card className="bg-card border">
                                <CardHeader className="pb-2">
                                  <div className="flex items-center justify-between">
                                    <CardTitle className="text-base">{selectedRoute.routeName}</CardTitle>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" aria-label="Close" 
                                      className="h-7 w-7"
                                      onClick={() => setSelectedRouteId(null)}
                                    >
                                      <X className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Status</span>
                                    <Badge className={
                                      selectedRoute.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                                      selectedRoute.status === 'in_progress' ? 'bg-blue-500/20 text-blue-400' :
                                      'bg-[#C8A661]/20 text-[#C8A661]'
                                    }>
                                      {selectedRoute.status === 'completed' ? 'Completed' :
                                       selectedRoute.status === 'in_progress' ? 'In Progress' : 'Planned'}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Date</span>
                                    <span className="text-sm text-foreground">{selectedRoute.routeDate}</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Est. Time</span>
                                    <span className="text-sm text-foreground">2h 45m</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm text-muted-foreground">Est. Distance</span>
                                    <span className="text-sm text-foreground">28.5 miles</span>
                                  </div>
                                </CardContent>
                              </Card>
                              
                              {/* Driver Assignment Card */}
                              <Card className="bg-card border">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <Users className="w-4 h-4 text-[#C8A661]" />
                                    Driver Assignment
                                  </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  <Select defaultValue={selectedRoute.driverName || undefined}>
                                    <SelectTrigger className="bg-background border text-foreground" data-testid="select-driver">
                                      <SelectValue placeholder="Assign driver..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Mike Johnson">Mike Johnson</SelectItem>
                                      <SelectItem value="Sarah Chen">Sarah Chen</SelectItem>
                                      <SelectItem value="Carlos Rodriguez">Carlos Rodriguez</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  
                                  {selectedRoute.driverName && (
                                    <div className="bg-background rounded-lg p-3 space-y-2">
                                      <div className="flex items-center gap-3">
                                        <Avatar className="w-10 h-10">
                                          <AvatarFallback className="bg-[#1e3a5f] text-white text-sm">
                                            {selectedRoute.driverName.split(" ").map((n: string) => n[0]).join("")}
                                          </AvatarFallback>
                                        </Avatar>
                                        <div>
                                          <p className="font-medium text-foreground">{selectedRoute.driverName}</p>
                                          <p className="text-xs text-muted-foreground">Active Driver</p>
                                        </div>
                                      </div>
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">Current Load:</span>
                                        <span className="text-foreground">3 routes / 15 stops</span>
                                      </div>
                                      <div className="flex items-center gap-2 pt-2 border-t border-border/50">
                                        <Button variant="outline" size="sm" className="flex-1 h-8 text-xs">
                                          <Phone className="w-3 h-3 mr-1" />
                                          Call
                                        </Button>
                                        <Button variant="outline" size="sm" className="flex-1 h-8 text-xs">
                                          <Mail className="w-3 h-3 mr-1" />
                                          Message
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                              
                              {/* Placeholder Map */}
                              <Card className="bg-card border">
                                <CardHeader className="pb-2">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-[#C8A661]" />
                                    Route Map
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="h-48 bg-[#1e3a5f]/20 rounded-lg flex items-center justify-center border border-dashed border-[#C8A661]/30">
                                    <div className="text-center">
                                      <MapPin className="w-8 h-8 text-[#C8A661]/50 mx-auto mb-2" />
                                      <p className="text-xs text-muted-foreground">Route visualization</p>
                                      <p className="text-xs text-muted-foreground/70">{routeStops.length} stops mapped</p>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      /* Route Cards Grid View */
                      <div className="grid grid-cols-3 gap-4">
                        {filteredRoutes.map((route: any) => (
                          <Card 
                            key={route.id} 
                            className={`border transition-colors cursor-pointer ${
                              route.status === 'completed' ? 'bg-green-500/5 border-green-500/30 hover:border-green-500/50' :
                              route.status === 'in_progress' ? 'bg-blue-500/5 border-blue-500/30 hover:border-blue-500/50' :
                              'bg-card border hover:border-[#C8A661]/50'
                            }`}
                            onClick={() => setSelectedRouteId(route.id)}
                            data-testid={`card-route-${route.id}`}
                          >
                            <CardContent className="p-4">
                              {/* Route Header */}
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                    route.routeType === 'pickup' ? 'bg-[#C8A661]/20' :
                                    route.routeType === 'delivery' ? 'bg-blue-500/20' :
                                    'bg-purple-500/20'
                                  }`}>
                                    <Truck className={`w-5 h-5 ${
                                      route.routeType === 'pickup' ? 'text-[#C8A661]' :
                                      route.routeType === 'delivery' ? 'text-blue-400' :
                                      'text-purple-400'
                                    }`} />
                                  </div>
                                  <div>
                                    <p className="font-bold text-foreground" data-testid={`text-route-name-${route.id}`}>
                                      {route.routeName}
                                    </p>
                                    <p className="text-xs text-muted-foreground font-mono">{route.routeNumber}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge 
                                    className={
                                      route.routeType === 'pickup' ? 'bg-[#C8A661]/20 text-[#C8A661]' :
                                      route.routeType === 'delivery' ? 'bg-blue-500/20 text-blue-400' :
                                      'bg-purple-500/20 text-purple-400'
                                    }
                                    data-testid={`badge-route-type-${route.id}`}
                                  >
                                    {route.routeType === 'pickup' ? 'Pickup' :
                                     route.routeType === 'delivery' ? 'Delivery' :
                                     'Both'}
                                  </Badge>
                                </div>
                              </div>

                              {/* Route Stats */}
                              <div className="grid grid-cols-2 gap-3 mb-3">
                                <div className="bg-background rounded-lg p-3">
                                  <div className="flex items-center gap-2 mb-1">
                                    <MapPin className="w-3 h-3 text-muted-foreground/70" />
                                    <p className="text-xs text-muted-foreground">Stops</p>
                                  </div>
                                  <p className="text-xl font-bold text-foreground" data-testid={`text-route-stops-${route.id}`}>
                                    {route.completedStops}/{route.totalStops}
                                  </p>
                                </div>
                                <div className="bg-background rounded-lg p-3">
                                  <div className="flex items-center gap-2 mb-1">
                                    <DollarSign className="w-3 h-3 text-[#C8A661]" />
                                    <p className="text-xs text-muted-foreground">Revenue</p>
                                  </div>
                                  <p className="text-xl font-bold text-[#C8A661]" data-testid={`text-route-revenue-${route.id}`}>
                                    ${route.estimatedRevenue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                  </p>
                                </div>
                              </div>

                              {/* Progress Bar */}
                              {route.totalStops > 0 && (
                                <div className="mb-3">
                                  <div className="flex items-center justify-between text-xs mb-1">
                                    <span className="text-muted-foreground">Progress</span>
                                    <span className={`font-medium ${
                                      route.status === 'completed' ? 'text-green-400' :
                                      route.status === 'in_progress' ? 'text-blue-400' :
                                      'text-muted-foreground'
                                    }`}>{Math.round((route.completedStops / route.totalStops) * 100)}%</span>
                                  </div>
                                  <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full rounded-full transition-all ${
                                        route.status === 'completed' ? 'bg-green-500' :
                                        route.status === 'in_progress' ? 'bg-blue-500' :
                                        'bg-[#C8A661]'
                                      }`}
                                      style={{ width: `${(route.completedStops / route.totalStops) * 100}%` }}
                                    ></div>
                                  </div>
                                </div>
                              )}

                              {/* Driver Info */}
                              <div className="flex items-center gap-2 text-sm border-t border pt-3">
                                <Avatar className="w-6 h-6">
                                  <AvatarFallback className="bg-[#1e3a5f] text-white text-xs">
                                    {route.driverName?.split(" ").map((n: string) => n[0]).join("") || "?"}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-muted-foreground truncate">{route.driverName || "Unassigned"}</span>
                                <Badge className={`ml-auto text-xs ${
                                  route.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                                  route.status === 'in_progress' ? 'bg-blue-500/20 text-blue-400' :
                                  'bg-[#C8A661]/20 text-[#C8A661]'
                                }`}>
                                  {route.status === 'completed' ? 'Done' :
                                   route.status === 'in_progress' ? 'Active' : 'Planned'}
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
  );
}

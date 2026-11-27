import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Truck,
  Plus,
  Package,
  Clock,
  Check,
  MapPin,
  DollarSign,
  Calendar,
  ChevronRight,
  User,
  Phone,
} from "lucide-react";

export function PUDSection() {
  return (
              <div className="space-y-4" data-testid="pud-section">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-foreground">Pickup & Delivery</h2>
                    <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">PUD Operations</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link href="/route-optimization">
                      <Button variant="outline">
                        <Navigation className="w-4 h-4 mr-1" />
                        Route Optimizer
                      </Button>
                    </Link>
                    <Button className="bg-[#C8A661] hover:bg-[#9A7209]">
                      <Plus className="w-4 h-4 mr-1" />
                      Schedule Pickup
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Today's Pickups</p>
                        <p className="text-3xl font-black text-blue-400">8</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <Truck className="w-5 h-5 text-blue-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Deliveries Due</p>
                        <p className="text-3xl font-black text-green-400">5</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Package className="w-5 h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Active Drivers</p>
                        <p className="text-3xl font-black text-[#C8A661]">2</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <Users className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">PUD Revenue</p>
                        <p className="text-3xl font-black text-foreground">$342</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="bg-card border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-foreground text-lg">Upcoming Stops</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {[
                        { name: "Johnson Family", address: "123 Oak St", type: "pickup", time: "10:00 AM", status: "confirmed" },
                        { name: "Smith Residence", address: "456 Maple Ave", type: "delivery", time: "10:30 AM", status: "en_route" },
                        { name: "Garcia Home", address: "789 Pine Rd", type: "pickup", time: "11:00 AM", status: "pending" },
                        { name: "Williams Co.", address: "321 Elm St", type: "delivery", time: "11:30 AM", status: "pending" },
                      ].map((stop, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-background rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              stop.type === 'pickup' ? 'bg-blue-500/20' : 'bg-green-500/20'
                            }`}>
                              {stop.type === 'pickup' ? 
                                <Truck className="w-5 h-5 text-blue-400" /> :
                                <Package className="w-5 h-5 text-green-400" />
                              }
                            </div>
                            <div>
                              <p className="font-medium text-foreground">{stop.name}</p>
                              <p className="text-sm text-muted-foreground">{stop.address}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">{stop.time}</p>
                            <Badge className={
                              stop.status === 'confirmed' ? 'bg-green-500/20 text-green-400' :
                              stop.status === 'en_route' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-muted text-muted-foreground'
                            }>
                              {stop.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
  );
}

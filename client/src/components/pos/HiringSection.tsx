import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Mail,
  Phone,
  Plus,
  Search,
  Star,
  UserPlus,
  Users,
} from "lucide-react";

export function HiringSection() {
  return (
              <div className="space-y-4" data-testid="hiring-section">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-foreground">Hiring & Schedules</h2>
                    <Badge variant="outline" className="border-[#C8A661]/40 text-[#C8A661]">Staff Management</Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button variant="outline">
                      <CalendarDays className="w-4 h-4 mr-1" />
                      View Schedule
                    </Button>
                    <Button className="bg-[#C8A661] hover:bg-[#9A7209]">
                      <UserPlus className="w-4 h-4 mr-1" />
                      Add Employee
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Total Staff</p>
                        <p className="text-3xl font-black text-foreground">6</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <Users className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">On Shift Today</p>
                        <p className="text-3xl font-black text-green-400">3</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <UserCheck className="w-5 h-5 text-green-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Hours This Week</p>
                        <p className="text-3xl font-black text-blue-400">142</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-blue-400" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card border">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground uppercase">Labor Cost</p>
                        <p className="text-3xl font-black text-[#C8A661]">$1,920</p>
                      </div>
                      <div className="w-10 h-10 rounded-full bg-[#C8A661]/20 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-[#C8A661]" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card className="bg-card border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-foreground text-lg">Team Members</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {[
                          { name: "Maria Garcia", role: "Attendant", status: "on_shift", hours: 32 },
                          { name: "James Wilson", role: "Driver", status: "on_shift", hours: 28 },
                          { name: "Sarah Chen", role: "Attendant", status: "on_shift", hours: 36 },
                          { name: "Mike Johnson", role: "Driver", status: "off", hours: 24 },
                          { name: "Lisa Brown", role: "Manager", status: "off", hours: 22 },
                        ].map((emp, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-background rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#0A1628] flex items-center justify-center text-[#C8A661] font-bold">
                                {emp.name.split(' ').map(n => n[0]).join('')}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{emp.name}</p>
                                <p className="text-sm text-muted-foreground">{emp.role}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-muted-foreground">{emp.hours} hrs/wk</p>
                              <Badge className={emp.status === 'on_shift' ? 'bg-green-500/20 text-green-400' : 'bg-muted text-muted-foreground'}>
                                {emp.status === 'on_shift' ? 'On Shift' : 'Off'}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-foreground text-lg">Open Positions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {[
                          { title: "Part-Time Attendant", type: "Part-time", rate: "$15/hr", apps: 3 },
                          { title: "Delivery Driver", type: "Full-time", rate: "$17/hr + tips", apps: 8 },
                        ].map((job, idx) => (
                          <div key={idx} className="p-4 bg-background rounded-lg">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="font-medium text-foreground">{job.title}</p>
                                <p className="text-sm text-muted-foreground">{job.type} - {job.rate}</p>
                              </div>
                              <Badge className="bg-[#C8A661]/20 text-[#C8A661]">{job.apps} applicants</Badge>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline">View Applications</Button>
                              <Button size="sm" className="bg-[#C8A661] hover:bg-[#9A7209]">Post to Indeed</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-4 border-t">
                        <Button variant="outline" className="w-full">
                          <FileSpreadsheet className="w-4 h-4 mr-2" />
                          Export Timesheet to Google Sheets
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
  );
}

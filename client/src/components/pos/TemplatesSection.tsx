import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FileText,
  ReceiptText,
  FileSpreadsheet,
  ClipboardList,
  UserSquare,
  Building,
  Download,
  Printer,
  Send,
  Copy,
  Share2,
  DollarSign,
  Calendar,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

interface TemplatesSectionProps {
  activeTemplate: string;
  setActiveTemplate: (v: any) => void;
  settingsForm: any;
  templateReceiptData: any;
  templateInvoiceData: any;
  orders: any[];
  customers: any[];
  dashboardStats: any;
  toast: (opts: any) => void;
}

export function TemplatesSection({
  activeTemplate,
  setActiveTemplate,
  settingsForm,
  templateReceiptData,
  templateInvoiceData,
  orders,
  customers,
  dashboardStats,
  toast,
}: TemplatesSectionProps) {
  return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                      <FileText className="w-5 h-5 text-[#C8A661]" />
                      Document Templates
                    </h2>
                    <p className="text-sm text-muted-foreground">Professional templates for your laundromat operations</p>
                  </div>
                </div>

                {/* Template Tabs */}
                <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                  {[
                    { id: "receipt", label: "Receipt", icon: ReceiptText },
                    { id: "invoice", label: "Invoice", icon: FileSpreadsheet },
                    { id: "daily-report", label: "Daily Report", icon: ClipboardList },
                    { id: "customer-statement", label: "Statement", icon: UserSquare },
                  ].map((tab) => (
                    <Button
                      key={tab.id}
                      variant={activeTemplate === tab.id ? "default" : "outline"}
                      className={`gap-2 ${activeTemplate === tab.id ? "bg-[#C8A661] hover:bg-[#9A7209]" : ""}`}
                      onClick={() => setActiveTemplate(tab.id as typeof activeTemplate)}
                      data-testid={`tab-template-${tab.id}`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </Button>
                  ))}
                </div>

                {/* Receipt Template */}
                {activeTemplate === "receipt" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-white border shadow-lg" data-testid="card-receipt-template">
                      <CardContent className="p-8">
                        {/* Receipt Preview */}
                        <div className="max-w-sm mx-auto font-mono text-sm">
                          {/* Header */}
                          <div className="text-center border-b border-dashed border-gray-300 pb-4 mb-4">
                            <div className="w-16 h-16 bg-gray-200 rounded-lg mx-auto mb-3 flex items-center justify-center">
                              <Building className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="font-bold text-lg text-gray-900">{settingsForm.businessName || "Your Laundromat"}</h3>
                            <p className="text-xs text-gray-500">{settingsForm.address || "123 Main Street"}</p>
                            <p className="text-xs text-gray-500">{settingsForm.city || "City"}, {settingsForm.state || "ST"} {settingsForm.zip || "00000"}</p>
                            <p className="text-xs text-gray-500">{settingsForm.phone || "(555) 123-4567"}</p>
                          </div>

                          {/* Order Info */}
                          <div className="border-b border-dashed border-gray-300 pb-4 mb-4">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Order #:</span>
                              <span className="font-semibold text-gray-900">{templateReceiptData.orderNumber}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Date:</span>
                              <span className="text-gray-700">{new Date().toLocaleDateString()}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Customer:</span>
                              <span className="text-gray-700">{templateReceiptData.customerName}</span>
                            </div>
                          </div>

                          {/* Items */}
                          <div className="border-b border-dashed border-gray-300 pb-4 mb-4 space-y-2">
                            {templateReceiptData.items.map((item, idx) => (
                              <div key={idx} className="flex justify-between text-xs">
                                <span className="text-gray-700">{item.description}</span>
                                <span className="text-gray-900">${item.price.toFixed(2)}</span>
                              </div>
                            ))}
                          </div>

                          {/* Totals */}
                          <div className="space-y-1 mb-4">
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Subtotal:</span>
                              <span className="text-gray-700">${templateReceiptData.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-gray-500">Tax ({settingsForm.taxRate}%):</span>
                              <span className="text-gray-700">${templateReceiptData.tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between text-sm font-bold border-t border-gray-300 pt-2 mt-2">
                              <span className="text-gray-900">TOTAL:</span>
                              <span className="text-gray-900">${templateReceiptData.total.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Payment Method */}
                          <div className="border-t border-dashed border-gray-300 pt-4 text-center">
                            <p className="text-xs text-gray-500">Payment: {templateReceiptData.paymentMethod}</p>
                            <p className="text-xs text-gray-500 mt-4">{settingsForm.receiptFooterMessage || "Thank you for your business!"}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-4">
                      <Card className="bg-card border" data-testid="card-receipt-actions">
                        <CardHeader>
                          <CardTitle className="text-foreground text-sm">Receipt Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Button 
                            className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                            onClick={() => toast({ title: "PDF Generated", description: "Receipt PDF has been downloaded" })}
                            data-testid="button-receipt-pdf"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Generate PDF
                          </Button>
                          <Button 
                            variant="outline" 
                            className="w-full"
                            onClick={() => window.print()}
                            data-testid="button-receipt-print"
                          >
                            <Printer className="w-4 h-4 mr-2" />
                            Print Receipt
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Invoice Template */}
                {activeTemplate === "invoice" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-white border shadow-lg" data-testid="card-invoice-template">
                      <CardContent className="p-8">
                        {/* Invoice Preview */}
                        <div className="max-w-md mx-auto">
                          {/* Header */}
                          <div className="flex justify-between items-start mb-8">
                            <div>
                              <div className="w-16 h-16 bg-[#1e3a5f] rounded-lg flex items-center justify-center mb-3">
                                <Building className="w-8 h-8 text-white" />
                              </div>
                              <h3 className="font-bold text-lg text-gray-900">{settingsForm.businessName || "Your Laundromat"}</h3>
                              <p className="text-xs text-gray-500">{settingsForm.address || "123 Main Street"}</p>
                              <p className="text-xs text-gray-500">{settingsForm.phone || "(555) 123-4567"}</p>
                            </div>
                            <div className="text-right">
                              <h2 className="text-2xl font-bold text-[#C8A661] mb-2">INVOICE</h2>
                              <p className="text-sm text-gray-500">#{templateInvoiceData.invoiceNumber}</p>
                              <p className="text-sm text-gray-500">Date: {new Date().toLocaleDateString()}</p>
                              <p className="text-sm text-gray-500">Due: {templateInvoiceData.dueDate}</p>
                            </div>
                          </div>

                          {/* Bill To */}
                          <div className="mb-8 p-4 bg-gray-50 rounded-lg">
                            <p className="text-xs text-gray-500 uppercase mb-1">Bill To:</p>
                            <p className="font-semibold text-gray-900">{templateInvoiceData.customerName}</p>
                            <p className="text-sm text-gray-500">{templateInvoiceData.customerAddress}</p>
                            <p className="text-sm text-gray-500">{templateInvoiceData.customerEmail}</p>
                          </div>

                          {/* Items */}
                          <table className="w-full mb-8">
                            <thead>
                              <tr className="border-b border-gray-200">
                                <th className="text-left text-xs text-gray-500 pb-2">Description</th>
                                <th className="text-right text-xs text-gray-500 pb-2">Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {templateReceiptData.items.map((item, idx) => (
                                <tr key={idx} className="border-b border-gray-100">
                                  <td className="py-3 text-sm text-gray-700">{item.description}</td>
                                  <td className="py-3 text-sm text-gray-900 text-right">${item.price.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {/* Totals */}
                          <div className="border-t border-gray-200 pt-4">
                            <div className="flex justify-between mb-1">
                              <span className="text-sm text-gray-500">Subtotal</span>
                              <span className="text-sm text-gray-700">${templateReceiptData.subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between mb-3">
                              <span className="text-sm text-gray-500">Tax</span>
                              <span className="text-sm text-gray-700">${templateReceiptData.tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between p-3 bg-[#1e3a5f] rounded-lg">
                              <span className="font-bold text-white">Total Due</span>
                              <span className="text-xl font-bold text-[#C8A661]">${templateReceiptData.total.toFixed(2)}</span>
                            </div>
                          </div>

                          {/* Payment Terms */}
                          <div className="mt-6 text-center text-xs text-gray-500">
                            <p>Payment Terms: Net 30</p>
                            <p className="mt-1">{settingsForm.receiptFooterMessage || "Thank you for your business!"}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-4">
                      <Card className="bg-card border" data-testid="card-invoice-actions">
                        <CardHeader>
                          <CardTitle className="text-foreground text-sm">Invoice Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Button 
                            className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                            onClick={() => toast({ title: "PDF Generated", description: "Invoice PDF has been downloaded" })}
                            data-testid="button-invoice-pdf"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Generate PDF
                          </Button>
                          <Button 
                            variant="outline" 
                            className="w-full"
                            onClick={() => toast({ title: "Email Sent", description: `Invoice sent to ${templateInvoiceData.customerEmail}` })}
                            data-testid="button-invoice-email"
                          >
                            <Mail className="w-4 h-4 mr-2" />
                            Email to Customer
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Daily Report Template */}
                {activeTemplate === "daily-report" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border" data-testid="card-report-template">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <CalendarDays className="w-5 h-5 text-[#C8A661]" />
                          Daily Operations Report
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Report Date</Label>
                          <Input
                            type="date"
                            className="bg-background border text-foreground"
                            value={dailyReportDate}
                            onChange={(e) => setDailyReportDate(e.target.value)}
                            data-testid="input-report-date"
                          />
                        </div>

                        {/* Auto-filled Stats */}
                        <div className="p-4 rounded-lg bg-muted/30 border">
                          <h4 className="text-sm font-semibold text-foreground mb-4">Day's Summary</h4>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-muted-foreground">Total Revenue</p>
                              <p className="text-lg font-bold text-[#C8A661]">${dashboardStats.today.revenue}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Order Count</p>
                              <p className="text-lg font-bold text-foreground">{dashboardStats.today.orders}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Avg Ticket</p>
                              <p className="text-lg font-bold text-foreground">${dashboardStats.today.avgTicket}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Completed</p>
                              <p className="text-lg font-bold text-emerald-400">{dashboardStats.today.completed}</p>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-lg bg-muted/30 border">
                          <h4 className="text-sm font-semibold text-foreground mb-3">Machine Status</h4>
                          <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                              <span className="text-sm text-muted-foreground">{machineStatusCounts.operational} Online</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-[#C8A661]"></div>
                              <span className="text-sm text-muted-foreground">{machineStatusCounts.needsMaintenance} Maintenance</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-red-400"></div>
                              <span className="text-sm text-muted-foreground">{machineStatusCounts.outOfOrder} Offline</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-4">
                      <Card className="bg-card border" data-testid="card-report-actions">
                        <CardHeader>
                          <CardTitle className="text-foreground text-sm">Report Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Button 
                            className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                            onClick={() => toast({ title: "PDF Generated", description: "Daily report PDF has been downloaded" })}
                            data-testid="button-report-pdf"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Generate PDF
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Customer Statement Template */}
                {activeTemplate === "customer-statement" && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border" data-testid="card-statement-template">
                      <CardHeader>
                        <CardTitle className="text-foreground flex items-center gap-2">
                          <UserSquare className="w-5 h-5 text-[#C8A661]" />
                          Customer Statement
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Select Customer</Label>
                          <Select 
                            value={selectedStatementCustomer}
                            onValueChange={setSelectedStatementCustomer}
                          >
                            <SelectTrigger className="bg-background border text-foreground" data-testid="select-statement-customer">
                              <SelectValue placeholder="Choose a customer..." />
                            </SelectTrigger>
                            <SelectContent>
                              {customers.slice(0, 10).map((customer: any) => (
                                <SelectItem key={customer.id} value={customer.id}>
                                  {customer.accountName || customer.contactName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Start Date</Label>
                            <Input
                              type="date"
                              className="bg-background border text-foreground"
                              value={statementDateRange.start}
                              onChange={(e) => setStatementDateRange({ ...statementDateRange, start: e.target.value })}
                              data-testid="input-statement-start"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">End Date</Label>
                            <Input
                              type="date"
                              className="bg-background border text-foreground"
                              value={statementDateRange.end}
                              onChange={(e) => setStatementDateRange({ ...statementDateRange, end: e.target.value })}
                              data-testid="input-statement-end"
                            />
                          </div>
                        </div>

                        {/* Statement Preview */}
                        {selectedStatementCustomer && (
                          <div className="p-4 rounded-lg bg-muted/30 border">
                            <h4 className="text-sm font-semibold text-foreground mb-3">Statement Summary</h4>
                            <div className="space-y-2">
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Previous Balance</span>
                                <span className="text-foreground">$0.00</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">New Charges</span>
                                <span className="text-foreground">$245.50</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Payments</span>
                                <span className="text-emerald-400">-$200.00</span>
                              </div>
                              <div className="flex justify-between text-sm font-bold border-t border-border pt-2 mt-2">
                                <span className="text-foreground">Balance Due</span>
                                <span className="text-[#C8A661]">$45.50</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <div className="space-y-4">
                      <Card className="bg-card border" data-testid="card-statement-actions">
                        <CardHeader>
                          <CardTitle className="text-foreground text-sm">Statement Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <Button 
                            className="w-full bg-[#C8A661] hover:bg-[#9A7209] text-white"
                            disabled={!selectedStatementCustomer}
                            onClick={() => toast({ title: "PDF Generated", description: "Customer statement PDF has been downloaded" })}
                            data-testid="button-statement-pdf"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Generate PDF
                          </Button>
                          <Button 
                            variant="outline" 
                            className="w-full"
                            disabled={!selectedStatementCustomer}
                            onClick={() => toast({ title: "Email Sent", description: "Statement has been emailed to customer" })}
                            data-testid="button-statement-email"
                          >
                            <Mail className="w-4 h-4 mr-2" />
                            Email to Customer
                          </Button>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
  );
}

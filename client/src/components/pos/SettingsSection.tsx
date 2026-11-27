import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Building,
  Check,
  Clock,
  Coins,
  CreditCard,
  Crown,
  DollarSign,
  Globe,
  Hash,
  Layers,
  Lightbulb,
  Mail,
  MapPin,
  Percent,
  Phone,
  Printer,
  Receipt,
  Save,
  Settings,
  Truck,
  Upload,
  Zap,
} from "lucide-react";

interface SettingsSectionProps {
  settingsForm: any;
  setSettingsForm: (v: any) => void;
}

export function SettingsSection({ settingsForm, setSettingsForm }: SettingsSectionProps) {
  return (
              <div className="space-y-6" data-testid="settings-section">
                <h2 className="text-2xl font-bold text-foreground">Settings</h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Business Profile Card */}
                  <Card className="bg-card border" data-testid="card-business-profile">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <Building className="w-5 h-5 text-[#C8A661]" />
                        Business Profile
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Logo Upload */}
                      <div className="flex items-center gap-4">
                        <div 
                          className="w-20 h-20 rounded-lg bg-background border-2 border-dashed border flex items-center justify-center overflow-hidden cursor-pointer hover:border-[#C8A661] transition-colors"
                          onClick={() => document.getElementById('logo-upload')?.click()}
                          data-testid="button-upload-logo"
                        >
                          {settingsForm.logoUrl ? (
                            <img src={settingsForm.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                          ) : (
                            <Upload className="w-8 h-8 text-[#C8A661]" />
                          )}
                        </div>
                        <input 
                          id="logo-upload" 
                          type="file" 
                          accept="image/*" 
                          className="hidden" 
                          onChange={handleLogoUpload}
                          data-testid="input-logo-upload"
                        />
                        <div>
                          <p className="text-white font-medium">Business Logo</p>
                          <p className="text-sm text-muted-foreground">PNG, JPG up to 2MB</p>
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Business Name</Label>
                          <Input
                            placeholder="Your Laundromat Name"
                            className="bg-background border text-foreground"
                            value={settingsForm.businessName}
                            onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })}
                            data-testid="input-business-name"
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Phone</Label>
                            <Input
                              placeholder="(555) 123-4567"
                              className="bg-background border text-foreground"
                              value={settingsForm.phone}
                              onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                              data-testid="input-business-phone"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Email</Label>
                            <Input
                              type="email"
                              placeholder="info@laundromat.com"
                              className="bg-background border text-foreground"
                              value={settingsForm.email}
                              onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                              data-testid="input-business-email"
                            />
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Website</Label>
                          <div className="flex items-center gap-2">
                            <Globe className="w-4 h-4 text-muted-foreground/70" />
                            <Input
                              placeholder="www.yourlaundromat.com"
                              className="bg-background border text-foreground flex-1"
                              value={settingsForm.website}
                              onChange={(e) => setSettingsForm({ ...settingsForm, website: e.target.value })}
                              data-testid="input-business-website"
                            />
                          </div>
                        </div>
                        
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Address</Label>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-muted-foreground/70" />
                            <Input
                              placeholder="Street Address"
                              className="bg-background border text-foreground flex-1"
                              value={settingsForm.address}
                              onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                              data-testid="input-business-address"
                            />
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-2">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">City</Label>
                            <Input
                              placeholder="City"
                              className="bg-background border text-foreground"
                              value={settingsForm.city}
                              onChange={(e) => setSettingsForm({ ...settingsForm, city: e.target.value })}
                              data-testid="input-business-city"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">State</Label>
                            <Input
                              placeholder="State"
                              className="bg-background border text-foreground"
                              value={settingsForm.state}
                              onChange={(e) => setSettingsForm({ ...settingsForm, state: e.target.value })}
                              data-testid="input-business-state"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">ZIP</Label>
                            <Input
                              placeholder="ZIP"
                              className="bg-background border text-foreground"
                              value={settingsForm.zip}
                              onChange={(e) => setSettingsForm({ ...settingsForm, zip: e.target.value })}
                              data-testid="input-business-zip"
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Service Pricing Card */}
                  <Card className="bg-card border" data-testid="card-service-pricing">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-[#C8A661]" />
                        Service Pricing
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Pricing Mode Toggle */}
                      <div className="flex items-center gap-2 p-1 bg-background rounded-lg">
                        <Button
                          onClick={() => setSettingsForm({ ...settingsForm, pricingMode: "flat_rate" })}
                          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                            settingsForm.pricingMode === "flat_rate"
                              ? "bg-[#C8A661] text-white"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-testid="button-pricing-flat-rate"
                        >
                          <Scale className="w-4 h-4 inline mr-2" />
                          Flat Rate
                        </Button>
                        <button
                          onClick={() => setSettingsForm({ ...settingsForm, pricingMode: "per_pound" })}
                          className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                            settingsForm.pricingMode === "per_pound"
                              ? "bg-[#C8A661] text-white"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-testid="button-pricing-per-pound"
                        >
                          <Weight className="w-4 h-4 inline mr-2" />
                          Per Pound
                        </button>
                      </div>

                      {/* Conditional Pricing Inputs */}
                      {settingsForm.pricingMode === "flat_rate" ? (
                        <div className="space-y-3">
                          <p className="text-xs text-muted-foreground">Set fixed prices for each load size</p>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Small Load</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="15.00"
                                  className="bg-background border text-foreground pl-8"
                                  value={settingsForm.smallLoadPrice}
                                  onChange={(e) => setSettingsForm({ ...settingsForm, smallLoadPrice: e.target.value })}
                                  data-testid="input-small-load-price"
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Medium Load</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="25.00"
                                  className="bg-background border text-foreground pl-8"
                                  value={settingsForm.mediumLoadPrice}
                                  onChange={(e) => setSettingsForm({ ...settingsForm, mediumLoadPrice: e.target.value })}
                                  data-testid="input-medium-load-price"
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Large Load</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="40.00"
                                  className="bg-background border text-foreground pl-8"
                                  value={settingsForm.largeLoadPrice}
                                  onChange={(e) => setSettingsForm({ ...settingsForm, largeLoadPrice: e.target.value })}
                                  data-testid="input-large-load-price"
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Extra Large</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="55.00"
                                  className="bg-background border text-foreground pl-8"
                                  value={settingsForm.extraLargeLoadPrice}
                                  onChange={(e) => setSettingsForm({ ...settingsForm, extraLargeLoadPrice: e.target.value })}
                                  data-testid="input-xl-load-price"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-xs text-muted-foreground">Charge by weight for precise pricing</p>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Price per lb</Label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="1.75"
                                  className="bg-background border text-foreground pl-8"
                                  value={settingsForm.pricePerPound}
                                  onChange={(e) => setSettingsForm({ ...settingsForm, pricePerPound: e.target.value })}
                                  data-testid="input-price-per-pound"
                                />
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-muted-foreground text-sm">Minimum Weight (lbs)</Label>
                              <Input
                                type="number"
                                placeholder="10"
                                className="bg-background border text-foreground"
                                value={settingsForm.minimumWeight}
                                onChange={(e) => setSettingsForm({ ...settingsForm, minimumWeight: e.target.value })}
                                data-testid="input-minimum-weight"
                              />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Rush Surcharge (%)</Label>
                            <div className="relative">
                              <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                              <Input
                                type="number"
                                placeholder="50"
                                className="bg-background border text-foreground pl-8"
                                value={settingsForm.rushSurcharge}
                                onChange={(e) => setSettingsForm({ ...settingsForm, rushSurcharge: e.target.value })}
                                data-testid="input-rush-surcharge"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Common pricing settings */}
                      <div className="pt-3 border-t border space-y-3">
                        <p className="text-xs text-muted-foreground font-medium">Additional Fees</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Pickup/Delivery Fee</Label>
                            <div className="relative">
                              <Truck className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="5.00"
                                className="bg-background border text-foreground pl-9"
                                value={settingsForm.pickupDeliveryFee}
                                onChange={(e) => setSettingsForm({ ...settingsForm, pickupDeliveryFee: e.target.value })}
                                data-testid="input-pickup-delivery-fee"
                              />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-muted-foreground text-sm">Dry Cleaning Markup (%)</Label>
                            <div className="relative">
                              <Zap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                              <Input
                                type="number"
                                placeholder="25"
                                className="bg-background border text-foreground pl-9"
                                value={settingsForm.dryCleaningMarkup}
                                onChange={(e) => setSettingsForm({ ...settingsForm, dryCleaningMarkup: e.target.value })}
                                data-testid="input-dry-cleaning-markup"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* WDF Service Tiers Card */}
                  <Card className="bg-card border" data-testid="card-wdf-service-tiers">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <Layers className="w-5 h-5 text-[#C8A661]" />
                        WDF Service Tiers
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-muted-foreground">
                        Configure pricing multipliers and turnaround times for each service tier
                      </p>
                      
                      {/* Regular Tier */}
                      <div className="p-3 bg-background rounded-lg border border-border/30">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-slate-400" />
                            <span className="text-sm font-medium text-foreground">Regular</span>
                          </div>
                          <Badge className="bg-slate-500/20 text-slate-300 text-xs">Base Rate</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">48-72 hour turnaround</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Multiplier:</span>
                          <span className="text-sm font-bold text-foreground">1.00×</span>
                          <span className="text-xs text-muted-foreground ml-auto">${settingsForm.pricePerPound || "1.50"}/lb</span>
                        </div>
                      </div>
                      
                      {/* Express 24hr Tier */}
                      <div className="p-3 bg-background rounded-lg border border-[#C8A661]/30">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-[#C8A661]" />
                            <span className="text-sm font-medium text-foreground">Express 24hr</span>
                          </div>
                          <Badge className="bg-[#C8A661]/20 text-[#C8A661] text-xs">+25%</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">24-hour turnaround</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Multiplier:</span>
                          <span className="text-sm font-bold text-[#C8A661]">1.25×</span>
                          <span className="text-xs text-muted-foreground ml-auto">
                            ${(parseFloat(settingsForm.pricePerPound || "1.50") * 1.25).toFixed(2)}/lb
                          </span>
                        </div>
                      </div>
                      
                      {/* Same Day Rush Tier */}
                      <div className="p-3 bg-background rounded-lg border border-red-500/30">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-400" />
                            <span className="text-sm font-medium text-foreground">Same Day Rush</span>
                          </div>
                          <Badge className="bg-red-500/20 text-red-400 text-xs">+75%</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">Same-day completion</p>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Multiplier:</span>
                          <span className="text-sm font-bold text-red-400">1.75×</span>
                          <span className="text-xs text-muted-foreground ml-auto">
                            ${(parseFloat(settingsForm.pricePerPound || "1.50") * 1.75).toFixed(2)}/lb
                          </span>
                        </div>
                      </div>
                      
                      <div className="pt-2 border-t border-border/30">
                        <div className="flex items-center gap-2 p-2 bg-[#C8A661]/10 rounded-lg">
                          <Lightbulb className="w-4 h-4 text-[#C8A661]" />
                          <p className="text-xs text-muted-foreground">
                            Tier pricing is automatically applied when creating orders with the selected service type
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Calculator Integration Card */}
                  <Card className="bg-card border" data-testid="card-calculator">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <Scale className="w-5 h-5 text-[#C8A661]" />
                        Calculator Integration
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-background rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-[#C8A661]/20 flex items-center justify-center">
                            <Scale className="w-5 h-5 text-[#C8A661]" />
                          </div>
                          <div>
                            <p className="text-white font-medium">Enable Price Calculator</p>
                            <p className="text-xs text-muted-foreground">Show pricing widget on order screen</p>
                          </div>
                        </div>
                        <Switch
                          checked={settingsForm.enableCalculator}
                          onCheckedChange={(checked) => setSettingsForm({ ...settingsForm, enableCalculator: checked })}
                          data-testid="switch-enable-calculator"
                        />
                      </div>

                      <div className="flex items-center justify-between p-4 bg-background rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                            <Coins className="w-5 h-5 text-emerald-400" />
                          </div>
                          <div>
                            <p className="text-white font-medium">Accept Tips</p>
                            <p className="text-xs text-muted-foreground">Allow customers to add gratuity</p>
                          </div>
                        </div>
                        <Switch
                          checked={settingsForm.acceptTips}
                          onCheckedChange={(checked) => setSettingsForm({ ...settingsForm, acceptTips: checked })}
                          data-testid="switch-accept-tips"
                        />
                      </div>

                      {settingsForm.acceptTips && (
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Tip Options (%)</Label>
                          <Input
                            placeholder="15,18,20,25"
                            className="bg-background border text-foreground"
                            value={settingsForm.defaultTipOptions}
                            onChange={(e) => setSettingsForm({ ...settingsForm, defaultTipOptions: e.target.value })}
                            data-testid="input-tip-options"
                          />
                          <p className="text-xs text-muted-foreground/70">Comma-separated percentage options</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Financial Settings Card */}
                  <Card className="bg-card border" data-testid="card-financial">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-[#C8A661]" />
                        Financial Settings
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Tax Rate (%)</Label>
                          <div className="relative">
                            <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                            <Input
                              type="number"
                              step="0.01"
                              placeholder="8.25"
                              className="bg-background border text-foreground pl-8"
                              value={settingsForm.taxRate}
                              onChange={(e) => setSettingsForm({ ...settingsForm, taxRate: e.target.value })}
                              data-testid="input-tax-rate"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Currency</Label>
                          <Select
                            value={settingsForm.currency}
                            onValueChange={(value: "USD" | "CAD" | "EUR" | "GBP") => setSettingsForm({ ...settingsForm, currency: value })}
                          >
                            <SelectTrigger className="bg-background border text-foreground" data-testid="select-currency">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="USD">USD ($)</SelectItem>
                              <SelectItem value="CAD">CAD ($)</SelectItem>
                              <SelectItem value="EUR">EUR (€)</SelectItem>
                              <SelectItem value="GBP">GBP (£)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-muted-foreground text-sm">Order Number Prefix</Label>
                          <div className="relative">
                            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/70" />
                            <Input
                              placeholder="WBH"
                              className="bg-background border text-foreground pl-8"
                              value={settingsForm.orderNumberPrefix}
                              onChange={(e) => setSettingsForm({ ...settingsForm, orderNumberPrefix: e.target.value })}
                              data-testid="input-order-prefix"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5 flex flex-col justify-end">
                          <div className="flex items-center justify-between p-3 bg-background rounded-lg h-10">
                            <div className="flex items-center gap-2">
                              <Printer className="w-4 h-4 text-muted-foreground/70" />
                              <span className="text-sm text-foreground">Auto-Print</span>
                            </div>
                            <Switch
                              checked={settingsForm.autoPrintReceipts}
                              onCheckedChange={(checked) => setSettingsForm({ ...settingsForm, autoPrintReceipts: checked })}
                              data-testid="switch-auto-print"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-muted-foreground text-sm">Receipt Footer Message</Label>
                        <Input
                          placeholder="Thank you for your business!"
                          className="bg-background border text-foreground"
                          value={settingsForm.receiptFooterMessage}
                          onChange={(e) => setSettingsForm({ ...settingsForm, receiptFooterMessage: e.target.value })}
                          data-testid="input-receipt-footer"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Subscription Tiers Card - Full Width */}
                  <Card className="bg-card border lg:col-span-2" data-testid="card-subscription">
                    <CardHeader>
                      <CardTitle className="text-foreground flex items-center gap-2">
                        <Crown className="w-5 h-5 text-[#C8A661]" />
                        Subscription Plans
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Free Plan */}
                        <div 
                          className={`p-5 rounded-xl border-2 transition-all cursor-pointer ${
                            settingsForm.currentPlan === "free"
                              ? "border-[#C8A661] bg-[#C8A661]/10"
                              : "border bg-background hover:border-[#C8A661]/50"
                          }`}
                          onClick={() => setSettingsForm({ ...settingsForm, currentPlan: "free" })}
                          data-testid="plan-free"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="text-lg font-bold text-foreground">Free</h4>
                            {settingsForm.currentPlan === "free" && (
                              <Badge className="bg-[#C8A661] text-white text-xs">Current</Badge>
                            )}
                          </div>
                          <p className="text-3xl font-black text-foreground mb-2">$0<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Up to 50 orders/month</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Basic POS features</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> 3 machines max</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Email support</li>
                          </ul>
                        </div>

                        {/* WashBizHub Pro Plan */}
                        <div 
                          className={`p-5 rounded-xl border-2 transition-all cursor-pointer relative ${
                            settingsForm.currentPlan === "pro"
                              ? "border-[#C8A661] bg-[#C8A661]/10"
                              : "border-[#C8A661]/50 bg-background hover:border-[#C8A661]"
                          }`}
                          onClick={() => setSettingsForm({ ...settingsForm, currentPlan: "pro" })}
                          data-testid="plan-pro"
                        >
                          <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C8A661] text-white text-xs">
                            EVERYTHING INCLUDED
                          </Badge>
                          <div className="flex items-center justify-between mb-3 mt-1">
                            <h4 className="text-lg font-bold text-foreground">WashBizHub Pro</h4>
                            {settingsForm.currentPlan === "pro" && (
                              <Badge className="bg-[#C8A661] text-white text-xs">Current</Badge>
                            )}
                          </div>
                          <p className="text-3xl font-black text-[#C8A661] mb-2">$149<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
                          <p className="text-xs text-emerald-500 mb-3">$124/mo with annual billing</p>
                          <ul className="space-y-2 text-sm text-muted-foreground">
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Unlimited orders</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Unlimited machines</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Route optimization</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> AI diagnostics</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> All tools & templates</li>
                            <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-400" /> Priority support</li>
                          </ul>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Save Button */}
                <div className="flex justify-end">
                  <Button 
                    onClick={saveSettings} 
                    className="bg-[#C8A661] hover:bg-[#9A7209] text-white px-8"
                    data-testid="button-save-settings"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Save Settings
                  </Button>
                </div>
              </div>
  );
}

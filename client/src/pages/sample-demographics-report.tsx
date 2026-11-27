import { useState } from "react";
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { CLEANBIReportBanner } from "@/components/cleanbi/CLEANBIReportBanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Users,
  MapPin,
  DollarSign,
  Home,
  Target,
  TrendingUp,
  Lock,
  Crown,
  FileText,
  Sparkles,
  BarChart3,
  TableIcon,
  PieChart,
  Info,
  Map
} from "lucide-react";
import { DotDensityMap } from "@/components/maps/DotDensityMap";

const SAMPLE_ADDRESS = "4005 W Chandler Blvd, Chandler, AZ 85226";
const SAMPLE_LAT = 33.3048;
const SAMPLE_LNG = -111.9119;
const LAT_LON = "33.3048/-111.9119";

const sampleCompetitors = [
  { lat: 33.3148, lng: -111.9019, name: "Coin Laundry Express", rating: 4.2, reviewCount: 87, distance: 1.2 },
  { lat: 33.2948, lng: -111.9319, name: "WashBoard Laundromat", rating: 4.5, reviewCount: 156, distance: 1.8 },
  { lat: 33.3248, lng: -111.8919, name: "Quick Clean Laundry", rating: 3.9, reviewCount: 45, distance: 2.1 },
  { lat: 33.2848, lng: -111.9219, name: "Suds & Duds", rating: 4.0, reviewCount: 92, distance: 2.5 },
  { lat: 33.3348, lng: -111.9419, name: "Fresh Spin Laundry", rating: 4.3, reviewCount: 68, distance: 2.8 },
];

const populationData = [
  { metric: "2024 Estimated Population", r1: "14,319", r3: "89,892", r5: "259,962", r10: "353,636" },
  { metric: "2029 Projected Population", r1: "14,902", r3: "88,199", r5: "258,200", r10: "354,134" },
  { metric: "2020 Census Population", r1: "15,998", r3: "98,569", r5: "282,047", r10: "356,834" },
  { metric: "2010 Census Population", r1: "12,703", r3: "80,518", r5: "237,994", r10: "144,862" },
  { metric: "Projected Annual Growth 2024-2029", r1: "0.4%", r3: "0.0%", r5: "0.0%", r10: "0.4%" },
  { metric: "Historical Annual Growth 2010-2024", r1: "0.9%", r3: "0.5%", r5: "0.6%", r10: "0.6%" },
];

const householdsData = [
  { metric: "2024 Estimated Households", r1: "5,806", r3: "30,430", r5: "104,727", r10: "82,969" },
  { metric: "2029 Projected Households", r1: "5,790", r3: "36,444", r5: "105,450", r10: "83,701" },
  { metric: "2020 Census Households", r1: "6,125", r3: "34,524", r5: "103,680", r10: "62,819" },
  { metric: "2010 Census Households", r1: "4,802", r3: "31,820", r5: "93,216", r10: "57,809" },
  { metric: "Projected Annual Growth 2024-2029", r1: "-0.3%", r3: "0.6%", r5: "0.1%", r10: "0.2%" },
  { metric: "Historical Annual Growth 2010-2024", r1: "1.4%", r3: "0.8%", r5: "0.9%", r10: "0.6%" },
];

const ageData = [
  { metric: "2024 Est. Population Under 10 Years", r1: "10.7%", r3: "11.2%", r5: "12.8%", r10: "11.1%" },
  { metric: "2024 Est. Population 10 to 19 Years", r1: "12.3%", r3: "12.0%", r5: "12.4%", r10: "11.9%" },
  { metric: "2024 Est. Population 20 to 29 Years", r1: "16.3%", r3: "19.7%", r5: "14.6%", r10: "13.8%" },
  { metric: "2024 Est. Population 30 to 44 Years", r1: "22.5%", r3: "22.4%", r5: "24.2%", r10: "22.5%" },
  { metric: "2024 Est. Population 45 to 59 Years", r1: "19.7%", r3: "18.0%", r5: "18.0%", r10: "19.1%" },
  { metric: "2024 Est. Population 60 to 74 Years", r1: "13.0%", r3: "15.4%", r5: "14.1%", r10: "15.3%" },
  { metric: "2024 Est. Population 75 Years or Over", r1: "5.0%", r3: "5.0%", r5: "3.5%", r10: "6.1%" },
  { metric: "2024 Est. Median Age", r1: "37.0", r3: "38.0", r5: "35.7", r10: "38.1" },
];

const maritalStatusData = [
  { metric: "2024 Est. Male Population", r1: "50.8%", r3: "49.7%", r5: "49.7%", r10: "49.0%" },
  { metric: "2024 Est. Female Population", r1: "49.2%", r3: "50.3%", r5: "50.3%", r10: "50.1%" },
  { metric: "2024 Est. Never Married", r1: "33.0%", r3: "34.3%", r5: "35.8%", r10: "34.3%" },
  { metric: "2024 Est. Now Married", r1: "48.3%", r3: "48.3%", r5: "45.1%", r10: "47.2%" },
  { metric: "2024 Est. Separated or Divorced", r1: "15.4%", r3: "14.8%", r5: "15.9%", r10: "15.2%" },
  { metric: "2024 Est. Widowed", r1: "2.5%", r3: "2.7%", r5: "3.4%", r10: "3.2%" },
];

const incomeData = [
  { metric: "2024 Est. HH Income $200,000 or More", r1: "16.1%", r3: "18.7%", r5: "16.9%", r10: "17.1%" },
  { metric: "2024 Est. HH Income $150,000 to $199,999", r1: "9.5%", r3: "11.6%", r5: "11.9%", r10: "12.0%" },
  { metric: "2024 Est. HH Income $100,000 to $149,999", r1: "22.2%", r3: "21.4%", r5: "20.7%", r10: "21.0%" },
  { metric: "2024 Est. HH Income $75,000 to $99,999", r1: "19.4%", r3: "15.0%", r5: "14.9%", r10: "14.5%" },
  { metric: "2024 Est. HH Income $50,000 to $74,999", r1: "17.2%", r3: "17.1%", r5: "14.0%", r10: "14.8%" },
  { metric: "2024 Est. HH Income $35,000 to $49,999", r1: "5.5%", r3: "7.3%", r5: "8.4%", r10: "8.2%" },
  { metric: "2024 Est. HH Income $25,000 to $34,999", r1: "3.6%", r3: "3.0%", r5: "5.6%", r10: "4.1%" },
  { metric: "2024 Est. HH Income $15,000 to $24,999", r1: "2.1%", r3: "2.7%", r5: "4.4%", r10: "4.5%" },
  { metric: "2024 Est. HH Income Under $15,000", r1: "4.4%", r3: "3.2%", r5: "3.2%", r10: "3.8%" },
  { metric: "2024 Est. Average Household Income", r1: "$130,313", r3: "$143,679", r5: "$134,574", r10: "$140,129" },
  { metric: "2024 Est. Median Household Income", r1: "$100,796", r3: "$113,678", r5: "$105,243", r10: "$109,111" },
  { metric: "2024 Est. Per Capita Income", r1: "$53,679", r3: "$60,968", r5: "$64,849", r10: "$62,689" },
];

const segments = [
  { name: "Young Professionals", pct: 28, count: 25170, color: "#3B82F6" },
  { name: "Families with Children", pct: 24, count: 21574, color: "#22C55E" },
  { name: "Empty Nesters", pct: 22, count: 19776, color: "#A855F7" },
  { name: "Singles", pct: 18, count: 16181, color: "#F97316" },
  { name: "Seniors 65+", pct: 8, count: 7191, color: "#6B7280" },
];

function DataTable({ data, title }: { data: any[]; title: string }) {
  return (
    <div className="mb-6">
      <h3 className="font-semibold mb-3 flex items-center gap-2">
        {title}
      </h3>
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Metric</TableHead>
              <TableHead className="text-right font-semibold">1 mi radius</TableHead>
              <TableHead className="text-right font-semibold">3 mi radius</TableHead>
              <TableHead className="text-right font-semibold">5 mi radius</TableHead>
              <TableHead className="text-right font-semibold">10 min drive</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, idx) => (
              <TableRow key={idx} className={idx % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                <TableCell className="font-medium text-sm">{row.metric}</TableCell>
                <TableCell className="text-right font-mono text-sm">{row.r1}</TableCell>
                <TableCell className="text-right font-mono text-sm">{row.r3}</TableCell>
                <TableCell className="text-right font-mono text-sm">{row.r5}</TableCell>
                <TableCell className="text-right font-mono text-sm">{row.r10}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function SimplePieChart({ data }: { data: typeof segments }) {
  const total = data.reduce((sum, d) => sum + d.pct, 0);
  let cumulativePercent = 0;

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 100 100" className="w-40 h-40">
        {data.map((segment, i) => {
          const startPercent = cumulativePercent;
          cumulativePercent += segment.pct;
          const startAngle = (startPercent / 100) * 360;
          const endAngle = (cumulativePercent / 100) * 360;
          const largeArcFlag = segment.pct > 50 ? 1 : 0;
          const startX = 50 + 40 * Math.cos((Math.PI * (startAngle - 90)) / 180);
          const startY = 50 + 40 * Math.sin((Math.PI * (startAngle - 90)) / 180);
          const endX = 50 + 40 * Math.cos((Math.PI * (endAngle - 90)) / 180);
          const endY = 50 + 40 * Math.sin((Math.PI * (endAngle - 90)) / 180);

          return (
            <path
              key={i}
              d={`M 50 50 L ${startX} ${startY} A 40 40 0 ${largeArcFlag} 1 ${endX} ${endY} Z`}
              fill={segment.color}
              stroke="white"
              strokeWidth="1"
            />
          );
        })}
        <circle cx="50" cy="50" r="20" fill="white" className="dark:fill-gray-900" />
      </svg>
      <div className="space-y-1">
        {data.map((seg) => (
          <div key={seg.name} className="flex items-center gap-2 text-sm">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }} />
            <span>{seg.name}</span>
            <span className="text-muted-foreground">({seg.pct}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SampleDemographicsReport() {
  const [viewMode, setViewMode] = useState<"table" | "visual">("visual");

  return (
    <>
      <SEO
        title="Sample Demographics Report — WashBizHub"
        description="See a professional demographics report sample. Understand population, income, housing, and laundry market potential for any location."
        canonicalUrl="/sample-demographics-report"
      />

      <div className="min-h-screen bg-background">
        <CLEANBIReportBanner
          label="Demographics Intelligence Report"
          address="Sample Location — Austin, TX 78701"
          generatedAt={new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
        />
        <div className="bg-gradient-to-b from-primary/5 to-background border-b">
          <div className="max-w-6xl mx-auto px-4 py-6">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <Badge variant="secondary" className="mb-2">
                  <FileText className="w-3 h-3 mr-1" />
                  Sample Report
                </Badge>
                <h1 className="text-2xl font-bold">Demographics Analysis Report</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                  <MapPin className="w-4 h-4" />
                  <span>{SAMPLE_ADDRESS}</span>
                  <span className="text-xs">({LAT_LON})</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href="/demographic-clusterer">
                  <Button data-testid="button-generate-own">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Your Report - $39
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="gap-1">
                <Info className="w-3 h-3" />
                Banks prefer Table view for due diligence
              </Badge>
            </div>
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "table" | "visual")}>
              <TabsList>
                <TabsTrigger value="visual" className="gap-1" data-testid="tab-visual">
                  <BarChart3 className="w-4 h-4" />
                  Visual
                </TabsTrigger>
                <TabsTrigger value="table" className="gap-1" data-testid="tab-table">
                  <TableIcon className="w-4 h-4" />
                  Table (Excel)
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Card className="mb-6 border-2 border-primary/20">
            <CardContent className="py-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-green-600">A</div>
                  <div className="text-xs text-muted-foreground">Market Grade</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#C8A661]">87</div>
                  <div className="text-xs text-muted-foreground">CLEANBI Score</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">89,892</div>
                  <div className="text-xs text-muted-foreground">Pop (3mi)</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-[#C8A661]">$113,678</div>
                  <div className="text-xs text-muted-foreground">Median HH Income</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">38.0</div>
                  <div className="text-xs text-muted-foreground">Median Age</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {viewMode === "table" ? (
            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    Population
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable data={populationData} title="" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Home className="w-5 h-5 text-[#C8A661]" />
                    Households
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable data={householdsData} title="" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    Age Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable data={ageData} title="" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    Marital Status & Gender
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable data={maritalStatusData} title="" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-[#C8A661]" />
                    Income
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DataTable data={incomeData} title="" />
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Population (3mi)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">89,892</div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-green-600 border-green-600">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        +0.5% annual growth
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                      1mi: 14,319 | 5mi: 259,962
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      Median HH Income
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-[#C8A661]">$113,678</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Above national average ($WashBizHub)
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                      1mi: $100,796 | 5mi: $105,243
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Home className="w-4 h-4" />
                      Households (3mi)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">30,430</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      Avg 2.95 persons/household
                    </div>
                    <div className="text-xs text-muted-foreground mt-2">
                      1mi: 5,806 | 5mi: 104,727
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Map className="w-5 h-5 text-[#C8A661]" />
                    Population Density Map
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <DotDensityMap
                    lat={SAMPLE_LAT}
                    lng={SAMPLE_LNG}
                    address={SAMPLE_ADDRESS}
                    population={89892}
                    medianIncome={113678}
                    radius={3}
                    height="400px"
                    competitors={sampleCompetitors}
                    showControls={true}
                    initialView="dotDensity"
                  />
                  <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      <strong>About this map:</strong> Each dot represents approximately 50 households. 
                      Toggle between Population Density, Income Overlay, and Opportunity Heatmap views.
                      Red markers show competitor locations within the radius.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PieChart className="w-5 h-5 text-[#C8A661]" />
                      Customer Segments (3mi)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <SimplePieChart data={segments} />
                    <Separator className="my-4" />
                    <div className="text-sm text-muted-foreground">
                      <strong>Key Insight:</strong> 52% of the population are young professionals 
                      and families - prime laundromat customers who value convenience.
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-[#C8A661]" />
                      Income Distribution (3mi)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {[
                        { bracket: "$200K+", pct: 18.7, color: "bg-green-500" },
                        { bracket: "$150K-$200K", pct: 11.6, color: "bg-green-400" },
                        { bracket: "$100K-$150K", pct: 21.4, color: "bg-blue-500" },
                        { bracket: "$75K-$100K", pct: 15.0, color: "bg-blue-400" },
                        { bracket: "$50K-$75K", pct: 17.1, color: "bg-yellow-500" },
                        { bracket: "Under $50K", pct: 16.2, color: "bg-gray-400" },
                      ].map((inc) => (
                        <div key={inc.bracket} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span>{inc.bracket}</span>
                            <span className="font-medium">{inc.pct}%</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full ${inc.color}`} style={{ width: `${inc.pct * 3}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 p-3 bg-muted/50 rounded-lg text-center">
                      <div className="text-lg font-bold text-[#C8A661]">$113,678</div>
                      <div className="text-xs text-muted-foreground">Median Household Income</div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C8A661]" />
                    Age Distribution (3mi radius)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-7 gap-2">
                    {[
                      { age: "0-9", pct: 11.2 },
                      { age: "10-19", pct: 12.0 },
                      { age: "20-29", pct: 19.7 },
                      { age: "30-44", pct: 22.4 },
                      { age: "45-59", pct: 18.0 },
                      { age: "60-74", pct: 15.4 },
                      { age: "75+", pct: 5.0 },
                    ].map((a) => (
                      <div key={a.age} className="text-center">
                        <div className="h-24 bg-muted rounded-t-lg relative overflow-hidden">
                          <div 
                            className="absolute bottom-0 left-0 right-0 bg-[#C8A661]"
                            style={{ height: `${a.pct * 4}%` }}
                          />
                        </div>
                        <div className="text-xs font-medium mt-1">{a.age}</div>
                        <div className="text-xs text-muted-foreground">{a.pct}%</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold">38.0</div>
                      <div className="text-xs text-muted-foreground">Median Age</div>
                    </div>
                    <Separator orientation="vertical" className="h-10" />
                    <div className="text-sm text-muted-foreground max-w-xs">
                      Prime working-age population (20-44) represents <strong>42%</strong> of residents
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card className="my-6 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
            <CardContent className="py-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-blue-900 dark:text-blue-100">What is Dot Density?</h4>
                  <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                    Dot density maps show population distribution where each dot represents a number of people 
                    (e.g., 1 dot = 100 people). Dense clusters of dots indicate higher population concentration. 
                    This helps visualize where potential customers actually live vs just seeing numbers.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6 relative overflow-hidden">
            <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex items-center justify-center">
              <div className="text-center p-6">
                <Lock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Premium Insights</h3>
                <p className="text-muted-foreground mb-4 max-w-md">
                  Unlock customer personas, laundry behavior predictions, spending power analysis, 
                  and actionable recommendations.
                </p>
                <div className="flex gap-3 justify-center">
                  <Link href="/demographic-clusterer">
                    <Button data-testid="button-unlock-report">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Get Full Report - $39
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button variant="outline" data-testid="button-view-pro">
                      <Crown className="w-4 h-4 mr-2" />
                      Unlimited with Pro
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#C8A661]" />
                Customer Personas & Laundry Behavior
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4 opacity-30">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-4 border rounded-lg">
                    <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                    <div className="h-3 bg-muted rounded w-1/2 mb-4" />
                    <div className="space-y-2">
                      <div className="h-3 bg-muted rounded" />
                      <div className="h-3 bg-muted rounded w-5/6" />
                      <div className="h-3 bg-muted rounded w-4/6" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-[#C8A661]/10 to-[#C8A661]/5 border-[#C8A661]/30">
            <CardContent className="py-8">
              <div className="text-center max-w-2xl mx-auto">
                <h2 className="text-2xl font-bold mb-3">Ready to Analyze Your Location?</h2>
                <p className="text-muted-foreground mb-6">
                  Get a complete demographics report with customer personas, spending analysis, 
                  and AI-powered recommendations for any address.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/demographic-clusterer">
                    <Button size="lg" className="gap-2" data-testid="button-generate-report">
                      <Sparkles className="w-4 h-4" />
                      Generate Report - $39
                    </Button>
                  </Link>
                  <Link href="/pricing">
                    <Button size="lg" variant="outline" className="gap-2" data-testid="button-pro-unlimited">
                      <Crown className="w-4 h-4" />
                      WashBizHub Pro - $149/mo
                    </Button>
                  </Link>
                </div>
                <p className="text-sm text-muted-foreground mt-4">
                  Pro members get unlimited reports across all analysis tools
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

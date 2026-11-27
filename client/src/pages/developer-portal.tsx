import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import {
  Code2,
  Copy,
  Check,
  Key,
  Zap,
  ArrowRight,
  Shield,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Globe,
  Server,
  BarChart3,
  Crown,
  Building2,
  ExternalLink,
  Terminal,
  FileCode2,
  Lock,
  ChevronRight,
  Activity,
  Target,
  MapPin,
  Users,
  Search,
} from "lucide-react";

const NAVY = "#0A1628";
const NAVY_LIGHT = "#0f1f38";
const NAVY_BORDER = "#1a2d4a";
const GOLD = "#C8A661";
const GOLD_HOVER = "#b8964d";
const CODE_BG = "#0d1117";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="absolute top-3 right-3 p-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
      data-testid="button-copy-code"
    >
      {copied ? (
        <Check className="w-4 h-4 text-green-400" />
      ) : (
        <Copy className="w-4 h-4 text-gray-400" />
      )}
    </button>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  return (
    <div className="relative rounded-lg overflow-hidden" style={{ backgroundColor: CODE_BG }}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
        <span className="text-xs font-mono text-gray-400">{language}</span>
      </div>
      <CopyButton text={code} />
      <pre className="p-4 overflow-x-auto text-sm font-mono text-gray-300 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const ENDPOINTS = [
  {
    id: "healthcheck",
    method: "GET",
    path: "/api/v1/healthcheck",
    title: "Health Check",
    description: "Check API status. No authentication required.",
    auth: false,
    credits: 0,
    params: [],
    responseSchema: `{
  "status": "ok",
  "version": "1.0.0",
  "timestamp": "2025-01-15T12:00:00.000Z"
}`,
    curl: `curl https://washbizhub.com/api/v1/healthcheck`,
    javascript: `const response = await fetch("https://washbizhub.com/api/v1/healthcheck");
const data = await response.json();
console.log(data.status); // "ok"`,
    python: `import requests

response = requests.get("https://washbizhub.com/api/v1/healthcheck")
data = response.json()
print(data["status"])  # "ok"`,
  },
  {
    id: "score",
    method: "POST",
    path: "/api/v1/cleanbi/score",
    title: "Score Address",
    description: "Get a CLEANBI score for any US address. Returns score (0-100), letter grade, opportunity level, and scoring factors.",
    auth: true,
    credits: 1,
    params: [
      { name: "address", type: "string", required: true, description: "Full US street address to score" },
    ],
    responseSchema: `{
  "score": 82,
  "grade": "B",
  "opportunityLevel": "promising",
  "factors": {
    "competitorCount": 3,
    "populationDensity": 4250,
    "medianIncome": 62500,
    "trafficScore": 78,
    "walkScore": 71
  },
  "creditsUsed": 1,
  "creditsRemaining": 999
}`,
    curl: `curl -X POST https://washbizhub.com/api/v1/cleanbi/score \\
  -H "Authorization: Bearer your_api_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{"address": "4521 Westheimer Rd, Houston, TX 77027"}'`,
    javascript: `const response = await fetch("https://washbizhub.com/api/v1/cleanbi/score", {
  method: "POST",
  headers: {
    "Authorization": "Bearer your_api_key_here",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    address: "4521 Westheimer Rd, Houston, TX 77027",
  }),
});

const data = await response.json();
console.log(data.score);           // 82
console.log(data.grade);           // "B"
console.log(data.opportunityLevel); // "promising"`,
    python: `import requests

response = requests.post(
    "https://washbizhub.com/api/v1/cleanbi/score",
    headers={
        "Authorization": "Bearer your_api_key_here",
        "Content-Type": "application/json",
    },
    json={"address": "4521 Westheimer Rd, Houston, TX 77027"},
)

data = response.json()
print(f"Score: {data['score']}")           # 82
print(f"Grade: {data['grade']}")           # "B"
print(f"Opportunity: {data['opportunityLevel']}")  # "promising"`,
  },
  {
    id: "analyze",
    method: "POST",
    path: "/api/v1/cleanbi/analyze",
    title: "Full Analysis",
    description: "Run a comprehensive CLEANBI analysis with optional competitor, demographic, and property data. Returns the full enriched data set.",
    auth: true,
    credits: 5,
    params: [
      { name: "address", type: "string", required: true, description: "Full US street address to analyze" },
      { name: "includeCompetitors", type: "boolean", required: false, description: "Include nearby competitor data (default: true)" },
      { name: "includeDemographics", type: "boolean", required: false, description: "Include Census demographic data (default: true)" },
      { name: "includeProperty", type: "boolean", required: false, description: "Include property assessment data (default: false)" },
    ],
    responseSchema: `{
  "score": 82,
  "grade": "B",
  "opportunityLevel": "promising",
  "address": "4521 Westheimer Rd, Houston, TX 77027",
  "lat": 29.7428,
  "lng": -95.4618,
  "factors": { ... },
  "competitors": [
    {
      "name": "Clean City Laundry",
      "distance": 0.8,
      "rating": 4.2,
      "reviewCount": 156
    }
  ],
  "demographics": {
    "populationDensity": 4250,
    "medianIncome": 62500,
    "renterPercentage": 68,
    "totalHouseholds": 12400
  },
  "property": {
    "assessedValue": 450000,
    "yearBuilt": 1998,
    "buildingSqFt": 3200,
    "propertyType": "Commercial"
  },
  "creditsUsed": 5,
  "creditsRemaining": 995
}`,
    curl: `curl -X POST https://washbizhub.com/api/v1/cleanbi/analyze \\
  -H "Authorization: Bearer your_api_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{
    "address": "4521 Westheimer Rd, Houston, TX 77027",
    "includeCompetitors": true,
    "includeDemographics": true,
    "includeProperty": true
  }'`,
    javascript: `const response = await fetch("https://washbizhub.com/api/v1/cleanbi/analyze", {
  method: "POST",
  headers: {
    "Authorization": "Bearer your_api_key_here",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    address: "4521 Westheimer Rd, Houston, TX 77027",
    includeCompetitors: true,
    includeDemographics: true,
    includeProperty: true,
  }),
});

const data = await response.json();
console.log(data.competitors);   // Array of nearby competitors
console.log(data.demographics);  // Census demographic data
console.log(data.property);      // Property assessment data`,
    python: `import requests

response = requests.post(
    "https://washbizhub.com/api/v1/cleanbi/analyze",
    headers={
        "Authorization": "Bearer your_api_key_here",
        "Content-Type": "application/json",
    },
    json={
        "address": "4521 Westheimer Rd, Houston, TX 77027",
        "includeCompetitors": True,
        "includeDemographics": True,
        "includeProperty": True,
    },
)

data = response.json()
print(f"Competitors: {len(data['competitors'])}")
print(f"Median Income: " + str(data['demographics']['medianIncome']))`,
  },
  {
    id: "competitors",
    method: "GET",
    path: "/api/v1/cleanbi/competitors",
    title: "Get Competitors",
    description: "Find laundromat competitors near a given address or coordinates. Returns a list with ratings, review counts, and distances.",
    auth: true,
    credits: 2,
    params: [
      { name: "address", type: "string (query)", required: false, description: "Full US street address (provide address OR lat/lng)" },
      { name: "lat", type: "number (query)", required: false, description: "Latitude coordinate" },
      { name: "lng", type: "number (query)", required: false, description: "Longitude coordinate" },
    ],
    responseSchema: `{
  "competitors": [
    {
      "id": "comp_abc123",
      "name": "Clean City Laundry",
      "lat": 29.7435,
      "lng": -95.4601,
      "rating": 4.2,
      "reviewCount": 156,
      "distance": 0.8
    },
    {
      "id": "comp_def456",
      "name": "SpinCycle Express",
      "lat": 29.7412,
      "lng": -95.4655,
      "rating": 3.8,
      "reviewCount": 89,
      "distance": 1.2
    }
  ],
  "totalFound": 2,
  "searchRadius": "3 miles",
  "creditsUsed": 2,
  "creditsRemaining": 998
}`,
    curl: `curl "https://washbizhub.com/api/v1/cleanbi/competitors?address=4521+Westheimer+Rd,+Houston,+TX+77027" \\
  -H "Authorization: Bearer your_api_key_here"`,
    javascript: `const params = new URLSearchParams({
  address: "4521 Westheimer Rd, Houston, TX 77027",
});

const response = await fetch(
  \`https://washbizhub.com/api/v1/cleanbi/competitors?\${params}\`,
  {
    headers: {
      "Authorization": "Bearer your_api_key_here",
    },
  }
);

const data = await response.json();
data.competitors.forEach((c) => {
  console.log(\`\${c.name} - \${c.distance}mi (\${c.rating} stars)\`);
});`,
    python: `import requests

response = requests.get(
    "https://washbizhub.com/api/v1/cleanbi/competitors",
    headers={"Authorization": "Bearer your_api_key_here"},
    params={"address": "4521 Westheimer Rd, Houston, TX 77027"},
)

data = response.json()
for comp in data["competitors"]:
    print(f"{comp['name']} - {comp['distance']}mi ({comp['rating']} stars)")`,
  },
  {
    id: "demographics",
    method: "GET",
    path: "/api/v1/cleanbi/demographics",
    title: "Get Demographics",
    description: "Retrieve Census demographic data for an address. Returns population density, median income, renter percentage, and household statistics.",
    auth: true,
    credits: 2,
    params: [
      { name: "address", type: "string (query)", required: true, description: "Full US street address" },
    ],
    responseSchema: `{
  "demographics": {
    "populationDensity": 4250,
    "medianIncome": 62500,
    "renterPercentage": 68,
    "totalHouseholds": 12400,
    "totalPopulation": 34200,
    "medianAge": 34,
    "povertyRate": 12.5
  },
  "creditsUsed": 2,
  "creditsRemaining": 998
}`,
    curl: `curl "https://washbizhub.com/api/v1/cleanbi/demographics?address=4521+Westheimer+Rd,+Houston,+TX+77027" \\
  -H "Authorization: Bearer your_api_key_here"`,
    javascript: `const params = new URLSearchParams({
  address: "4521 Westheimer Rd, Houston, TX 77027",
});

const response = await fetch(
  \`https://washbizhub.com/api/v1/cleanbi/demographics?\${params}\`,
  {
    headers: {
      "Authorization": "Bearer your_api_key_here",
    },
  }
);

const data = await response.json();
console.log(\`Median Income: $\${data.demographics.medianIncome.toLocaleString()}\`);
console.log(\`Renter %: \${data.demographics.renterPercentage}%\`);`,
    python: `import requests

response = requests.get(
    "https://washbizhub.com/api/v1/cleanbi/demographics",
    headers={"Authorization": "Bearer your_api_key_here"},
    params={"address": "4521 Westheimer Rd, Houston, TX 77027"},
)

data = response.json()
demo = data["demographics"]
print(f"Median Income: " + str(demo['medianIncome']))
print(f"Renter %: {demo['renterPercentage']}%")`,
  },
];

const PRICING_TIERS = [
  {
    name: "API Basic",
    price: "$99",
    period: "/month",
    calls: "1,000",
    rateLimit: "10 req/min",
    tier: "basic",
    features: [
      "1,000 API calls/month",
      "Score endpoint access",
      "Competitor endpoint access",
      "Demographics endpoint access",
      "Standard support",
      "API key management",
    ],
  },
  {
    name: "API Pro",
    price: "$299",
    period: "/month",
    calls: "5,000",
    rateLimit: "30 req/min",
    tier: "pro",
    popular: true,
    features: [
      "5,000 API calls/month",
      "Full Analysis endpoint",
      "All Basic endpoints",
      "Property data access",
      "Priority support",
      "Webhook notifications",
      "Usage analytics dashboard",
    ],
  },
  {
    name: "API Enterprise",
    price: "$499",
    period: "/month",
    calls: "Unlimited",
    rateLimit: "100 req/min",
    tier: "enterprise",
    features: [
      "Unlimited API calls",
      "All Pro endpoints",
      "Bulk analysis endpoint",
      "Custom rate limits",
      "Dedicated account manager",
      "White-label responses",
      "SLA guarantee (99.9%)",
      "Custom integrations",
    ],
  },
];

const ERROR_CODES = [
  { code: "200", description: "Success", meaning: "Request completed successfully" },
  { code: "400", description: "Bad Request", meaning: "Missing or invalid parameters" },
  { code: "401", description: "Unauthorized", meaning: "Missing or invalid API key" },
  { code: "403", description: "Forbidden", meaning: "Insufficient permissions or credits" },
  { code: "404", description: "Not Found", meaning: "Endpoint or resource not found" },
  { code: "429", description: "Too Many Requests", meaning: "Rate limit exceeded" },
  { code: "500", description: "Internal Server Error", meaning: "Unexpected server error" },
];

function EndpointSection({ endpoint }: { endpoint: typeof ENDPOINTS[0] }) {
  const [codeTab, setCodeTab] = useState("curl");

  const methodColors: Record<string, string> = {
    GET: "bg-green-500/20 text-green-400 border-green-500/30",
    POST: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    PUT: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
    DELETE: "bg-red-500/20 text-red-400 border-red-500/30",
  };

  return (
    <div className="space-y-6" data-testid={`endpoint-${endpoint.id}`}>
      <div className="flex flex-wrap items-center gap-3">
        <Badge className={`font-mono text-xs ${methodColors[endpoint.method] || ""}`}>
          {endpoint.method}
        </Badge>
        <code className="text-sm font-mono text-gray-300">{endpoint.path}</code>
        {endpoint.auth && (
          <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
            <Lock className="w-3 h-3 mr-1" />
            Auth Required
          </Badge>
        )}
        {endpoint.credits > 0 && (
          <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
            {endpoint.credits} credit{endpoint.credits > 1 ? "s" : ""}
          </Badge>
        )}
      </div>

      <p className="text-gray-300 text-sm">{endpoint.description}</p>

      {endpoint.params.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Parameters</h4>
          <div className="rounded-lg overflow-hidden border border-white/10">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-gray-400 text-xs">Name</TableHead>
                  <TableHead className="text-gray-400 text-xs">Type</TableHead>
                  <TableHead className="text-gray-400 text-xs">Required</TableHead>
                  <TableHead className="text-gray-400 text-xs">Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {endpoint.params.map((param) => (
                  <TableRow key={param.name} className="border-white/10">
                    <TableCell className="font-mono text-xs text-[#C8A661]">{param.name}</TableCell>
                    <TableCell className="text-xs text-gray-400">{param.type}</TableCell>
                    <TableCell>
                      {param.required ? (
                        <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-xs">Required</Badge>
                      ) : (
                        <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30 text-xs">Optional</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-gray-300">{param.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-white mb-3">Response</h4>
        <CodeBlock code={endpoint.responseSchema} language="JSON" />
      </div>

      <div>
        <h4 className="text-sm font-semibold text-white mb-3">Code Examples</h4>
        <Tabs value={codeTab} onValueChange={setCodeTab}>
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="curl" className="data-[state=active]:bg-white/10 text-xs" data-testid={`tab-code-curl-${endpoint.id}`}>
              <Terminal className="w-3 h-3 mr-1.5" />
              cURL
            </TabsTrigger>
            <TabsTrigger value="javascript" className="data-[state=active]:bg-white/10 text-xs" data-testid={`tab-code-js-${endpoint.id}`}>
              <FileCode2 className="w-3 h-3 mr-1.5" />
              JavaScript
            </TabsTrigger>
            <TabsTrigger value="python" className="data-[state=active]:bg-white/10 text-xs" data-testid={`tab-code-python-${endpoint.id}`}>
              <Code2 className="w-3 h-3 mr-1.5" />
              Python
            </TabsTrigger>
          </TabsList>
          <TabsContent value="curl" className="mt-3">
            <CodeBlock code={endpoint.curl} language="bash" />
          </TabsContent>
          <TabsContent value="javascript" className="mt-3">
            <CodeBlock code={endpoint.javascript} language="javascript" />
          </TabsContent>
          <TabsContent value="python" className="mt-3">
            <CodeBlock code={endpoint.python} language="python" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default function DeveloperPortal() {
  const [activeEndpoint, setActiveEndpoint] = useState("score");

  return (
    <>
      <Helmet>
        <title>CLEANBI API — Laundromat Location Intelligence REST API | Developer Portal — WashBizHub</title>
        <meta name="description" content="Integrate CLEANBI's 17-factor laundromat location intelligence into your applications via REST API. Score addresses, analyze competitors, access demographics, and get revenue projections programmatically. Included with Business plan ($149/mo). Built by Nick Kremers and the WashBizHub-member WashBizHub community." />
        <link rel="canonical" href="https://washbizhub.com/developers" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
        <meta name="author" content="Nick Kremers" />
        <meta name="keywords" content="CLEANBI API, laundromat API, laundromat location intelligence API, laundromat data API, laundromat demographics API, laundromat competitor API, laundromat scoring API, WashBizHub developer portal, laundromat SaaS API, commercial laundry API, coin laundry data API, laundromat market analysis API" />

        <meta property="og:title" content="CLEANBI API — Laundromat Location Intelligence REST API — Developer Portal" />
        <meta property="og:description" content="Programmatic access to the most comprehensive laundromat location intelligence platform. Score addresses, analyze competitors, and access demographic data via REST API. 17-factor analysis, real-time data, simple JSON responses." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://washbizhub.com/developers" />
        <meta property="og:site_name" content="WashBizHub" />
        <meta property="og:locale" content="en_US" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="CLEANBI API — Laundromat Location Intelligence REST API" />
        <meta name="twitter:description" content="Score laundromat locations, analyze competitors, and access demographics via REST API. 17-factor CLEANBI analysis. Built by WashBizHub." />

        <meta name="geo.region" content="US" />
        <meta name="geo.placename" content="United States" />

        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebAPI",
          "name": "CLEANBI API",
          "description": "REST API for laundromat location intelligence. Score addresses with 17-factor analysis, analyze competitors, access demographics, and get revenue projections.",
          "url": "https://washbizhub.com/developers",
          "documentation": "https://washbizhub.com/developers",
          "provider": {
            "@type": "Organization",
            "name": "WashBizHub",
            "url": "https://washbizhub.com",
            "founder": { "@type": "Person", "name": "Nick Kremers", "jobTitle": "Founder & CEO", "knowsAbout": ["Laundromat Industry", "Business Intelligence", "Location Analytics"] },
            "sameAs": ["https://facebook.com/groups/thelaundromat"]
          },
          "termsOfService": "https://washbizhub.com/terms",
          "offers": [
            { "@type": "Offer", "name": "API Basic", "price": "99", "priceCurrency": "USD", "description": "1,000 API calls per month, 30 req/min" },
            { "@type": "Offer", "name": "API Pro", "price": "299", "priceCurrency": "USD", "description": "5,000 API calls per month, 120 req/min, priority support" },
            { "@type": "Offer", "name": "API Enterprise", "price": "499", "priceCurrency": "USD", "description": "Unlimited API calls, 500 req/min, dedicated support, custom SLA" }
          ]
        })}</script>

        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            { "@type": "Question", "name": "What is the CLEANBI API?", "acceptedAnswer": { "@type": "Answer", "text": "The CLEANBI API is a REST API that provides programmatic access to WashBizHub's 17-factor laundromat location intelligence system. Developers, investors, and SaaS companies can score any US address for laundromat viability, analyze nearby competitors, access demographic data, and get revenue projections through simple HTTP requests with JSON responses." } },
            { "@type": "Question", "name": "How much does the CLEANBI API cost?", "acceptedAnswer": { "@type": "Answer", "text": "API access is included with WashBizHub Broker / Elite ($399/mo) which provides 5,000 API calls per month, 120 requests per minute, and priority support. Enterprise plans (contact sales) include unlimited API calls, 500 requests per minute, dedicated support, and custom SLAs." } },
            { "@type": "Question", "name": "What endpoints does the CLEANBI API offer?", "acceptedAnswer": { "@type": "Answer", "text": "Four main endpoints: POST /api/v1/cleanbi/score (CLEANBI grade + 17 factors), POST /api/v1/cleanbi/analyze (full location analysis), GET /api/v1/cleanbi/competitors (nearby laundromats with ratings), and GET /api/v1/cleanbi/demographics (Census demographic data)." } },
            { "@type": "Question", "name": "How do I authenticate with the CLEANBI API?", "acceptedAnswer": { "@type": "Answer", "text": "Use Bearer token authentication. Generate your API key from the WashBizHub White Label Admin dashboard and include it as: Authorization: Bearer wbh_live_your_key_here." } },
            { "@type": "Question", "name": "What is the CLEANBI scoring methodology?", "acceptedAnswer": { "@type": "Answer", "text": "CLEANBI analyzes 17 weighted factors in 5 categories: Customers (population density, median income, renter %), Location (traffic, visibility, parking), Efficiency (machine utilization, utility costs), Adapt (competition density, market saturation), Numbers (revenue potential, cap rate, ROI). Grades: A (85+), B (70-84), C (55-69), Needs Work (below 55)." } },
            { "@type": "Question", "name": "Who built the CLEANBI API?", "acceptedAnswer": { "@type": "Answer", "text": "Built by WashBizHub, the laundromat industry's leading intelligence platform founded by Nick Kremers. WashBizHub serves laundromat professionals with AI-powered tools for location analysis, valuation, equipment diagnostics, and deal evaluation." } }
          ]
        })}</script>

        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "WashBizHub", "item": "https://washbizhub.com" },
            { "@type": "ListItem", "position": 2, "name": "Developer Portal", "item": "https://washbizhub.com/developers" }
          ]
        })}</script>
      </Helmet>

      <div className="min-h-screen" style={{ backgroundColor: NAVY }}>
        <section className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_LIGHT} 50%, ${NAVY} 100%)` }}>
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-20 left-10 w-72 h-72 rounded-full" style={{ background: `radial-gradient(circle, ${GOLD}40, transparent 70%)` }} />
            <div className="absolute bottom-10 right-20 w-96 h-96 rounded-full" style={{ background: `radial-gradient(circle, ${GOLD}20, transparent 70%)` }} />
          </div>

          <div className="max-w-6xl mx-auto px-6 py-20 md:py-28 relative z-10">
            <div className="text-center max-w-3xl mx-auto">
              <Badge className="mb-6 bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30" data-testid="badge-api-version">
                <Zap className="w-3 h-3 mr-1.5" />
                REST API v1.0
              </Badge>

              <h1
                className="text-5xl md:text-7xl font-black text-white mb-6 tracking-tight leading-none"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                data-testid="text-hero-title"
              >
                CLEANBI{" "}
                <span style={{ color: GOLD }}>API</span>
              </h1>

              <p className="text-lg md:text-xl text-gray-400 mb-10 leading-relaxed max-w-2xl mx-auto">
                Programmatic access to the most comprehensive laundromat location intelligence platform.
                Score addresses, analyze competitors, and access demographic data through a simple REST API.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link href="/admin/white-label">
                  <Button
                    size="lg"
                    className="text-base font-semibold px-8"
                    style={{ backgroundColor: GOLD, color: NAVY }}
                    data-testid="button-get-started"
                  >
                    Get API Key
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <a href="#api-reference">
                  <Button
                    size="lg"
                    variant="outline"
                    className="text-base font-semibold px-8 border-gray-600 text-gray-300"
                    data-testid="button-view-docs"
                  >
                    <Code2 className="w-5 h-5 mr-2" />
                    View Docs
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6" style={{ backgroundColor: NAVY_LIGHT }}>
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-quickstart-title">
                Get Started in 3 Steps
              </h2>
              <p className="text-gray-400 text-lg">From API key to live data in under 5 minutes</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  step: "1",
                  title: "Get Your API Key",
                  description: "Create a white-label account and generate an API key from the admin dashboard.",
                  icon: Key,
                },
                {
                  step: "2",
                  title: "Make Your First Request",
                  description: "Send a POST request to the score endpoint with any US address.",
                  icon: Terminal,
                },
                {
                  step: "3",
                  title: "Get Location Intelligence",
                  description: "Receive CLEANBI scores, competitor data, and demographic insights instantly.",
                  icon: BarChart3,
                },
              ].map((item) => (
                <div key={item.step} className="text-center" data-testid={`quickstart-step-${item.step}`}>
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
                    style={{ backgroundColor: `${GOLD}20`, border: `2px solid ${GOLD}40` }}
                  >
                    <item.icon className="w-6 h-6" style={{ color: GOLD }} />
                  </div>
                  <div
                    className="text-sm font-bold mb-2 uppercase tracking-wider"
                    style={{ color: GOLD }}
                  >
                    Step {item.step}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <CodeBlock
                code={`curl -X POST https://washbizhub.com/api/v1/cleanbi/score \\
  -H "Authorization: Bearer wbh_live_abc123..." \\
  -H "Content-Type: application/json" \\
  -d '{"address": "4521 Westheimer Rd, Houston, TX 77027"}'`}
                language="Quick Start Example"
              />
            </div>
          </div>
        </section>

        <section id="api-reference" className="py-20 px-6" style={{ backgroundColor: NAVY }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-api-reference-title">
                API Reference
              </h2>
              <p className="text-gray-400 text-lg">Complete documentation for all CLEANBI API endpoints</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
              <nav className="lg:w-64 shrink-0">
                <div className="sticky top-20 space-y-1">
                  {ENDPOINTS.map((ep) => {
                    const methodColors: Record<string, string> = {
                      GET: "text-green-400",
                      POST: "text-blue-400",
                    };
                    return (
                      <button
                        key={ep.id}
                        onClick={() => setActiveEndpoint(ep.id)}
                        className={`w-full text-left px-4 py-3 rounded-lg text-sm font-medium transition-colors flex items-center gap-3 ${
                          activeEndpoint === ep.id
                            ? "bg-white/10 text-white"
                            : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                        }`}
                        data-testid={`nav-endpoint-${ep.id}`}
                      >
                        <span className={`font-mono text-xs ${methodColors[ep.method] || ""}`}>
                          {ep.method}
                        </span>
                        {ep.title}
                      </button>
                    );
                  })}
                </div>
              </nav>

              <div className="flex-1 min-w-0">
                <Card className="border-0" style={{ backgroundColor: NAVY_LIGHT, borderColor: NAVY_BORDER }}>
                  <CardContent className="p-6 md:p-8">
                    {ENDPOINTS.filter((ep) => ep.id === activeEndpoint).map((ep) => (
                      <EndpointSection key={ep.id} endpoint={ep} />
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6" style={{ backgroundColor: NAVY_LIGHT }}>
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4" data-testid="text-pricing-title">
                API Pricing
              </h2>
              <p className="text-gray-400 text-lg">Simple, transparent pricing that scales with your usage</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {PRICING_TIERS.map((tier) => (
                <Card
                  key={tier.name}
                  className={`relative overflow-visible ${tier.popular ? "ring-2" : ""}`}
                  style={{
                    backgroundColor: NAVY,
                    borderColor: tier.popular ? GOLD : NAVY_BORDER,
                  }}
                  data-testid={`pricing-card-${tier.tier}`}
                >
                  {tier.popular && (
                    <div
                      className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-bold px-4 py-1 rounded-full"
                      style={{ backgroundColor: GOLD, color: NAVY }}
                    >
                      MOST POPULAR
                    </div>
                  )}
                  <CardHeader className="pb-2">
                    <CardTitle className="text-white text-lg">{tier.name}</CardTitle>
                    <div className="flex items-baseline gap-1 mt-2">
                      <span className="text-4xl font-black text-white">{tier.price}</span>
                      <span className="text-gray-400">{tier.period}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-gray-400">Monthly calls</span>
                      <span className="font-semibold" style={{ color: GOLD }}>{tier.calls}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="text-gray-400">Rate limit</span>
                      <span className="font-semibold text-gray-300">{tier.rateLimit}</span>
                    </div>
                    <Separator style={{ backgroundColor: NAVY_BORDER }} />
                    <ul className="space-y-2.5">
                      {tier.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-green-500" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="flex-col gap-2">
                    <Link href="/admin/white-label" className="w-full">
                      <Button
                        className="w-full font-semibold"
                        style={
                          tier.popular
                            ? { backgroundColor: GOLD, color: NAVY }
                            : { backgroundColor: `${GOLD}20`, color: GOLD, border: `1px solid ${GOLD}40` }
                        }
                        data-testid={`button-pricing-${tier.tier}`}
                      >
                        Get Started
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                    {tier.tier === "enterprise" && (
                      <Link href="/consultation" className="w-full">
                        <Button
                          variant="outline"
                          className="w-full text-sm border-white/20 text-white/70"
                          data-testid="button-api-enterprise-demo"
                        >
                          Book a Demo
                        </Button>
                      </Link>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* --- API PRICING (added 2026-05 with API productization) --- */}
        <section id="api-pricing" className="py-20 px-6" style={{ backgroundColor: NAVY_LIGHT }}>
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-3" data-testid="text-pricing-title">Plans &amp; Credits</h2>
              <p className="text-gray-400 text-sm">Monthly subscriptions for predictable usage. Credit packs for one-off research.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-4 mb-10">
              {[
                { id: "basic", label: "API Basic", price: 99, calls: "1,000", blurb: "Prototypes &amp; small portfolio tools." },
                { id: "pro", label: "API Pro", price: 299, calls: "5,000", blurb: "Production tools &amp; broker dashboards.", featured: true },
                { id: "enterprise", label: "API Enterprise", price: 499, calls: "25,000", blurb: "White-label, SLA, priority support." },
              ].map((t) => (
                <div
                  key={t.id}
                  className={`rounded-lg p-6 border ${t.featured ? "border-[#C8A661]" : "border-white/10"} bg-black/30 flex flex-col`}
                  data-testid={`card-api-tier-${t.id}`}
                >
                  <div className="text-sm text-gray-400 mb-1">{t.label}</div>
                  <div className="text-3xl font-bold text-white mb-1">${t.price}<span className="text-sm text-gray-400 font-normal">/mo</span></div>
                  <div className="text-xs text-[#C8A661] mb-3">{t.calls} calls / month</div>
                  <p className="text-gray-300 text-sm mb-6 flex-1" dangerouslySetInnerHTML={{ __html: t.blurb }} />
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch("/api/cleanbi-api/checkout", {
                        method: "POST",
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ productType: "subscription", productId: t.id, billingCycle: "monthly" }),
                      });
                      const j = await r.json();
                      if (j.url) window.location.href = j.url;
                      else alert(j.detail || j.error || "Checkout unavailable");
                    }}
                    className="w-full rounded-md py-2 text-sm font-medium text-black"
                    style={{ backgroundColor: GOLD }}
                    data-testid={`button-buy-api-${t.id}`}
                  >
                    Subscribe
                  </button>
                </div>
              ))}
            </div>

            <div className="text-center text-xs text-gray-500 mb-4">— or pay as you go —</div>

            <div className="grid md:grid-cols-3 gap-4">
              {[
                { id: "starter", label: "100 Credits", price: 49 },
                { id: "growth", label: "500 Credits", price: 199 },
                { id: "bulk", label: "2,500 Credits", price: 799 },
              ].map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg p-5 border border-white/10 bg-black/20 flex items-center justify-between"
                  data-testid={`card-api-pack-${p.id}`}
                >
                  <div>
                    <div className="text-sm text-white font-medium">{p.label}</div>
                    <div className="text-xs text-gray-500">Never expires</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch("/api/cleanbi-api/checkout", {
                        method: "POST",
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ productType: "credit_pack", productId: p.id }),
                      });
                      const j = await r.json();
                      if (j.url) window.location.href = j.url;
                      else alert(j.detail || j.error || "Checkout unavailable");
                    }}
                    className="rounded-md px-4 py-2 text-sm font-medium text-white border border-[#C8A661]"
                    data-testid={`button-buy-pack-${p.id}`}
                  >
                    ${p.price}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6" style={{ backgroundColor: NAVY }}>
          <div className="max-w-4xl mx-auto space-y-16">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${GOLD}20` }}>
                  <Shield className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <h2 className="text-2xl font-bold text-white" data-testid="text-auth-title">Authentication</h2>
              </div>
              <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
                <p>
                  All authenticated endpoints require a Bearer token in the Authorization header.
                  API keys are generated from your White Label Admin dashboard.
                </p>
                <CodeBlock
                  code={`Authorization: Bearer wbh_live_abc123def456...`}
                  language="HTTP Header"
                />
                <p>
                  API keys follow the format <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-[#C8A661]">wbh_live_</code> for production
                  and <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-[#C8A661]">wbh_test_</code> for sandbox environments.
                  Keep your keys secure and never expose them in client-side code.
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${GOLD}20` }}>
                  <Clock className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <h2 className="text-2xl font-bold text-white" data-testid="text-ratelimit-title">Rate Limiting</h2>
              </div>
              <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
                <p>
                  Rate limits are applied per API key and vary by plan tier. When you exceed your rate limit,
                  the API returns a <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-red-400">429 Too Many Requests</code> response.
                </p>
                <div className="rounded-lg overflow-hidden border border-white/10">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/10">
                        <TableHead className="text-gray-400 text-xs">Header</TableHead>
                        <TableHead className="text-gray-400 text-xs">Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="border-white/10">
                        <TableCell className="font-mono text-xs text-[#C8A661]">X-RateLimit-Limit</TableCell>
                        <TableCell className="text-xs text-gray-300">Maximum requests per minute</TableCell>
                      </TableRow>
                      <TableRow className="border-white/10">
                        <TableCell className="font-mono text-xs text-[#C8A661]">X-RateLimit-Remaining</TableCell>
                        <TableCell className="text-xs text-gray-300">Requests remaining in current window</TableCell>
                      </TableRow>
                      <TableRow className="border-white/10">
                        <TableCell className="font-mono text-xs text-[#C8A661]">X-RateLimit-Reset</TableCell>
                        <TableCell className="text-xs text-gray-300">Unix timestamp when the rate limit resets</TableCell>
                      </TableRow>
                      <TableRow className="border-white/10">
                        <TableCell className="font-mono text-xs text-[#C8A661]">X-Credits-Remaining</TableCell>
                        <TableCell className="text-xs text-gray-300">API credits remaining on your account</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
                <p>
                  If you receive a 429 response, wait until the <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-[#C8A661]">X-RateLimit-Reset</code> timestamp
                  before retrying. Implement exponential backoff in your integration for best results.
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${GOLD}20` }}>
                  <AlertTriangle className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <h2 className="text-2xl font-bold text-white" data-testid="text-errors-title">Error Codes</h2>
              </div>
              <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
                <p>
                  The API uses standard HTTP status codes. All error responses include a JSON body with
                  an <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-[#C8A661]">error</code> field
                  and optional <code className="px-1.5 py-0.5 rounded text-xs bg-white/10 text-[#C8A661]">message</code> field.
                </p>
                <div className="rounded-lg overflow-hidden border border-white/10">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/10">
                        <TableHead className="text-gray-400 text-xs">Code</TableHead>
                        <TableHead className="text-gray-400 text-xs">Status</TableHead>
                        <TableHead className="text-gray-400 text-xs">Meaning</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {ERROR_CODES.map((err) => (
                        <TableRow key={err.code} className="border-white/10">
                          <TableCell className="font-mono text-xs font-bold" style={{ color: err.code.startsWith("2") ? "#22C55E" : err.code.startsWith("4") ? "#F59E0B" : "#EF4444" }}>
                            {err.code}
                          </TableCell>
                          <TableCell className="text-xs text-gray-300 font-medium">{err.description}</TableCell>
                          <TableCell className="text-xs text-gray-400">{err.meaning}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <CodeBlock
                  code={`{
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "You have exceeded your rate limit of 30 requests per minute. Please wait before retrying.",
  "retryAfter": 45
}`}
                  language="Error Response Example"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${GOLD}20` }}>
                  <Globe className="w-5 h-5" style={{ color: GOLD }} />
                </div>
                <h2 className="text-2xl font-bold text-white" data-testid="text-powered-by-title">Powered by CLEANBI</h2>
              </div>
              <div className="space-y-4 text-gray-300 text-sm leading-relaxed">
                <p>
                  If you're building a customer-facing application powered by our API, display the "Powered by CLEANBI" badge
                  to comply with our terms and build trust with your users.
                </p>
                <div className="flex items-center justify-center p-8 rounded-lg border border-white/10" style={{ backgroundColor: CODE_BG }}>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-white/10 bg-white/5">
                    <Activity className="w-4 h-4" style={{ color: GOLD }} />
                    <span className="text-xs font-semibold text-gray-300">
                      Powered by{" "}
                      <span className="font-bold" style={{ color: GOLD }}>CLEANBI</span>
                    </span>
                  </div>
                </div>
                <CodeBlock
                  code={`<!-- Embed this badge in your application -->
<div style="display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);">
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C8A661" stroke-width="2">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
  </svg>
  <span style="font-size:12px;color:#d1d5db;">
    Powered by <strong style="color:#C8A661;">CLEANBI</strong>
  </span>
</div>`}
                  language="HTML"
                />
              </div>
            </div>
          </div>
        </section>

        <footer className="py-12 px-6 border-t" style={{ backgroundColor: NAVY, borderColor: NAVY_BORDER }}>
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5" style={{ color: GOLD }} />
                <span className="font-bold text-white text-lg">CLEANBI API</span>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-sm text-gray-400">
                <Link href="/" className="hover:text-white transition-colors" data-testid="link-footer-home">
                  Home
                </Link>
                <Link href="/cleanbi" className="hover:text-white transition-colors" data-testid="link-footer-cleanbi">
                  CLEANBI Explorer
                </Link>
                <Link href="/admin/white-label" className="hover:text-white transition-colors" data-testid="link-footer-whitelabel">
                  White Label Admin
                </Link>
                <Link href="/contact" className="hover:text-white transition-colors" data-testid="link-footer-contact">
                  Contact
                </Link>
              </div>
            </div>
            <Separator className="my-6" style={{ backgroundColor: NAVY_BORDER }} />
            <p className="text-center text-sm text-gray-500" data-testid="text-footer-built-by">
              Built by WashBizHub. The laundromat industry's leading intelligence platform.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}

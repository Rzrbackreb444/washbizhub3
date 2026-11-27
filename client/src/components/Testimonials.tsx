import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, Quote, CheckCircle, Users, TrendingUp, Award } from "lucide-react";

interface Testimonial {
  id: string;
  name: string;
  role: string;
  company?: string;
  image?: string;
  quote: string;
  rating: number;
  metric?: string;
  metricLabel?: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: "1",
    name: "Mike Thompson",
    role: "Multi-location Owner",
    company: "Thompson Laundry Group",
    quote: "CLEANBI saved me from a bad investment. The location score showed red flags I would have missed - competition too close and declining demographics. Worth every penny.",
    rating: 5,
    metric: "$150K",
    metricLabel: "Saved on bad deal"
  },
  {
    id: "2",
    name: "Sarah Chen",
    role: "First-time Buyer",
    quote: "The funding tools helped me get SBA approval in 45 days instead of 90. The document checklist was exactly what my lender needed. Now I own a profitable laundromat!",
    rating: 5,
    metric: "45 days",
    metricLabel: "To SBA approval"
  },
  {
    id: "3",
    name: "Robert Williams",
    role: "Laundromat Broker",
    company: "Pacific Coast Brokers",
    quote: "I use WashBizHub for every listing. The CLEANBI reports add credibility and help justify pricing. My clients trust the data.",
    rating: 5,
    metric: "23",
    metricLabel: "Deals closed"
  },
  {
    id: "4",
    name: "Jennifer Martinez",
    role: "Owner/Operator",
    quote: "Service Guy AI diagnosed my dryer issue from a photo. Saved me a $400 service call. The parts recommendation was spot-on.",
    rating: 5,
    metric: "$400",
    metricLabel: "Saved on repair"
  },
  {
    id: "5",
    name: "David Park",
    role: "Real Estate Investor",
    quote: "The Calculator Suite is incredible. I can model any financing scenario and see exactly how it affects my returns. Makes due diligence so much faster.",
    rating: 5,
    metric: "10x",
    metricLabel: "Faster analysis"
  },
  {
    id: "6",
    name: "Lisa Anderson",
    role: "Equipment Distributor",
    company: "Midwest Laundry Supply",
    quote: "The Design Studio helps my customers visualize their layout before buying equipment. It's closed deals that would have stalled otherwise.",
    rating: 5,
    metric: "30%",
    metricLabel: "Higher close rate"
  }
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`}
        />
      ))}
    </div>
  );
}

export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const initials = testimonial.name.split(' ').map(n => n[0]).join('');
  
  return (
    <Card className="h-full" data-testid={`testimonial-${testimonial.id}`}>
      <CardContent className="p-6 flex flex-col h-full">
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="h-12 w-12 border-2 border-[#C8A661]/20">
            <AvatarFallback className="bg-[#C8A661]/10 text-[#C8A661] font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-semibold">{testimonial.name}</p>
            <p className="text-sm text-muted-foreground">{testimonial.role}</p>
            {testimonial.company && (
              <p className="text-xs text-muted-foreground">{testimonial.company}</p>
            )}
          </div>
          <StarRating rating={testimonial.rating} />
        </div>
        
        <div className="flex-1 relative">
          <Quote className="absolute -top-1 -left-1 w-6 h-6 text-[#C8A661]/20" />
          <p className="text-sm text-muted-foreground pl-5 italic">
            "{testimonial.quote}"
          </p>
        </div>
        
        {testimonial.metric && (
          <div className="mt-4 pt-4 border-t flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/10">
              <TrendingUp className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <p className="font-bold text-lg text-[#C8A661]">{testimonial.metric}</p>
              <p className="text-xs text-muted-foreground">{testimonial.metricLabel}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function TestimonialsSection() {
  return (
    <section className="py-20 bg-background" data-testid="section-testimonials">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-14">
          <Badge variant="outline" className="mb-4 border-[#C8A661]/40 text-[#C8A661] bg-[#C8A661]/10">
            <Users className="w-3 h-3 mr-1.5" />
            Real Results
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Trusted by Laundromat Professionals
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            See how WashBizHub is helping buyers, owners, and brokers make smarter decisions
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <TestimonialCard key={t.id} testimonial={t} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function TrustBadges() {
  const badges = [
    { icon: CheckCircle, label: "Data Verified", description: "Human-reviewed accuracy" },
    { icon: Users, label: "80,000+ Community", description: "Facebook group origin" },
    { icon: TrendingUp, label: "17 Scoring Factors", description: "Per CLEANBI analysis" },
    { icon: Award, label: "Industry Leader", description: "Since 2015" }
  ];

  return (
    <div className="py-6 bg-muted/30 border-y" data-testid="section-trust-badges">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-8">
          {badges.map((badge, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-[#C8A661]/10">
                <badge.icon className="w-5 h-5 text-[#C8A661]" />
              </div>
              <div>
                <p className="font-semibold text-sm">{badge.label}</p>
                <p className="text-xs text-muted-foreground">{badge.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SuccessMetrics() {
  const metrics = [
    { value: "50,000+", label: "Locations Analyzed", trend: "+127% this year" },
    { value: "$2.3B", label: "Deal Value Assessed", trend: "Across all states" },
    { value: "2,500+", label: "Active Members", trend: "Growing daily" },
    { value: "98%", label: "Accuracy Rate", trend: "Data verification" }
  ];

  return (
    <section className="py-16 bg-[#0A1628]" data-testid="section-success-metrics">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Platform Impact
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto">
            Real numbers from real professionals using WashBizHub
          </p>
        </div>
        
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {metrics.map((m, i) => (
            <div key={i} className="text-center p-6 rounded-xl bg-white/5 border border-white/10" data-testid={`metric-${i}`}>
              <p className="text-3xl md:text-4xl font-bold text-[#C8A661] mb-2">{m.value}</p>
              <p className="text-white font-medium mb-1">{m.label}</p>
              <p className="text-xs text-gray-500">{m.trend}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CompanyLogos() {
  return (
    <section className="py-12 bg-muted/30" data-testid="section-company-logos">
      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <p className="text-center text-sm text-muted-foreground mb-8">
          Trusted by professionals from leading organizations
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6 opacity-60">
          <div className="h-8 w-32 bg-muted rounded flex items-center justify-center text-xs font-semibold text-muted-foreground">Speed Queen</div>
          <div className="h-8 w-32 bg-muted rounded flex items-center justify-center text-xs font-semibold text-muted-foreground">Dexter</div>
          <div className="h-8 w-32 bg-muted rounded flex items-center justify-center text-xs font-semibold text-muted-foreground">Maytag</div>
          <div className="h-8 w-32 bg-muted rounded flex items-center justify-center text-xs font-semibold text-muted-foreground">Huebsch</div>
          <div className="h-8 w-32 bg-muted rounded flex items-center justify-center text-xs font-semibold text-muted-foreground">Continental</div>
        </div>
      </div>
    </section>
  );
}

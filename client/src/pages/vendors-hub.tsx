import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, ArrowRight, ArrowUpRight, Clock, PlusCircle, Users } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { Breadcrumb } from '@/components/Breadcrumb';
import { NextCTA } from '@/components/NextCTA';
import { trackPartnerClick } from '@/lib/track-click';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import type { ResourcePartner } from '@shared/schema';

const SECTION_ORDER = [
  'Equipment & Infrastructure',
  'Capital & Lending',
  'In-Store Revenue Hardware',
  'Risk & Strategy',
];

const RESOURCE_FAQS = [
  {
    question: "How does WashBizHub choose its preferred partners?",
    answer:
      "Every partner in the Master Resource Index is hand-vetted by our team — a 3rd-generation laundromat operator and the WashBizHub network. We only list companies we'd send a friend to: turnkey equipment distributors, working-capital and SBA lenders, in-store revenue hardware, and risk/strategy services. This is a curated index, not a pay-to-play listing.",
  },
  {
    question: "Are these affiliate links?",
    answer:
      "Some are. Where a link is marked 'Partner link,' WashBizHub may earn a commission if you do business with that company, at no extra cost to you. It never changes what we recommend — partners earn their spot by being genuinely useful to operators.",
  },
  {
    question: "What funding options do laundromat buyers have?",
    answer:
      "Two main paths: unsecured working capital ($50K–$500K) for equipment and expansion without real-estate collateral, and commercial real estate / SBA 7(a) loans ($1K–$5M) for property acquisition. Our Capital & Lending partners cover both. Pair them with a WashBizHub SBA Lender Pack to walk in bank-ready.",
  },
  {
    question: "Can my company become a WashBizHub partner?",
    answer:
      "Yes — we keep open slots for verified partners in categories like card & mobile payments, bulk water, and HVAC. Apply through our directory and our team will review your fit for the operator network.",
  },
  {
    question: "How do I pressure-test a laundromat location before I buy?",
    answer:
      "Use CLEANBI, WashBizHub's 17-factor location scoring engine — the same analysis brokers and consultants charge thousands for. Score any address in seconds, then layer in an Acquisition Memo and SBA Lender Pack to underwrite the deal.",
  },
];

function PartnerCard({ partner }: { partner: ResourcePartner }) {
  const isOpenSlot = partner.status === 'open_slot';
  const isComingSoon = partner.status === 'coming_soon';
  const hasCta = !!partner.ctaUrl && !!partner.ctaLabel;

  const handleClick = () => {
    trackPartnerClick(partner.trackingId || partner.name, 'resource-index');
  };

  const ctaInner = (
    <>
      {partner.ctaLabel}
      {partner.isExternal ? (
        <ArrowUpRight className="w-4 h-4 ml-1" />
      ) : (
        <ArrowRight className="w-4 h-4 ml-1" />
      )}
    </>
  );

  return (
    <Card
      className="flex flex-col h-full hover-elevate"
      data-testid={`card-partner-${partner.trackingId || partner.id}`}
    >
      <CardHeader className="flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <CardTitle className="text-lg">{partner.name}</CardTitle>
          {isOpenSlot ? (
            <Badge variant="secondary" className="flex-shrink-0">Open slot</Badge>
          ) : isComingSoon ? (
            <Badge variant="secondary" className="flex-shrink-0">
              <Clock className="w-3 h-3 mr-1" />
              Soon
            </Badge>
          ) : (
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" data-testid={`badge-verified-${partner.id}`} />
          )}
        </div>
        <CardDescription className="font-medium text-foreground/80">{partner.tagline}</CardDescription>
        {partner.detail && (
          <p className="text-sm text-muted-foreground mt-2">{partner.detail}</p>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {hasCta && !isComingSoon && (
          partner.isExternal ? (
            <Button
              asChild
              className="w-full"
              variant={isOpenSlot ? 'outline' : 'default'}
              data-testid={`button-cta-${partner.trackingId || partner.id}`}
            >
              <a
                href={partner.ctaUrl!}
                target="_blank"
                rel={partner.isAffiliate ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
                onClick={handleClick}
              >
                {ctaInner}
              </a>
            </Button>
          ) : (
            <Button
              asChild
              className="w-full"
              variant={isOpenSlot ? 'outline' : 'default'}
              data-testid={`button-cta-${partner.trackingId || partner.id}`}
            >
              <Link href={partner.ctaUrl!} onClick={handleClick}>
                {ctaInner}
              </Link>
            </Button>
          )
        )}
        {isComingSoon && (
          <Button className="w-full" variant="outline" disabled data-testid={`button-cta-${partner.trackingId || partner.id}`}>
            Launching soon
          </Button>
        )}
        {partner.isAffiliate && !isOpenSlot && (
          <p className="text-xs text-muted-foreground text-center">Partner link — we may earn a commission</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function VendorsHub() {
  const { data: partners = [], isLoading } = useQuery<ResourcePartner[]>({
    queryKey: ['/api/resource-partners'],
  });

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://washbizhub.com';

  const grouped = SECTION_ORDER
    .map((section) => ({
      section,
      items: partners
        .filter((p) => p.category === section)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }))
    .filter((g) => g.items.length > 0);

  // include any categories not in the canonical order, appended at the end
  const extraSections = Array.from(new Set(partners.map((p) => p.category)))
    .filter((c) => !SECTION_ORDER.includes(c))
    .map((section) => ({
      section,
      items: partners.filter((p) => p.category === section).sort((a, b) => a.sortOrder - b.sortOrder),
    }));
  const sections = [...grouped, ...extraSections];

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'WashBizHub Master Resource Index — Laundromat Solutions Directory',
    description:
      'Curated directory of vetted laundromat partners across equipment, capital & lending, in-store revenue hardware, and risk & strategy.',
    url: `${baseUrl}/vendors`,
    numberOfItems: partners.length,
    itemListElement: partners.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Organization',
        name: p.name,
        description: p.tagline,
        areaServed: { '@type': 'Country', name: 'United States' },
      },
    })),
  };

  const collectionPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'WashBizHub Master Resource Index — Laundromat Solutions Directory',
    description:
      'Vetted laundromat partners for builds, acquisitions, financing, in-store revenue, and risk — curated by a 3rd-generation operator.',
    url: `${baseUrl}/vendors`,
    mainEntity: { '@type': 'ItemList', numberOfItems: partners.length },
  };

  return (
    <>
      <SEO
        title="Master Resource Index — Laundromat Solutions Directory"
        description="Vetted laundromat partners for builds, acquisitions, financing, in-store revenue, and risk. Equipment, SBA & working-capital lenders, ATMs, and more — curated by a 3rd-gen operator."
        canonicalUrl="/vendors"
        ogType="website"
        keywords={[
          'laundromat solutions directory',
          'laundromat equipment partners',
          'laundromat financing',
          'laundromat SBA loans',
          'working capital laundromat',
          'laundromat ATM services',
          'commercial laundry distributor',
          'laundromat insurance',
          'laundromat build out',
          'preferred laundromat partners',
        ]}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Resource Index', url: '/vendors' },
        ]}
        faqs={RESOURCE_FAQS}
        structuredData={[itemListSchema, collectionPageSchema]}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-muted/30 border-b">
          <div className="mx-auto max-w-6xl px-6 py-3">
            <Breadcrumb items={[{ name: 'Resource Index', url: '/vendors' }]} />
          </div>
        </div>

        <section className="bg-gradient-to-br from-gray-900 via-gray-800 to-black py-20">
          <div className="mx-auto max-w-5xl px-6">
            <Badge className="mb-6 bg-primary/20 text-primary border-primary/30">
              <CheckCircle className="w-3 h-3 mr-1" />
              Verified Industry Partners
            </Badge>
            <h1 className="text-5xl sm:text-6xl font-bold text-white mb-6 uppercase tracking-tight">
              Master Resource Index
            </h1>
            <p className="text-xl text-white/70 max-w-3xl">
              The laundromat solutions directory — build, acquire, optimize. Hand-vetted partners for
              equipment, capital, in-store revenue, and risk. No pay-to-play. Just the companies we'd
              send a friend to.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6 py-12 space-y-14">
          {isLoading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Card key={i} className="h-48 animate-pulse" data-testid={`skeleton-partner-${i}`}>
                  <CardContent className="pt-6" />
                </Card>
              ))}
            </div>
          ) : (
            sections.map(({ section, items }) => (
              <section key={section} data-testid={`section-${section.toLowerCase().replace(/[^a-z]+/g, '-')}`}>
                <h2 className="text-2xl font-bold mb-1">{section}</h2>
                <div className="h-1 w-12 bg-primary rounded-full mb-6" />
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((partner) => (
                    <PartnerCard key={partner.id} partner={partner} />
                  ))}
                </div>
              </section>
            ))
          )}

          {/* Become a Partner */}
          <section className="bg-muted/30 rounded-xl p-8 text-center">
            <PlusCircle className="w-8 h-8 mx-auto mb-3 text-primary" />
            <h2 className="text-2xl font-bold mb-2">Become a Verified Partner</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
              We keep open slots for vetted partners in categories like card & mobile payments, bulk
              water, and HVAC. If you serve laundromat operators and want to reach our network, apply
              to join the directory.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild data-testid="button-join-directory">
                <Link href="/join-directory">
                  Apply to Join
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>
              <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                Join 80,000+ industry members
              </span>
            </div>
          </section>

          {/* One-ask funnel CTA */}
          <NextCTA variant="banner" />

          {/* FAQ */}
          <section className="bg-muted/30 rounded-xl p-8">
            <h2 className="text-2xl font-bold mb-6 text-center">
              Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="w-full max-w-3xl mx-auto">
              {RESOURCE_FAQS.map((faq, index) => (
                <AccordionItem key={index} value={`faq-${index}`}>
                  <AccordionTrigger className="text-left" data-testid={`accordion-resource-faq-${index}`}>
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        </div>
      </div>
    </>
  );
}

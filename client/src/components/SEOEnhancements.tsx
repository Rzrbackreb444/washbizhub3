import { Helmet } from "react-helmet-async";

interface StructuredDataProps {
  type: "Organization" | "Product" | "LocalBusiness" | "FAQPage" | "HowTo" | "WebSite";
  data: Record<string, any>;
}

export function StructuredData({ type, data }: StructuredDataProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": type,
    ...data
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(jsonLd)}
      </script>
    </Helmet>
  );
}

export function OrganizationSchema() {
  return (
    <StructuredData
      type="Organization"
      data={{
        name: "WashBizHub",
        url: "https://washbizhub.com",
        logo: "https://washbizhub.com/logo.png",
        description: "The dedicated platform for the laundry industry's WashBizHub Facebook community. Professional tools, market intelligence, and expert support for laundromat buyers, owners, and sellers.",
        sameAs: [
          "https://www.facebook.com/groups/thelaundromat",
          "https://www.linkedin.com/company/washbizhub"
        ],
        contactPoint: {
          "@type": "ContactPoint",
          email: "info@washbizhub.com",
          contactType: "customer service"
        },
        foundingDate: "2024",
        numberOfEmployees: {
          "@type": "QuantitativeValue",
          value: "10-50"
        }
      }}
    />
  );
}

export function ProductSchema({ 
  name, 
  description, 
  price, 
  currency = "USD",
  image,
  url
}: { 
  name: string;
  description: string;
  price: number;
  currency?: string;
  image?: string;
  url?: string;
}) {
  return (
    <StructuredData
      type="Product"
      data={{
        name,
        description,
        image,
        url,
        offers: {
          "@type": "Offer",
          price,
          priceCurrency: currency,
          availability: "https://schema.org/InStock"
        }
      }}
    />
  );
}

export function FAQSchema({ 
  faqs 
}: { 
  faqs: Array<{ question: string; answer: string }>;
}) {
  return (
    <StructuredData
      type="FAQPage"
      data={{
        mainEntity: faqs.map(faq => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer
          }
        }))
      }}
    />
  );
}

export function WebSiteSchema() {
  return (
    <StructuredData
      type="WebSite"
      data={{
        name: "WashBizHub",
        url: "https://washbizhub.com",
        description: "Professional tools and market intelligence for laundromat buyers, owners, and sellers.",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: "https://washbizhub.com/laundromat-listings?q={search_term_string}"
          },
          "query-input": "required name=search_term_string"
        }
      }}
    />
  );
}

interface MetaTagsProps {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: "website" | "article" | "product";
  author?: string;
  publishedTime?: string;
}

export function EnhancedMetaTags({
  title,
  description,
  keywords = [],
  image,
  url,
  type = "website",
  author,
  publishedTime
}: MetaTagsProps) {
  const fullTitle = title.includes("WashBizHub") ? title : `${title} — WashBizHub`;
  const defaultImage = "https://washbizhub.com/og-image.png";
  const defaultUrl = "https://washbizhub.com";

  const defaultKeywords = [
    "laundromat",
    "laundry business",
    "coin laundry",
    "laundromat for sale",
    "laundromat valuation",
    "laundromat analysis",
    "CLEANBI",
    "laundry industry"
  ];

  const allKeywords = Array.from(new Set([...keywords, ...defaultKeywords]));

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={allKeywords.join(", ")} />
      
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image || defaultImage} />
      <meta property="og:url" content={url || defaultUrl} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="WashBizHub" />
      
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image || defaultImage} />
      
      {author && <meta name="author" content={author} />}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      
      <link rel="canonical" href={url || defaultUrl} />
    </Helmet>
  );
}

export function LocalBusinessSchema({
  name,
  address,
  phone,
  priceRange,
  rating,
  reviewCount
}: {
  name: string;
  address: { street: string; city: string; state: string; zip: string };
  phone?: string;
  priceRange?: string;
  rating?: number;
  reviewCount?: number;
}) {
  return (
    <StructuredData
      type="LocalBusiness"
      data={{
        name,
        "@id": `https://washbizhub.com/listing/${encodeURIComponent(name.toLowerCase().replace(/\s+/g, '-'))}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: address.street,
          addressLocality: address.city,
          addressRegion: address.state,
          postalCode: address.zip,
          addressCountry: "US"
        },
        telephone: phone,
        priceRange,
        // AggregateRating only emitted when BOTH a real rating AND ≥1 real review exist.
        // Defaulting reviewCount to 1 when none is provided would fabricate a rich-result.
        aggregateRating: (rating && reviewCount && reviewCount > 0) ? {
          "@type": "AggregateRating",
          ratingValue: rating,
          reviewCount
        } : undefined
      }}
    />
  );
}

export function BreadcrumbSchema({ 
  items 
}: { 
  items: Array<{ name: string; url: string }>;
}) {
  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: item.url
          }))
        })}
      </script>
    </Helmet>
  );
}

export function HowToSchema({
  name,
  description,
  steps,
  totalTime
}: {
  name: string;
  description: string;
  steps: Array<{ name: string; text: string; image?: string }>;
  totalTime?: string;
}) {
  return (
    <StructuredData
      type="HowTo"
      data={{
        name,
        description,
        totalTime,
        step: steps.map((step, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: step.name,
          text: step.text,
          image: step.image
        }))
      }}
    />
  );
}

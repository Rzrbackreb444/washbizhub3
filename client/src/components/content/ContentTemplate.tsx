/**
 * ContentTemplate — Universal content page wrapper for WashBizHub.
 *
 * Automatically applies:
 *   ✓ MasterSEO (full meta + structured data)
 *   ✓ EEAT author attribution (Nick Kremers + credentials)
 *   ✓ AEO Answer Box (featured snippet / AI search optimization)
 *   ✓ Premium FAQ Section (FAQPage schema)
 *   ✓ Internal link cluster (topical authority)
 *   ✓ Breadcrumb navigation (BreadcrumbList schema)
 *   ✓ Article / WebPage microdata
 *   ✓ Conversion CTA
 *
 * Usage:
 *   <ContentTemplate
 *     title="How to Buy a Laundromat in 2026"
 *     description="..."
 *     keywords={["how to buy a laundromat", ...]}
 *     pageType="blog"
 *     primaryQuestion="How do I buy a laundromat?"
 *     directAnswer="To buy a laundromat..."
 *     faqs={[...]}
 *     relatedLinks={DEFAULT_LINK_CLUSTERS.acquisition}
 *     breadcrumbs={[{ name: "Blog", url: "/blog" }]}
 *     publishedAt="2026-01-01"
 *   >
 *     {children}
 *   </ContentTemplate>
 */

import { type ReactNode } from "react";
import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MasterSEO, DEFAULT_AUTHOR, type MasterSEOProps } from "@/lib/seo-template";
import { EEATAuthorBlock, type EEATAuthorData } from "./EEATAuthorBlock";
import { AEOAnswerBox } from "./AEOAnswerBox";
import { PremiumFAQSection, type FAQItem } from "./PremiumFAQSection";
import { InternalLinkCluster, type InternalLink, DEFAULT_LINK_CLUSTERS } from "./InternalLinkCluster";
import { Shield, Zap } from "lucide-react";

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface ContentTemplateProps {
  // Core SEO
  title: string;
  description: string;
  keywords: string[];
  canonicalUrl?: string;
  pageType: MasterSEOProps["pageType"];
  ogImage?: string;
  ogType?: "website" | "article" | "product";

  // AEO
  primaryQuestion?: string;
  directAnswer?: string;
  additionalContext?: string;

  // EEAT
  author?: EEATAuthorData;
  publishedAt?: string | Date | null;
  updatedAt?: string | Date | null;
  showAuthorBlock?: boolean;

  // Content
  children: ReactNode;

  // FAQ
  faqs?: FAQItem[];
  faqTitle?: string;

  // Internal Links
  relatedLinks?: InternalLink[];
  relatedLinksTitle?: string;
  relatedLinkCluster?: keyof typeof DEFAULT_LINK_CLUSTERS;

  // Navigation
  breadcrumbs?: BreadcrumbItem[];

  // Layout
  maxWidth?: "narrow" | "normal" | "wide";
  showConversionCTA?: boolean;
  conversionCTAText?: string;
  conversionCTAHref?: string;
  className?: string;

  // Extra schema
  extraSchema?: object[];
}

export function ContentTemplate({
  title,
  description,
  keywords,
  canonicalUrl,
  pageType,
  ogImage,
  ogType,
  primaryQuestion,
  directAnswer,
  additionalContext,
  author,
  publishedAt,
  updatedAt,
  showAuthorBlock = true,
  children,
  faqs,
  faqTitle,
  relatedLinks,
  relatedLinksTitle,
  relatedLinkCluster,
  breadcrumbs = [],
  maxWidth = "normal",
  showConversionCTA = true,
  conversionCTAText = "Get Your Free CLEANBI Score",
  conversionCTAHref = "/cleanbi-explorer",
  className = "",
  extraSchema,
}: ContentTemplateProps) {
  const allBreadcrumbs = [
    { name: "Home", url: "https://washbizhub.com" },
    ...breadcrumbs.map((b) => ({ name: b.name, url: b.url.startsWith("http") ? b.url : `https://washbizhub.com${b.url}` })),
    { name: title, url: canonicalUrl ? (canonicalUrl.startsWith("http") ? canonicalUrl : `https://washbizhub.com${canonicalUrl}`) : "https://washbizhub.com" },
  ];

  const maxWidthClass = {
    narrow: "max-w-3xl",
    normal: "max-w-4xl",
    wide: "max-w-6xl",
  }[maxWidth];

  const links = relatedLinks || (relatedLinkCluster ? DEFAULT_LINK_CLUSTERS[relatedLinkCluster] : DEFAULT_LINK_CLUSTERS.acquisition);

  const eeatData: EEATAuthorData = {
    ...author,
    publishedAt: publishedAt || author?.publishedAt,
    updatedAt: updatedAt || author?.updatedAt,
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": pageType === "blog" || pageType === "article" ? "Article" : "WebPage",
    headline: title,
    description,
    author: {
      "@type": "Person",
      name: "Nick Kremers",
      jobTitle: "Founder & Third-Generation Laundromat Professional",
      url: "https://washbizhub.com/about-us",
      sameAs: ["https://www.facebook.com/groups/thelaundromat"],
    },
    publisher: {
      "@type": "Organization",
      name: "WashBizHub",
      url: "https://washbizhub.com",
      logo: { "@type": "ImageObject", url: "https://washbizhub.com/washbizhub-logo.png" },
    },
    datePublished: publishedAt ? new Date(publishedAt).toISOString() : new Date().toISOString(),
    dateModified: updatedAt ? new Date(updatedAt).toISOString() : new Date().toISOString(),
    mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl ? `https://washbizhub.com${canonicalUrl}` : "https://washbizhub.com" },
    ...(ogImage ? { image: { "@type": "ImageObject", url: ogImage } } : {}),
    keywords: keywords.join(", "),
    inLanguage: "en-US",
    about: { "@type": "Thing", name: "Laundromat Industry" },
    isPartOf: { "@type": "WebSite", name: "WashBizHub", url: "https://washbizhub.com" },
  };

  const allSchema = [articleSchema, ...(extraSchema || [])];

  return (
    <>
      <MasterSEO
        title={title}
        description={description}
        keywords={keywords}
        canonicalUrl={canonicalUrl}
        pageType={pageType}
        author={DEFAULT_AUTHOR}
        datePublished={publishedAt ? new Date(publishedAt).toISOString() : undefined}
        dateModified={updatedAt ? new Date(updatedAt).toISOString() : undefined}
        ogImage={ogImage}
        ogType={ogType || (pageType === "blog" || pageType === "article" ? "article" : "website")}
        twitterCard="summary_large_image"
        breadcrumbs={allBreadcrumbs}
        faqs={faqs?.map((f) => ({ question: f.question, answer: f.answer }))}
        primaryQuestion={primaryQuestion}
        directAnswer={directAnswer}
      />

      <article
        className={`min-h-screen bg-[#09152B] ${className}`}
        itemScope
        itemType={
          pageType === "blog" || pageType === "article"
            ? "https://schema.org/Article"
            : pageType === "calculator" || pageType === "tool"
            ? "https://schema.org/WebApplication"
            : "https://schema.org/WebPage"
        }
        data-testid="content-template"
      >
        {/* Hidden microdata */}
        <meta itemProp="headline" content={title} />
        <meta itemProp="description" content={description} />
        <meta itemProp="keywords" content={keywords.join(", ")} />
        <meta itemProp="inLanguage" content="en-US" />
        {publishedAt && <meta itemProp="datePublished" content={new Date(publishedAt).toISOString()} />}
        {updatedAt && <meta itemProp="dateModified" content={new Date(updatedAt).toISOString()} />}

        <div className={`${maxWidthClass} mx-auto px-4 sm:px-6 py-8 sm:py-12`}>
          {/* Breadcrumbs */}
          {breadcrumbs.length > 0 && (
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-white/30 mb-6"
              data-testid="nav-breadcrumb"
            >
              <Link href="/">
                <span className="hover:text-white/60 transition-colors flex items-center gap-1">
                  <Home className="w-3 h-3" />
                  Home
                </span>
              </Link>
              {breadcrumbs.map((bc, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <ChevronRight className="w-3 h-3" />
                  {i === breadcrumbs.length - 1 ? (
                    <span className="text-white/50">{bc.name}</span>
                  ) : (
                    <Link href={bc.url}>
                      <span className="hover:text-white/60 transition-colors cursor-pointer">{bc.name}</span>
                    </Link>
                  )}
                </span>
              ))}
            </nav>
          )}

          {/* AEO Answer Box */}
          {primaryQuestion && directAnswer && (
            <AEOAnswerBox
              primaryQuestion={primaryQuestion}
              directAnswer={directAnswer}
              additionalContext={additionalContext}
              className="mb-8"
            />
          )}

          {/* Main content */}
          <div itemProp="articleBody">{children}</div>

          {/* FAQ Section */}
          {faqs && faqs.length > 0 && (
            <PremiumFAQSection
              faqs={faqs}
              title={faqTitle || "Frequently Asked Questions"}
              className="mt-12 border-t border-white/5 pt-10"
            />
          )}

          {/* EEAT Author Block */}
          {showAuthorBlock && (
            <EEATAuthorBlock
              author={eeatData}
              className="mt-10"
            />
          )}

          {/* Internal Link Cluster */}
          <InternalLinkCluster
            links={links}
            title={relatedLinksTitle || "Related Tools & Resources"}
            className="mt-10"
          />

          {/* Conversion CTA */}
          {showConversionCTA && (
            <div
              className="mt-10 bg-gradient-to-br from-[#C8A661]/10 to-transparent border border-[#C8A661]/20 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5"
              data-testid="section-conversion-cta"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#C8A661]/15 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-5 h-5 text-[#C8A661]" />
                </div>
                <div>
                  <h3 className="text-white font-black text-lg mb-1">Ready to take action?</h3>
                  <p className="text-white/50 text-sm">
                    Use our professional-grade tools to make data-driven decisions — 30-day money-back guarantee.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                <Link href={conversionCTAHref}>
                  <Button
                    className="bg-[#C8A661] text-[#09152B] font-black whitespace-nowrap"
                    data-testid="button-content-cta"
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    {conversionCTAText}
                  </Button>
                </Link>
                <Link href="/pricing">
                  <Button
                    variant="outline"
                    className="border-white/10 text-white/60 hover:text-white whitespace-nowrap"
                    data-testid="button-content-pricing"
                  >
                    View Pricing
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </article>
    </>
  );
}

export default ContentTemplate;

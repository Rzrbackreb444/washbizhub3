/**
 * WashBizHub Centralized SEO Configuration
 * 
 * Complete SEO settings, author info, organization data, and page-specific configs
 * for maximum E-E-A-T, AEO, and SERP optimization.
 */

// ===== BASE URLs =====
export const BASE_URL = 'https://washbizhub.com';
export const CURRENT_YEAR = new Date().getFullYear();

// ===== ORGANIZATION INFO =====
export const ORGANIZATION = {
  name: 'WashBizHub',
  legalName: 'WashBizHub LLC',
  url: BASE_URL,
  logo: `${BASE_URL}/washbizhub-logo.png`,
  logoWidth: 512,
  logoHeight: 512,
  description: 'The #1 laundromat resource and educational hub. CLEANBI location intelligence, valuation tools, marketplace, courses, and AI-powered business consulting for industry professionals.',
  foundingDate: '2024',
  slogan: 'Learn. Start. Operate. Expand.',
  email: 'info@washbizhub.com',
  consultEmail: 'consult@washbizhub.com',
  phone: '',
  socialProfiles: {
    facebook: 'https://www.facebook.com/groups/thelaundromat',
    twitter: 'https://twitter.com/washbizhub',
    linkedin: 'https://www.linkedin.com/company/washbizhub',
    youtube: 'https://www.youtube.com/@washbizhub'
  },
  areaServed: ['United States', 'Canada', 'United Kingdom', 'Australia'],
  knowsAbout: [
    'laundromat business',
    'laundromat for sale',
    'laundromat valuation',
    'laundromat investment',
    'CLEANBI location scoring',
    'commercial laundry equipment',
    'laundromat due diligence',
    'coin laundry operations'
  ]
};

// ===== PRIMARY AUTHOR - NICK KREMERS (E-E-A-T) =====
export const AUTHOR_NICK = {
  name: 'Nick Kremers',
  url: `${BASE_URL}/author-nick-kremers`,
  image: `${BASE_URL}/authors/nick-kremers.jpg`,
  jobTitle: 'Founder & Third-Generation Laundromat Professional',
  credentials: [
    'Third-generation laundromat professional',
    'CLEANBI™ methodology creator',
    'Hemorrhagic stroke survivor — rebuilt to 90%+ function',
    'Author: The Laundromat Doctrine & The Ultimate Stroke Recovery Revolution',
    'Laundromat Business & Marketplace | WashBizHub — group admin',
    'Founder: Stroke Recovery Academy',
  ],
  experience: 'Nick Kremers is a third-generation laundromat professional whose grandfather Jerry ran Speed Queen routes through Arkansas and whose father Guy built and repaired laundromats with Kremers Laundry Equipment Company. On December 3, 2018, a hemorrhagic stroke at age 36 left his left side at zero function. After craniotomy, 2.5 years in a wheelchair, and rebuilding to 90%+ recovery — with his biggest gains coming in years four through seven — Nick channeled the same discipline into founding WashBizHub. He created the CLEANBI™ scoring system and now leads the Facebook group Laundromat Business & Marketplace | WashBizHub (facebook.com/groups/thelaundromat).',
  socialProfiles: {
    linkedin: 'https://www.linkedin.com/in/nicholaskremers',
    twitter: 'https://twitter.com/washbizhub'
  },
  contactEmail: 'nick@washbizhub.com',
  contactPhone: ''
};

// ===== CONTRIBUTING AUTHORS =====
export const AUTHORS = {
  nick: AUTHOR_NICK,
  washbizhub: {
    name: 'WashBizHub Team',
    url: `${BASE_URL}/about`,
    jobTitle: 'Industry Experts',
    credentials: ['Laundromat operations specialists', 'Equipment technicians', 'Business analysts'],
    experience: 'The WashBizHub team combines decades of hands-on laundromat experience with data-driven analysis to help investors succeed.'
  }
};

// ===== TRUST SIGNALS =====
export const TRUST_SIGNALS = {
  userCount: '80,000+',
  statesCovered: 50,
  toolsCount: '50+',
  yearsExperience: 20,
  reviewRating: 4.9,
  reviewCount: 2847,
  certifications: [
    'Human-Verified Intelligence',
    'Data-Driven Analysis',
    'Industry Expert Support'
  ]
};

// ===== AGGREGATE RATINGS =====
export const RATINGS = {
  platform: { ratingValue: 4.9, reviewCount: 2847, bestRating: 5 },
  cleanbi: { ratingValue: 4.8, reviewCount: 1523, bestRating: 5 },
  calculators: { ratingValue: 4.9, reviewCount: 892, bestRating: 5 },
  courses: { ratingValue: 4.7, reviewCount: 324, bestRating: 5 }
};

// ===== PAGE SEO CONFIGURATIONS =====
export const PAGE_CONFIGS = {
  home: {
    title: 'WashBizHub - #1 Laundromat Resource & Educational Hub',
    description: 'The complete laundromat platform for investors, owners & operators. CLEANBI location scoring, valuation tools, marketplace, courses, and WashBizHub Pro Consulting. Built for laundromat professionals — owners, techs, investors, and brokers nationwide.',
    keywords: ['laundromat for sale', 'laundromat business', 'laundromat investment', 'CLEANBI', 'laundromat valuation', 'coin laundry', 'laundromat marketplace'],
    canonicalUrl: BASE_URL,
    pageType: 'landing' as const,
    primaryQuestion: 'What is the best platform for laundromat investors?',
    directAnswer: 'WashBizHub is the #1 laundromat resource hub, serving professionals nationwide with CLEANBI location scoring, valuation calculators, marketplace listings, expert courses, and AI-powered consulting tools.',
    breadcrumbs: []
  },
  cleanbiExplorer: {
    title: 'Laundromat Location Score — Analyze Any Address Before You Buy | WashBizHub',
    description: 'Score any laundromat location with CLEANBI — the 17-factor intelligence system built for laundromat buyers. Free grade instantly. Full demographics, competition, revenue projections, and A/B/C/Needs Work rating.',
    keywords: ['laundromat location score', 'laundromat location analysis', 'CLEANBI score', 'score a laundromat location', 'laundromat site selection tool', 'laundromat due diligence', 'laundromat market analysis', 'how to analyze a laundromat location', 'laundromat investment analysis'],
    canonicalUrl: `${BASE_URL}/cleanbi-explorer`,
    pageType: 'tool' as const,
    primaryQuestion: 'How do I score a laundromat location before buying?',
    directAnswer: 'Use CLEANBI to score any laundromat location before buying. Enter the address and instantly receive an A, B, C, or Needs Work grade based on 17 weighted factors including demographic density, renter population, competition saturation, income levels, foot traffic, and revenue potential. The free grade takes seconds. A full 17-factor report ($79 credit) adds competitor mapping, demographic deep-dives, AI recommendations, and PDF export.',
    breadcrumbs: [{ name: 'Buy', url: '/for-buyers' }, { name: 'CLEANBI Explorer', url: '/cleanbi-explorer' }]
  },
  pricing: {
    title: 'Pricing Plans - WashBizHub Subscriptions',
    description: 'WashBizHub plans built for serious operators. Pro at $149/mo or $1,490/yr. Broker / Elite at $399/mo or $3,990/yr. Full CLEANBI reports from $79 per address. Consultant-tier analysis at SaaS pricing.',
    keywords: ['WashBizHub pricing', 'CLEANBI pricing', 'laundromat tools pricing', 'laundromat subscription'],
    canonicalUrl: `${BASE_URL}/pricing`,
    pageType: 'product' as const,
    breadcrumbs: [{ name: 'Pricing', url: '/pricing' }]
  },
  courses: {
    title: 'Laundromat Business Courses - Learn from Industry Experts',
    description: 'Professional laundromat courses covering operations, marketing, equipment, financing, and growth strategies. Video lessons, practical guides, and expert insights.',
    keywords: ['laundromat courses', 'laundromat training', 'how to run a laundromat', 'laundromat business education'],
    canonicalUrl: `${BASE_URL}/courses`,
    pageType: 'directory' as const,
    breadcrumbs: [{ name: 'Courses', url: '/courses' }]
  },
  listings: {
    title: 'Laundromats For Sale - Browse Listings Nationwide',
    description: 'Find laundromats for sale across the United States. Browse verified listings, get CLEANBI scores, and connect with sellers. Updated daily with new opportunities.',
    keywords: ['laundromat for sale', 'buy a laundromat', 'laundromat listings', 'coin laundry for sale', 'laundromat marketplace'],
    canonicalUrl: `${BASE_URL}/laundromat-listings`,
    pageType: 'marketplace' as const,
    primaryQuestion: 'Where can I find laundromats for sale?',
    directAnswer: 'WashBizHub marketplace features laundromats for sale across all 50 states. Each listing includes asking price, gross revenue, CLEANBI location score, and seller contact info. Browse free, filter by price and location, and use our valuation tools for due diligence.',
    breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Listings', url: '/laundromat-listings' }]
  },
  calculators: {
    title: 'Laundromat Calculators - ROI, Valuation & Financial Tools',
    description: 'Free laundromat calculators for ROI, valuation, utility costs, labor optimization, and break-even analysis. Make data-driven investment decisions.',
    keywords: ['laundromat calculator', 'laundromat ROI calculator', 'laundromat valuation calculator', 'coin laundry profit calculator'],
    canonicalUrl: `${BASE_URL}/calculators`,
    pageType: 'calculator' as const,
    primaryQuestion: 'How do I calculate laundromat valuation?',
    directAnswer: 'Laundromat valuation is typically calculated using a multiple of Seller\'s Discretionary Earnings (SDE). The standard range is 2.5-4x annual SDE, depending on location quality, equipment condition, and lease terms. Use our free valuation calculator to get an instant estimate.',
    breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Calculators', url: '/calculators' }]
  },
  blog: {
    title: 'Laundromat Industry Blog - News, Guides & Insights',
    description: 'Expert laundromat industry insights, how-to guides, market trends, and success stories. Written by industry veterans with 20+ years experience.',
    keywords: ['laundromat blog', 'laundromat industry news', 'laundromat tips', 'coin laundry guides'],
    canonicalUrl: `${BASE_URL}/blog`,
    pageType: 'blog' as const,
    breadcrumbs: [{ name: 'Blog', url: '/blog' }]
  },
  aboutUs: {
    title: 'About WashBizHub - Our Mission & Team',
    description: 'Meet the team behind WashBizHub. Founded by laundromat industry veterans, we\'re on a mission to help investors make smarter decisions with data-driven tools.',
    keywords: ['about WashBizHub', 'laundromat experts', 'Nick Kremers'],
    canonicalUrl: `${BASE_URL}/about`,
    pageType: 'landing' as const,
    breadcrumbs: [{ name: 'About Us', url: '/about' }]
  },
  equipmentMarketplace: {
    title: 'Commercial Laundry Equipment Marketplace',
    description: 'Buy and sell commercial laundry equipment. Speed Queen, Dexter, Maytag washers and dryers. New and used equipment with verified sellers.',
    keywords: ['commercial laundry equipment', 'used laundromat equipment', 'Speed Queen for sale', 'commercial washer'],
    canonicalUrl: `${BASE_URL}/equipment-marketplace`,
    pageType: 'marketplace' as const,
    breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Equipment', url: '/equipment-marketplace' }]
  },
  directory: {
    title: 'Laundromat Vendor Directory - Verified Service Providers',
    description: 'Find verified laundromat vendors: equipment suppliers, repair technicians, distributors, and business services. All vetted for quality and reliability.',
    keywords: ['laundromat vendors', 'laundry equipment suppliers', 'laundromat service providers'],
    canonicalUrl: `${BASE_URL}/directory`,
    pageType: 'directory' as const,
    breadcrumbs: [{ name: 'Directory', url: '/directory' }]
  },
  analyzeListing: {
    title: 'Analyze Any Listing - AI-Powered Laundromat Deal Analyzer',
    description: 'Analyze any laundromat listing with AI. Enter details manually, upload a broker flyer, or paste a URL. Get instant CLEANBI scoring, financial metrics, and investment assessment.',
    keywords: ['analyze laundromat listing', 'laundromat deal analyzer', 'laundromat investment analysis', 'broker flyer analyzer', 'laundromat financial analysis', 'CLEANBI score', 'laundromat cap rate calculator', 'coin laundry ROI analysis', 'laundromat due diligence tool', 'laundromat valuation tool'],
    canonicalUrl: `${BASE_URL}/analyze-listing`,
    pageType: 'tool' as const,
    primaryQuestion: 'How do I analyze a laundromat listing?',
    directAnswer: 'WashBizHub\'s Analyze Any Listing tool lets you enter listing details manually, upload a broker flyer (PDF or image), or paste a listing URL. AI extracts the data and calculates financial metrics including cap rate, ROI, cash-on-cash return, payback period, and profit margin. You get an instant investment grade (A through Needs Work) with pros, cons, and recommendations. Every analysis is auto-saved for side-by-side comparison.',
    breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Tools', url: '/tools' }, { name: 'Analyze Any Listing', url: '/analyze-listing' }]
  },
  serviceGuy: {
    title: 'Service Guy AI — #1 Commercial Laundry Equipment Diagnostic Tool | 81 Models, 15 Brands',
    description: 'Diagnose commercial laundry equipment issues across 81 verified models from 15 brands. Step-by-step troubleshooting, parts lists, and cost estimates.',
    keywords: [
      'commercial laundry equipment diagnostics',
      'laundromat repair tool',
      'commercial washer error codes',
      'Speed Queen error codes',
      'Dexter dryer troubleshooting',
      'Maytag commercial washer repair',
      'Continental Girbau error codes',
      'Huebsch washer diagnostics',
      'laundromat equipment repair guide',
      'coin laundry machine troubleshooting',
      'commercial dryer error codes',
      'laundry equipment maintenance software',
      'washer repair diagnostic tool',
      'laundromat service technician tool',
      'AI equipment diagnostics'
    ],
    canonicalUrl: `${BASE_URL}/service-guy-ai`,
    pageType: 'tool' as const,
    primaryQuestion: 'How do I diagnose commercial laundry equipment errors?',
    directAnswer: 'Service Guy AI diagnoses commercial washer and dryer issues across 81 verified machine models from 15 brands. Enter your error code, snap a photo, or describe the symptom — get step-by-step repair guides, parts lists with pricing, cost estimates, safety protocols, and predictive maintenance recommendations. Covers Speed Queen, Dexter, Maytag, Continental Girbau, Huebsch, IPSO, ADC, UniMac, Electrolux Professional, and more. Basic access includes 2 lookups per month.',
    breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Service Guy AI', url: '/service-guy-ai' }]
  }
};

// ===== COMMON FAQ DATA =====
export const COMMON_FAQS = {
  general: [
    {
      question: 'What is WashBizHub?',
      answer: 'WashBizHub is the #1 laundromat resource and educational hub, serving laundromat professionals nationwide. We provide CLEANBI location scoring, valuation calculators, marketplace listings, professional courses, and AI-powered business tools for laundromat investors, owners, operators, and vendors.'
    },
    {
      question: 'Is WashBizHub free to use?',
      answer: 'Free to use: marketplace browsing, blog content, locator map, and 80+ calculators. Visitors also get one free CLEANBI grade preview per day per IP — the A/B/C/Needs Work letter. Paid: full CLEANBI reports ($79 per address), Acquisition Memo ($129), SBA Lender Pack ($179), Buyer Bundle ($249 — memo + SBA, save $59), and WashBizHub Pro ($149/mo or $1,490/yr) for unlimited everything. Broker / Elite ($399/mo or $3,990/yr) adds white-label, multi-location, and unlimited API.'
    },
    {
      question: 'Who created WashBizHub?',
      answer: 'WashBizHub was founded by Nick Kremers, a laundromat industry veteran with 20+ years of experience as a multi-location owner and operator. Nick created the CLEANBI scoring methodology and assembled a team of industry experts to build the most comprehensive laundromat platform.'
    }
  ],
  cleanbi: [
    {
      question: 'Should I score a laundromat location before buying?',
      answer: 'Absolutely — scoring the location before buying a laundromat is one of the most important steps in due diligence. Location drives 40-60% of a laundromat\'s long-term revenue potential. CLEANBI lets you score any address in seconds: enter the address, get a free A/B/C/Needs Work grade, and see instant red flags like over-saturation, low renter density, or weak demographics. A full $79 report gives you all 17 factors, competitor mapping, and AI-generated acquisition recommendations before you make any offer.'
    },
    {
      question: 'How do I analyze a laundromat location?',
      answer: 'To analyze a laundromat location, evaluate 5 core factors: (1) Renter population — ideally 60%+ renters within 1 mile who can\'t do laundry at home; (2) Competition density — how many competing laundromats are within 0.5-1 mile; (3) Median income — $30,000-$65,000 is the sweet spot, higher incomes often skip laundromats; (4) Foot traffic and visibility — corner lots, near grocery anchors, and high walk scores outperform; (5) Population density — minimum 10,000 people within 1 mile for a viable standalone store. CLEANBI automates all 17 of these checks in seconds for any US address.'
    },
    {
      question: 'What is a CLEANBI score?',
      answer: 'A CLEANBI score is a 0-100 rating built on 17 weighted factors that evaluates how suitable any location is for a laundromat — whether you\'re buying an existing business or scouting a new site. The 17 factors span demographics, competition saturation, income levels, renter density, foot traffic, visibility, equipment efficiency, and revenue benchmarks. Scores of 85+ earn an A grade (Gold Mine Zone), 70-84 earn a B (High Opportunity), 55-69 a C (Good Potential), and below 55 is Needs Work. Free grades are available for any US address with no account required.'
    },
    {
      question: 'How accurate is the CLEANBI score?',
      answer: 'CLEANBI uses real-time data from Google Places API, US Census Bureau ACS data, and proprietary laundromat industry benchmarks. Each score includes a confidence rating based on available data density for that address. Urban and suburban locations typically have excellent coverage. The algorithm is calibrated against thousands of actual laundromat performance metrics and is built by a 3rd-generation laundromat owner with 20+ years of experience.'
    },
    {
      question: 'Is CLEANBI free?',
      answer: 'Visitors get one free CLEANBI grade preview per day per IP — the A/B/C/Needs Work letter only, so you can see what the product feels like. The full 17-factor report (competitor map, 1/3/5 mile demographics, revenue projection, lender PDF) is $79 per address. Re-analyzing the same address counts as a new report. Credit packs: 3 reports for $99 ($33 each), 10 reports for $199 ($19.90 each). Pro subscribers ($149/mo or $1,490/yr) get unlimited reports.'
    },
    {
      question: 'What makes a good laundromat location?',
      answer: 'A strong laundromat location scores high on renter density (60%+ renters nearby), has limited direct competition (ideally 1 or fewer within 0.5 miles), sits in a median income band of $30K-$65K, has high foot traffic from nearby anchors like grocery stores, and serves a dense population (10,000+ within 1 mile). CLEANBI grades these and 12 more factors into a single A-F score so you can compare locations objectively before investing.'
    }
  ],
  buying: [
    {
      question: 'How much does it cost to buy a laundromat?',
      answer: 'Laundromat prices typically range from $100,000 to $1,000,000+, depending on location, size, equipment condition, and revenue. The average laundromat sells for 2.5-4x annual Seller\'s Discretionary Earnings (SDE). Use our valuation calculator to get an instant estimate for any laundromat.'
    },
    {
      question: 'How to buy a laundromat with no money down?',
      answer: 'While rare, options include: SBA loans (10-25% down), seller financing (negotiate terms directly), equipment financing (separate from business purchase), partner investors, or ROBS (Rollover for Business Startups using retirement funds). Most successful acquisitions require 10-30% down payment.'
    },
    {
      question: 'What is a good ROI for a laundromat?',
      answer: 'A well-run laundromat typically generates 15-35% cash-on-cash return. Factors affecting ROI include location quality, equipment efficiency, operating costs, and management style. Use our ROI calculator to project returns based on your specific deal parameters.'
    }
  ],
  operations: [
    {
      question: 'How much profit does a laundromat make?',
      answer: 'Average laundromats generate $15,000-$100,000+ annual net income depending on size and location. Profit margins typically range from 20-35% of gross revenue. Key factors include rent (should be under 25% of revenue), utilities, and staffing efficiency.'
    },
    {
      question: 'Is owning a laundromat passive income?',
      answer: 'Laundromats can be relatively passive compared to other businesses, but they\'re not completely hands-off. Expect 5-15 hours per week for maintenance, coin collection, cleaning oversight, and customer issues. Hiring attendants increases passivity but reduces margins.'
    }
  ]
};

// ===== PAGE SEO HELPER =====
export function getPageSEO(path: string): {
  title: string;
  description: string;
  keywords: string[];
  canonicalUrl: string;
  breadcrumbs: { name: string; url: string }[];
  author: { name: string; expertise: string; credentials: string };
  faqs?: { question: string; answer: string }[];
} {
  const authorDefault = {
    name: AUTHOR_NICK.name,
    expertise: AUTHOR_NICK.jobTitle,
    credentials: AUTHOR_NICK.credentials.join(', '),
  };

  const normalizedPath = path.replace(/\/$/, '') || '/';
  
  const pageMap: Record<string, any> = {
    '/': { ...PAGE_CONFIGS.home, faqs: [...COMMON_FAQS.general, ...COMMON_FAQS.cleanbi, ...COMMON_FAQS.buying].slice(0, 10) },
    '/pricing': { ...PAGE_CONFIGS.pricing, faqs: [
      { question: 'How much does WashBizHub cost?', answer: 'WashBizHub Pro is $149/mo ($1,490/yr — works out to $124/mo). Broker / Elite is $399/mo ($3,990/yr — works out to $332/mo). Both include a 30-day money-back guarantee. One-time options: Acquisition Memo $129, SBA Lender Pack $179, Buyer Bundle $249 (memo + SBA, save $59), single CLEANBI report $79 per address.' },
      { question: 'Can I cancel anytime?', answer: 'Yes, all WashBizHub subscriptions can be cancelled at any time with no cancellation fees or long-term contracts.' },
    ]},
    '/laundromat-listings': PAGE_CONFIGS.listings,
    '/calculators': { ...PAGE_CONFIGS.calculators, faqs: COMMON_FAQS.buying },
    '/blog': PAGE_CONFIGS.blog,
    '/vendors': PAGE_CONFIGS.directory,
    '/service-guy': PAGE_CONFIGS.serviceGuy,
    '/doctrine': { ...PAGE_CONFIGS.courses, title: 'The Laundromat Doctrine — 12-Chapter Business Course — WashBizHub', description: 'Master the laundromat business with a three-generation playbook. 12 chapters, interactive tools, templates, and certification.', breadcrumbs: [{ name: 'Academy', url: '/doctrine' }] },
    '/community': { title: 'WashBizHub Community — Laundromat Professionals', description: 'Join the largest laundromat professional community. Job board, store showcases, and peer connections for owners, techs, and investors.', keywords: ['laundromat community', 'laundromat forum', 'laundromat networking'], canonicalUrl: `${BASE_URL}/community`, breadcrumbs: [{ name: 'Community', url: '/community' }] },
    '/jobs': { title: 'Laundromat Industry Jobs — Technicians, Managers & More', description: 'Find laundromat industry jobs. Service technicians, store managers, route drivers, and more. Post your job listing for free.', keywords: ['laundromat jobs', 'laundry technician jobs', 'laundromat careers'], canonicalUrl: `${BASE_URL}/jobs`, breadcrumbs: [{ name: 'Community', url: '/community' }, { name: 'Jobs Board', url: '/jobs' }] },
    '/brokers': { title: 'Laundromat Brokers — Find Trusted Business Brokers', description: 'Connect with vetted laundromat business brokers across the United States. Verified professionals who specialize in laundromat transactions.', keywords: ['laundromat broker', 'business broker laundromat', 'sell a laundromat'], canonicalUrl: `${BASE_URL}/brokers`, breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Brokers', url: '/brokers' }] },
    '/contact': { title: 'Contact WashBizHub — Get Support & Consulting', description: 'Reach the WashBizHub team for support, consulting inquiries, partnership opportunities, or general questions about the platform.', keywords: ['contact WashBizHub', 'laundromat consulting'], canonicalUrl: `${BASE_URL}/contact`, breadcrumbs: [{ name: 'Contact', url: '/contact' }] },
    '/help-center': { title: 'Help Center — WashBizHub Support & Guides', description: 'Find answers to common questions about WashBizHub features, billing, CLEANBI scores, calculators, and more.', keywords: ['WashBizHub help', 'WashBizHub support', 'CLEANBI help'], canonicalUrl: `${BASE_URL}/help-center`, breadcrumbs: [{ name: 'Help Center', url: '/help-center' }] },
    '/marketplace': { title: 'WashBizHub Marketplace — Equipment, Listings & Services', description: 'Your one-stop marketplace for laundromats for sale, commercial laundry equipment, parts, and industry services.', keywords: ['laundromat marketplace', 'laundry equipment for sale'], canonicalUrl: `${BASE_URL}/marketplace`, breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }] },
    '/saved-listings': { title: 'Saved Listings — Your Laundromat Watchlist', description: 'View and compare your saved laundromat listings side by side. Pin notes, compare financials, and track your top investment opportunities.', keywords: ['saved laundromat listings', 'laundromat comparison'], canonicalUrl: `${BASE_URL}/saved-listings`, breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Saved Listings', url: '/saved-listings' }] },
    '/compare-listings': { title: 'Compare Laundromat Listings Side by Side', description: 'Compare 2-3 laundromat listings with CLEANBI scores, financials, equipment counts, and auto-generated pros and cons. Make smarter investment decisions.', keywords: ['compare laundromats', 'laundromat comparison tool'], canonicalUrl: `${BASE_URL}/compare-listings`, breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Compare', url: '/compare-listings' }] },
    '/sba-readiness': { title: 'SBA Loan Readiness — Laundromat Financing Assessment', description: 'Check if your laundromat deal qualifies for SBA financing. Free readiness assessment with actionable recommendations for loan approval.', keywords: ['laundromat SBA loan', 'laundromat financing', 'SBA loan requirements'], canonicalUrl: `${BASE_URL}/sba-readiness`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'SBA Readiness', url: '/sba-readiness' }] },
    '/cleanbi-map': { title: 'Laundromat Locator Map — 35,000+ US Laundromats with CLEANBI Scores', description: 'Interactive map showing 35,000+ laundromats across the US with CLEANBI scores, revenue estimates, and competition analysis. Find opportunities in any market.', keywords: ['laundromat locator', 'laundromat map', 'find laundromats near me'], canonicalUrl: `${BASE_URL}/cleanbi-map`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Laundromat Locator', url: '/cleanbi-map' }] },
    '/funding': { title: 'Laundromat Funding Options — Equipment, SBA & Startup Financing', description: 'Explore all laundromat funding options including SBA loans, equipment financing, startup capital, and working capital. Find the right financing for your laundromat.', keywords: ['laundromat funding', 'laundromat financing', 'laundromat loan'], canonicalUrl: `${BASE_URL}/funding`, breadcrumbs: [{ name: 'Funding', url: '/funding' }] },
    '/funding-hub': { title: 'Funding Hub — Laundromat Financing Resources', description: 'Your complete laundromat financing resource center. Compare loan options, check SBA readiness, and connect with funding partners.', keywords: ['laundromat funding hub', 'laundromat financing'], canonicalUrl: `${BASE_URL}/funding-hub`, breadcrumbs: [{ name: 'Funding', url: '/funding-hub' }] },
    '/equipment-hub': { title: 'Commercial Laundry Equipment Hub — Compare & Source', description: 'Browse commercial laundry equipment from 15+ brands. Compare washers, dryers, and accessories with real pricing and dealer connections.', keywords: ['commercial laundry equipment', 'laundromat equipment', 'washer dryer commercial'], canonicalUrl: `${BASE_URL}/equipment-hub`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }] },
    '/equipment-marketplace': { title: 'Used Laundry Equipment Marketplace — Buy & Sell', description: 'Buy and sell used commercial laundry equipment. Washers, dryers, and accessories from verified sellers with Equipment Vault appraisals.', keywords: ['used laundry equipment', 'used commercial washer', 'laundromat equipment for sale'], canonicalUrl: `${BASE_URL}/equipment-marketplace`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Marketplace', url: '/equipment-marketplace' }] },
    '/machine-scanner': { title: 'Equipment Vault — Commercial Laundry Equipment Appraisal', description: 'Get instant equipment valuations with our multi-factor appraisal engine. OCR serial lookup, depreciation curves, and verified dealer pricing for 81 machine models.', keywords: ['laundry equipment appraisal', 'commercial washer value', 'equipment valuation'], canonicalUrl: `${BASE_URL}/machine-scanner`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Equipment Vault', url: '/machine-scanner' }] },
    '/retool-roi': { title: 'Retool ROI Calculator — Equipment Upgrade Analysis', description: 'Calculate ROI on laundromat equipment upgrades. Compare old vs new equipment with financing scenarios and payback projections.', keywords: ['laundromat equipment ROI', 'equipment upgrade calculator'], canonicalUrl: `${BASE_URL}/retool-roi`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Retool ROI', url: '/retool-roi' }] },
    '/size-wizard': { title: 'Size Wizard — Laundromat Equipment Sizing Tool', description: 'Determine the right equipment mix for your laundromat. Calculate optimal washer and dryer counts based on square footage and market demand.', keywords: ['laundromat equipment sizing', 'how many washers', 'laundromat layout'], canonicalUrl: `${BASE_URL}/size-wizard`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Size Wizard', url: '/size-wizard' }] },
    '/my-laundromat': { title: 'My Laundromat Dashboard — Owner Management Portal', description: 'Your laundromat command center. Track financials, equipment health, business valuation, and AI diagnostics in one dashboard.', keywords: ['laundromat dashboard', 'laundromat management', 'laundromat owner portal'], canonicalUrl: `${BASE_URL}/my-laundromat`, breadcrumbs: [{ name: 'Operate', url: '/my-laundromat' }] },
    '/service-guy-ai': { title: 'Service Guy AI — Laundromat Equipment Diagnostics', description: 'AI-powered equipment diagnostics for laundromats. Guided troubleshooting, error code analysis, and predictive maintenance across 15 brands.', keywords: ['laundromat repair', 'washer troubleshooting', 'dryer error codes'], canonicalUrl: `${BASE_URL}/service-guy-ai`, breadcrumbs: [{ name: 'Operate', url: '/my-laundromat' }, { name: 'Service Guy AI', url: '/service-guy-ai' }] },
    '/wdf-pricing-optimizer': { title: 'Wash-Dry-Fold Pricing Optimizer', description: 'Optimize your wash-dry-fold pricing with market data, cost analysis, and competitor benchmarking. Maximize per-pound revenue.', keywords: ['wash dry fold pricing', 'laundromat pricing', 'WDF pricing'], canonicalUrl: `${BASE_URL}/wdf-pricing-optimizer`, breadcrumbs: [{ name: 'Operate', url: '/my-laundromat' }, { name: 'WDF Pricing', url: '/wdf-pricing-optimizer' }] },
    '/courses-hub': { title: 'Laundromat Training Courses — Learn the Business', description: 'Professional laundromat training courses. From startup basics to advanced operations, learn from industry veterans.', keywords: ['laundromat course', 'laundromat training', 'laundry business course'], canonicalUrl: `${BASE_URL}/courses-hub`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }] },
    '/templates': { title: 'Laundromat Business Templates — Free Downloads', description: 'Download free laundromat business templates. Business plans, checklists, financial projections, and operational documents.', keywords: ['laundromat templates', 'laundromat business plan template', 'laundromat checklist'], canonicalUrl: `${BASE_URL}/templates`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Templates', url: '/templates' }] },
    '/template-vault': { title: 'Template Vault — Premium Laundromat Documents', description: 'Premium laundromat business templates including LOIs, due diligence checklists, financial models, and operational playbooks.', keywords: ['laundromat templates premium', 'laundromat LOI template'], canonicalUrl: `${BASE_URL}/template-vault`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Template Vault', url: '/template-vault' }] },
    '/showcase': { title: 'Store Showcase — Featured Laundromats', description: 'Explore featured laundromats from across the country. Photos, details, and owner stories from the WashBizHub community.', keywords: ['laundromat showcase', 'featured laundromats', 'laundromat photos'], canonicalUrl: `${BASE_URL}/showcase`, breadcrumbs: [{ name: 'Community', url: '/community' }, { name: 'Showcase', url: '/showcase' }] },
    '/success-stories': { title: 'Laundromat Success Stories — Owner Testimonials', description: 'Read real success stories from laundromat owners. Learn how they found, financed, and grew profitable laundromat businesses.', keywords: ['laundromat success stories', 'laundromat owner testimonials'], canonicalUrl: `${BASE_URL}/success-stories`, breadcrumbs: [{ name: 'Community', url: '/community' }, { name: 'Success Stories', url: '/success-stories' }] },
    '/classifieds': { title: 'Laundromat Classifieds — Buy, Sell & Trade', description: 'Laundromat industry classifieds. Post and browse equipment, services, and business opportunities.', keywords: ['laundromat classifieds', 'laundry equipment classifieds'], canonicalUrl: `${BASE_URL}/classifieds`, breadcrumbs: [{ name: 'Community', url: '/community' }, { name: 'Classifieds', url: '/classifieds' }] },
    '/consult': { title: 'Book a Laundromat Consultation — Expert Advice from Larry Larsen', description: 'Book a one-on-one consultation with Larry Larsen — 50+ years of laundromat experience. Quick calls, strategy sessions, and VIP retainers available.', keywords: ['laundromat consulting', 'laundromat expert call', 'larry larsen'], canonicalUrl: `${BASE_URL}/consult`, breadcrumbs: [{ name: 'Consult', url: '/consult' }] },
    '/consultation': { title: 'Laundromat Consulting — Expert Business Advice', description: 'Book a consultation with laundromat industry experts. Get personalized guidance on acquisitions, operations, equipment, and growth strategies.', keywords: ['laundromat consulting', 'laundromat advisor', 'laundromat expert'], canonicalUrl: `${BASE_URL}/consultation`, breadcrumbs: [{ name: 'Consulting', url: '/consultation' }] },
    '/for-buyers': { title: 'Buying a Laundromat — Complete Buyer Guide', description: 'Everything you need to buy a laundromat. Market analysis, due diligence, financing options, and CLEANBI location scoring.', keywords: ['buying a laundromat', 'laundromat for sale', 'buy a laundromat'], canonicalUrl: `${BASE_URL}/for-buyers`, breadcrumbs: [{ name: 'For Buyers', url: '/for-buyers' }] },
    '/for-owners': { title: 'Laundromat Owner Tools — Manage & Grow Your Business', description: 'Tools and resources for laundromat owners. Financial tracking, equipment management, pricing optimization, and business valuation.', keywords: ['laundromat owner tools', 'laundromat management'], canonicalUrl: `${BASE_URL}/for-owners`, breadcrumbs: [{ name: 'For Owners', url: '/for-owners' }] },
    '/for-sellers': { title: 'Sell Your Laundromat — Get Maximum Value', description: 'Sell your laundromat for top dollar. Free valuation, listing optimization, and connection to qualified buyers nationwide.', keywords: ['sell laundromat', 'laundromat valuation', 'sell my laundromat'], canonicalUrl: `${BASE_URL}/for-sellers`, breadcrumbs: [{ name: 'For Sellers', url: '/for-sellers' }] },
    '/why': { title: 'Why WashBizHub — The #1 Laundromat Platform', description: 'Discover why thousands of laundromat professionals trust WashBizHub for location intelligence, equipment sourcing, and business growth.', keywords: ['why WashBizHub', 'laundromat platform', 'CLEANBI'], canonicalUrl: `${BASE_URL}/why`, breadcrumbs: [{ name: 'Why WashBizHub', url: '/why' }] },
    '/about': { title: 'About WashBizHub — Our Mission & Team', description: 'Learn about WashBizHub, the team behind the #1 laundromat business intelligence platform, and our mission to modernize the laundromat industry.', keywords: ['about WashBizHub', 'WashBizHub team', 'laundromat platform'], canonicalUrl: `${BASE_URL}/about`, breadcrumbs: [{ name: 'About', url: '/about' }] },
    '/terms': { title: 'Terms of Service — WashBizHub', description: 'WashBizHub terms of service, usage policies, and legal agreements for platform users.', keywords: ['WashBizHub terms', 'terms of service'], canonicalUrl: `${BASE_URL}/terms`, breadcrumbs: [{ name: 'Terms', url: '/terms' }] },
    '/privacy': { title: 'Privacy Policy — WashBizHub', description: 'WashBizHub privacy policy. How we collect, use, and protect your personal information.', keywords: ['WashBizHub privacy', 'privacy policy'], canonicalUrl: `${BASE_URL}/privacy`, breadcrumbs: [{ name: 'Privacy', url: '/privacy' }] },
    '/transparency': { title: 'Transparency — WashBizHub Platform Metrics', description: 'WashBizHub transparency page. Platform statistics, data sources, methodology, and business metrics.', keywords: ['WashBizHub transparency', 'platform metrics'], canonicalUrl: `${BASE_URL}/transparency`, breadcrumbs: [{ name: 'Transparency', url: '/transparency' }] },
    '/feedback': { title: 'Send Feedback — Help Improve WashBizHub', description: 'Share your feedback to help improve WashBizHub. Feature requests, bug reports, and suggestions are welcome.', keywords: ['WashBizHub feedback', 'feature request'], canonicalUrl: `${BASE_URL}/feedback`, breadcrumbs: [{ name: 'Feedback', url: '/feedback' }] },
    '/error-codes': { title: 'Laundromat Error Code Database — All Brands', description: 'Complete database of commercial laundry equipment error codes. Covering Dexter, Speed Queen, Continental, Huebsch, and more.', keywords: ['laundromat error codes', 'washer error code', 'dryer error code'], canonicalUrl: `${BASE_URL}/error-codes`, breadcrumbs: [{ name: 'Tools', url: '/service-guy-ai' }, { name: 'Error Codes', url: '/error-codes' }] },
    '/analyze-listing': { title: 'Analyze Any Laundromat Listing — AI-Powered Due Diligence', description: 'Paste any laundromat listing URL and get instant AI analysis with financial metrics, CLEANBI scoring, and investment recommendations.', keywords: ['analyze laundromat listing', 'laundromat due diligence tool'], canonicalUrl: `${BASE_URL}/analyze-listing`, breadcrumbs: [{ name: 'Buy', url: '/for-buyers' }, { name: 'Analyze Listing', url: '/analyze-listing' }] },
    '/cleanbi-explorer': { title: 'Laundromat Location Score — Analyze Any Address Before You Buy | WashBizHub', description: 'Score any laundromat location with CLEANBI — the 17-factor intelligence system built for laundromat buyers. Free grade instantly. Full demographics, competition, revenue projections, and A/B/C/Needs Work rating.', keywords: ['laundromat location score', 'laundromat location analysis', 'CLEANBI score', 'score a laundromat location', 'laundromat site selection tool', 'laundromat due diligence'], canonicalUrl: `${BASE_URL}/cleanbi-explorer`, breadcrumbs: [{ name: 'Buy', url: '/for-buyers' }, { name: 'CLEANBI Explorer', url: '/cleanbi-explorer' }] },
    '/cleanbi-methodology': { title: 'How the CLEANBI 17-Factor Laundromat Scoring System Works', description: 'The complete breakdown of how CLEANBI scores laundromat locations — 17 weighted factors, data sources, and grading thresholds. Built by a 3rd-generation laundromat owner.', keywords: ['CLEANBI methodology', 'laundromat location scoring system', 'how to score a laundromat location', 'laundromat analysis criteria'], canonicalUrl: `${BASE_URL}/cleanbi-methodology`, breadcrumbs: [{ name: 'CLEANBI', url: '/cleanbi-explorer' }, { name: 'Methodology', url: '/cleanbi-methodology' }] },
    '/valuation-calculator': { title: 'Laundromat Valuation Calculator — What Is Your Laundromat Worth?', description: 'Calculate the value of any laundromat using industry-standard methods. Revenue multiples, asset-based, and income approach valuations.', keywords: ['laundromat valuation', 'laundromat value calculator', 'what is my laundromat worth'], canonicalUrl: `${BASE_URL}/valuation-calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Valuation', url: '/valuation-calculator' }] },
    '/calculator': { title: 'Laundromat Investment Calculator — ROI & Cash Flow', description: 'Calculate laundromat investment returns including cash flow, ROI, cap rate, and debt service coverage. Model any acquisition scenario.', keywords: ['laundromat calculator', 'laundromat ROI calculator', 'laundromat investment analysis'], canonicalUrl: `${BASE_URL}/calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Investment Calculator', url: '/calculator' }] },
    '/break-even-calculator': { title: 'Laundromat Break-Even Calculator', description: 'Calculate how long it takes to break even on a laundromat investment. Factor in acquisition costs, operating expenses, and revenue projections.', keywords: ['laundromat break even', 'laundromat payback period'], canonicalUrl: `${BASE_URL}/break-even-calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Break-Even', url: '/break-even-calculator' }] },
    '/startup-cost-estimator': { title: 'Laundromat Startup Cost Estimator', description: 'Estimate total costs to start a new laundromat from scratch. Equipment, buildout, permits, and working capital projections.', keywords: ['laundromat startup cost', 'how much to start a laundromat'], canonicalUrl: `${BASE_URL}/startup-cost-estimator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Startup Costs', url: '/startup-cost-estimator' }] },
    '/labor-calculator': { title: 'Laundromat Labor Cost Calculator', description: 'Calculate optimal staffing levels and labor costs for your laundromat. Model attendant schedules, WDF labor, and payroll expenses.', keywords: ['laundromat labor cost', 'laundromat staffing'], canonicalUrl: `${BASE_URL}/labor-calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Labor', url: '/labor-calculator' }] },
    '/utility-calculator': { title: 'Laundromat Utility Cost Calculator', description: 'Estimate monthly utility costs for your laundromat. Water, gas, electric, and sewer calculations based on equipment mix and usage.', keywords: ['laundromat utility costs', 'laundromat water bill'], canonicalUrl: `${BASE_URL}/utility-calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'Utilities', url: '/utility-calculator' }] },
    '/tpd-calculator': { title: 'Turns Per Day Calculator — Laundromat Revenue Analysis', description: 'Calculate laundromat turns per day and revenue potential. Compare your performance against industry benchmarks.', keywords: ['laundromat turns per day', 'laundromat TPD'], canonicalUrl: `${BASE_URL}/tpd-calculator`, breadcrumbs: [{ name: 'Calculators', url: '/calculators' }, { name: 'TPD', url: '/tpd-calculator' }] },
    '/industry-benchmarks': { title: 'Laundromat Industry Benchmarks & Statistics', description: 'Current laundromat industry benchmarks including average revenue per square foot, turns per day, utility costs, and profitability metrics.', keywords: ['laundromat benchmarks', 'laundromat statistics', 'laundromat industry data'], canonicalUrl: `${BASE_URL}/industry-benchmarks`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Benchmarks', url: '/industry-benchmarks' }] },
    '/industry-report-2026': { title: 'Laundromat Industry Report 2026', description: 'Comprehensive 2026 laundromat industry report with market trends, growth projections, and investment outlook.', keywords: ['laundromat industry report', '2026 laundromat trends'], canonicalUrl: `${BASE_URL}/industry-report-2026`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Industry Report', url: '/industry-report-2026' }] },
    '/business-plan-generator': { title: 'Laundromat Business Plan Generator — AI-Powered', description: 'Generate a professional laundromat business plan with AI. SBA-ready format with financial projections, market analysis, and executive summary.', keywords: ['laundromat business plan', 'laundromat business plan generator'], canonicalUrl: `${BASE_URL}/business-plan-generator`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Business Plan', url: '/business-plan-generator' }] },
    '/new-build-planner': { title: 'New Laundromat Planner — 5-Step Build Guide', description: 'Plan a new laundromat build from scratch. Location selection, equipment planning, layout design, and financial modeling in 5 guided steps.', keywords: ['new laundromat', 'build a laundromat', 'laundromat from scratch'], canonicalUrl: `${BASE_URL}/new-build-planner`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'New Build', url: '/new-build-planner' }] },
    '/aadvantage-equipment': { title: 'AAdvantage Laundry Systems — Equipment & Funding Partner', description: 'AAdvantage Laundry Systems provides commercial laundry equipment, financing, and support for laundromat owners and investors.', keywords: ['AAdvantage laundry', 'laundromat equipment supplier'], canonicalUrl: `${BASE_URL}/aadvantage-equipment`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'AAdvantage', url: '/aadvantage-equipment' }] },
    '/author-nick-kremers': { title: 'Nick Kremers — Laundromat Industry Expert & WashBizHub Founder', description: 'Meet Nick Kremers, founder of WashBizHub and author of The Laundromat Doctrine. Three-generation laundromat expertise.', keywords: ['Nick Kremers', 'WashBizHub founder', 'laundromat expert'], canonicalUrl: `${BASE_URL}/author-nick-kremers`, breadcrumbs: [{ name: 'About', url: '/about' }, { name: 'Nick Kremers', url: '/author-nick-kremers' }] },
    '/evaluate': { title: 'Evaluate a Laundromat — Free Quick Analysis', description: 'Get a quick evaluation of any laundromat opportunity. Enter basic details and get instant insights on valuation, revenue potential, and market fit.', keywords: ['evaluate laundromat', 'laundromat analysis'], canonicalUrl: `${BASE_URL}/evaluate`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Evaluate', url: '/evaluate' }] },
    '/featured-listings': { title: 'Featured Laundromats For Sale', description: 'Hand-picked laundromat listings with verified financials and CLEANBI scores. Premium investment opportunities updated weekly.', keywords: ['featured laundromats', 'best laundromats for sale'], canonicalUrl: `${BASE_URL}/featured-listings`, breadcrumbs: [{ name: 'Marketplace', url: '/marketplace' }, { name: 'Featured', url: '/featured-listings' }] },
    // 2026-05: /funding-wizard retired into /funding-matcher (one canonical UI).
    // Canonical URL points to /funding-matcher so Google consolidates duplicate URLs.
    '/funding-wizard': { title: 'Funding Matcher — Compare Laundromat Loan Options', description: 'Compare laundromat financing options side by side. SBA loans, equipment financing, startup capital, and working capital.', keywords: ['laundromat financing wizard', 'best laundromat loan'], canonicalUrl: `${BASE_URL}/funding-matcher`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Matcher', url: '/funding-matcher' }] },
    '/funding-matcher': { title: 'Funding Matcher — Compare Laundromat Loan Options', description: 'Compare laundromat financing options side by side. SBA loans, equipment financing, startup capital, and working capital.', keywords: ['compare laundromat loans', 'laundromat financing comparison'], canonicalUrl: `${BASE_URL}/funding-matcher`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Matcher', url: '/funding-matcher' }] },
    '/equipment-financing': { title: 'Laundromat Equipment Financing — Low Rates', description: 'Finance commercial laundry equipment with competitive rates. New and used equipment financing for laundromat owners and investors.', keywords: ['laundromat equipment financing', 'commercial washer financing'], canonicalUrl: `${BASE_URL}/equipment-financing`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Equipment Financing', url: '/equipment-financing' }] },
    '/startup-funding': { title: 'Laundromat Startup Funding — New Business Financing', description: 'Funding options for starting a new laundromat. SBA loans, equipment leasing, investor partnerships, and alternative lending.', keywords: ['laundromat startup funding', 'start a laundromat financing'], canonicalUrl: `${BASE_URL}/startup-funding`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Startup', url: '/startup-funding' }] },
    '/working-capital-financing': { title: 'Laundromat Working Capital — Business Line of Credit', description: 'Access working capital for your laundromat operations. Lines of credit, merchant cash advances, and short-term financing.', keywords: ['laundromat working capital', 'laundromat business loan'], canonicalUrl: `${BASE_URL}/working-capital-financing`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Working Capital', url: '/working-capital-financing' }] },
    '/fast-cash-funding': { title: 'Fast Cash Funding for Laundromats', description: 'Quick access to capital for laundromat owners. Same-day approval options for equipment repairs, expansion, and operational needs.', keywords: ['fast laundromat funding', 'quick laundromat loan'], canonicalUrl: `${BASE_URL}/fast-cash-funding`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Fast Cash', url: '/fast-cash-funding' }] },
    '/acquisitions-funding': { title: 'Laundromat Acquisition Funding — Buy a Laundromat', description: 'Financing options specifically for laundromat acquisitions. SBA 7(a), seller financing, and hybrid funding structures.', keywords: ['laundromat acquisition funding', 'buy laundromat financing'], canonicalUrl: `${BASE_URL}/acquisitions-funding`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Acquisitions', url: '/acquisitions-funding' }] },
    '/real-estate-financing': { title: 'Laundromat Real Estate Financing', description: 'Finance the real estate component of your laundromat investment. Commercial mortgages, SBA 504, and owner-occupied lending.', keywords: ['laundromat real estate loan', 'commercial laundromat mortgage'], canonicalUrl: `${BASE_URL}/real-estate-financing`, breadcrumbs: [{ name: 'Funding', url: '/funding' }, { name: 'Real Estate', url: '/real-estate-financing' }] },
    '/list-your-laundromat': { title: 'Sell Your Laundromat — Free Valuation & Listing', description: 'List your laundromat for sale with WashBizHub. Free valuation, professional listing, and access to qualified buyers nationwide.', keywords: ['sell laundromat', 'list laundromat for sale'], canonicalUrl: `${BASE_URL}/list-your-laundromat`, breadcrumbs: [{ name: 'Sell', url: '/for-sellers' }, { name: 'Sell Yours', url: '/list-your-laundromat' }] },
    '/due-diligence-verifier': { title: 'Laundromat Due Diligence Verifier — AI Checklist', description: 'Complete AI-powered due diligence checklist for laundromat acquisitions. Verify financials, equipment, lease terms, and market conditions.', keywords: ['laundromat due diligence', 'laundromat checklist'], canonicalUrl: `${BASE_URL}/due-diligence-verifier`, breadcrumbs: [{ name: 'Buy', url: '/for-buyers' }, { name: 'Due Diligence', url: '/due-diligence-verifier' }] },
    '/expansion-planner': { title: 'Laundromat Expansion Planner', description: 'Plan your laundromat expansion with data-driven insights. Market analysis, equipment sizing, and financial projections for growth.', keywords: ['laundromat expansion', 'grow laundromat business'], canonicalUrl: `${BASE_URL}/expansion-planner`, breadcrumbs: [{ name: 'Operate', url: '/my-laundromat' }, { name: 'Expansion', url: '/expansion-planner' }] },
    '/ask-larry': { title: 'Larry Larsen — 45+ Years, 130+ Stores | WashBizHub Senior Advisor', description: 'Larry "Laundromat Larry" Larsen — 45+ years in the industry, 130+ stores developed, thousands of operators coached. The legacy advisor behind WashBizHub.', keywords: ['Larry Larsen', 'Laundromat Larry', 'laundromat advisor', 'WashBizHub senior advisor', 'laundromat industry legend'], canonicalUrl: `${BASE_URL}/ask-larry`, breadcrumbs: [{ name: 'About', url: '/about' }, { name: 'Larry Larsen', url: '/ask-larry' }] },
    '/get-started': { title: 'Get Started with WashBizHub — Free Account', description: 'Create your free WashBizHub account and access CLEANBI location scoring, calculators, marketplace, and AI-powered tools.', keywords: ['WashBizHub signup', 'free laundromat tools'], canonicalUrl: `${BASE_URL}/get-started`, breadcrumbs: [{ name: 'Get Started', url: '/get-started' }] },
    '/subscribe': { title: 'Subscribe to WashBizHub Pro', description: 'Upgrade to WashBizHub Pro for unlimited CLEANBI scores, premium calculators, WashBizHub Pro Consulting, and exclusive market data.', keywords: ['WashBizHub Pro', 'WashBizHub subscription'], canonicalUrl: `${BASE_URL}/subscribe`, breadcrumbs: [{ name: 'Subscribe', url: '/subscribe' }] },
    '/directory': { title: 'Laundromat Industry Directory — Vendors & Services', description: 'Find laundromat vendors, service providers, and industry partners. Equipment dealers, repair services, and consulting firms.', keywords: ['laundromat directory', 'laundromat vendors', 'laundry equipment dealer'], canonicalUrl: `${BASE_URL}/directory`, breadcrumbs: [{ name: 'Directory', url: '/directory' }] },
    '/vendors-hub': { title: 'Vendor Hub — Laundromat Equipment & Services', description: 'Connect with verified laundromat equipment vendors and service providers. Compare offerings, read reviews, and get quotes.', keywords: ['laundromat vendors', 'laundry equipment companies'], canonicalUrl: `${BASE_URL}/vendors-hub`, breadcrumbs: [{ name: 'Directory', url: '/directory' }, { name: 'Vendors', url: '/vendors-hub' }] },
    '/buyers-guides': { title: 'Laundromat Buyer Guides — Equipment & Business', description: 'In-depth buyer guides for laundromat equipment and businesses. Compare brands, evaluate deals, and make informed decisions.', keywords: ['laundromat buyer guide', 'laundromat equipment guide'], canonicalUrl: `${BASE_URL}/buyers-guides`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Buyer Guides', url: '/buyers-guides' }] },
    '/vault': { title: 'Equipment Vault — Appraise Commercial Laundry Machines', description: 'Get accurate valuations for any commercial laundry equipment. Multi-factor appraisal engine with dealer pricing data.', keywords: ['equipment vault', 'laundry equipment value'], canonicalUrl: `${BASE_URL}/vault`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Vault', url: '/vault' }] },
    '/equipment-appraiser': { title: 'Equipment Appraiser — Instant Machine Valuations', description: 'Instant commercial laundry equipment appraisals. Enter make, model, and condition for an accurate market value estimate.', keywords: ['laundry equipment appraisal', 'commercial washer value'], canonicalUrl: `${BASE_URL}/equipment-appraiser`, breadcrumbs: [{ name: 'Equipment', url: '/equipment-hub' }, { name: 'Appraiser', url: '/equipment-appraiser' }] },
    '/error-code-scanner': { title: 'Error Code Scanner — Diagnose Equipment Issues', description: 'Scan and decode commercial laundry error codes. Instant troubleshooting steps for Dexter, Speed Queen, Continental, and more.', keywords: ['laundry error code scanner', 'washer error code lookup'], canonicalUrl: `${BASE_URL}/error-code-scanner`, breadcrumbs: [{ name: 'Tools', url: '/service-guy-ai' }, { name: 'Scanner', url: '/error-code-scanner' }] },
    '/forensic-academy': { title: 'Forensic Investor Academy — Advanced Due Diligence Training', description: 'Advanced laundromat investment analysis training. Learn forensic accounting, deal structuring, and institutional-grade due diligence.', keywords: ['laundromat investor training', 'due diligence course'], canonicalUrl: `${BASE_URL}/forensic-academy`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'Forensic Academy', url: '/forensic-academy' }] },
    '/service-guy-landing': { title: 'Service Guy AI for Laundromats — Equipment Diagnostics Platform', description: 'AI-powered equipment diagnostics platform for laundromat service companies. Reduce dispatch times, improve first-fix rates, and track maintenance history.', keywords: ['laundromat service platform', 'equipment diagnostics AI'], canonicalUrl: `${BASE_URL}/service-guy-landing`, breadcrumbs: [{ name: 'Service Guy', url: '/service-guy-ai' }, { name: 'Overview', url: '/service-guy-landing' }] },
    '/service-guy-pricing': { title: 'Service Guy AI Pricing — Plans & Features', description: 'Service Guy AI pricing plans for laundromat technicians and service companies. Free, Pro, and Enterprise tiers.', keywords: ['service guy pricing', 'laundromat diagnostics pricing'], canonicalUrl: `${BASE_URL}/service-guy-pricing`, breadcrumbs: [{ name: 'Service Guy', url: '/service-guy-ai' }, { name: 'Pricing', url: '/service-guy-pricing' }] },
    '/advertising': { title: 'Advertise on WashBizHub — Reach Laundromat Professionals', description: 'Advertise your products and services to thousands of laundromat owners, investors, and technicians on WashBizHub.', keywords: ['advertise laundromat', 'laundromat advertising'], canonicalUrl: `${BASE_URL}/advertising`, breadcrumbs: [{ name: 'Advertise', url: '/advertising' }] },
    '/insurance-partners': { title: 'Laundromat Insurance Partners', description: 'Find specialized laundromat insurance providers. Business liability, property, equipment, and workers compensation coverage.', keywords: ['laundromat insurance', 'laundromat business insurance'], canonicalUrl: `${BASE_URL}/insurance-partners`, breadcrumbs: [{ name: 'Resources', url: '/help-center' }, { name: 'Insurance', url: '/insurance-partners' }] },
    '/competitor-intelligence': { title: 'Competitor Intelligence — Laundromat Market Analysis', description: 'Analyze your laundromat competition with real data. Market share, pricing comparison, and strategic positioning insights.', keywords: ['laundromat competitor analysis', 'laundromat market research'], canonicalUrl: `${BASE_URL}/competitor-intelligence`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Competitor Intel', url: '/competitor-intelligence' }] },
    '/smart-location-scout': { title: 'Smart Location Scout — AI Site Selection', description: 'AI-powered site selection tool for new laundromats. Demographic analysis, competition mapping, and revenue forecasting.', keywords: ['laundromat site selection', 'laundromat location finder'], canonicalUrl: `${BASE_URL}/smart-location-scout`, breadcrumbs: [{ name: 'Tools', url: '/tools' }, { name: 'Location Scout', url: '/smart-location-scout' }] },
    '/book': { title: 'The Laundromat Doctrine — The Book', description: 'The definitive book on the laundromat business. Written by Nick Kremers with three generations of industry expertise.', keywords: ['laundromat book', 'laundromat doctrine book'], canonicalUrl: `${BASE_URL}/book`, breadcrumbs: [{ name: 'Learn', url: '/courses-hub' }, { name: 'The Book', url: '/book' }] },
  };

  const config = pageMap[normalizedPath];
  if (!config) {
    const slug = normalizedPath.replace(/^\//, '').replace(/-/g, ' ');
    const prettyName = slug.split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') || 'WashBizHub';
    return {
      title: `${prettyName} — WashBizHub`,
      description: `${prettyName} on WashBizHub — the #1 laundromat business intelligence platform with CLEANBI location scoring, calculators, and AI-powered tools.`,
      keywords: ['laundromat', 'WashBizHub', slug],
      canonicalUrl: `${BASE_URL}${normalizedPath}`,
      breadcrumbs: [{ name: prettyName, url: normalizedPath }],
      author: authorDefault,
    };
  }

  return {
    title: config.title || 'WashBizHub',
    description: config.description || '',
    keywords: config.keywords || [],
    canonicalUrl: config.canonicalUrl || `${BASE_URL}${normalizedPath}`,
    breadcrumbs: config.breadcrumbs || [],
    author: authorDefault,
    ...(config.faqs && { faqs: config.faqs }),
  };
}

// ===== STRUCTURED DATA GENERATORS =====
export function generateOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${BASE_URL}/#organization`,
    "name": ORGANIZATION.name,
    "legalName": ORGANIZATION.legalName,
    "url": ORGANIZATION.url,
    "logo": {
      "@type": "ImageObject",
      "url": ORGANIZATION.logo,
      "width": ORGANIZATION.logoWidth,
      "height": ORGANIZATION.logoHeight
    },
    "description": ORGANIZATION.description,
    "foundingDate": ORGANIZATION.foundingDate,
    "slogan": ORGANIZATION.slogan,
    "email": ORGANIZATION.email,
    "telephone": ORGANIZATION.phone,
    "sameAs": Object.values(ORGANIZATION.socialProfiles),
    "knowsAbout": ORGANIZATION.knowsAbout,
    "areaServed": ORGANIZATION.areaServed.map(area => ({
      "@type": "Country",
      "name": area
    })),
    "founder": {
      "@type": "Person",
      "name": AUTHOR_NICK.name,
      "jobTitle": AUTHOR_NICK.jobTitle,
      "email": AUTHOR_NICK.contactEmail
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "Customer Support",
      "email": ORGANIZATION.email,
      "telephone": ORGANIZATION.phone,
      "availableLanguage": ["English"]
    }
  };
}

export function generateWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    "url": BASE_URL,
    "name": ORGANIZATION.name,
    "description": ORGANIZATION.description,
    "publisher": { "@id": `${BASE_URL}/#organization` },
    "inLanguage": "en-US",
    "potentialAction": [
      {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${BASE_URL}/cleanbi-explorer?address={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      },
      {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${BASE_URL}/laundromat-listings?q={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      }
    ]
  };
}

export function generateAuthorSchema(author = AUTHOR_NICK) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": author.name,
    "url": author.url,
    "image": author.image,
    "jobTitle": author.jobTitle,
    "description": author.experience,
    "worksFor": {
      "@type": "Organization",
      "name": ORGANIZATION.name,
      "url": ORGANIZATION.url
    },
    "sameAs": author.socialProfiles ? Object.values(author.socialProfiles) : [],
    "knowsAbout": ORGANIZATION.knowsAbout
  };
}

export function generateFAQSchema(faqs: { question: string; answer: string }[]) {
  if (!faqs || faqs.length === 0) return null;
  
  // Strip HTML for plain text answers (Google requirement)
  const stripHtml = (html: string): string => {
    if (!html) return '';
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  };

  // Filter to only valid FAQs (min 10 char question, 25 char answer)
  const validFaqs = faqs.filter(faq => {
    const q = faq.question?.trim();
    const a = stripHtml(faq.answer);
    return q && a && q.length >= 10 && a.length >= 25;
  });

  if (validFaqs.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": validFaqs.map(faq => ({
      "@type": "Question",
      "name": faq.question.trim(),
      "acceptedAnswer": {
        "@type": "Answer",
        "text": stripHtml(faq.answer)
      }
    }))
  };
}

export function generateBreadcrumbSchema(breadcrumbs: { name: string; url: string }[]) {
  if (!breadcrumbs || breadcrumbs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE_URL },
      ...breadcrumbs.map((bc, i) => ({
        "@type": "ListItem",
        "position": i + 2,
        "name": bc.name,
        "item": bc.url.startsWith('http') ? bc.url : `${BASE_URL}${bc.url}`
      }))
    ]
  };
}

export function generateAggregateRatingSchema(
  productName: string,
  rating: { ratingValue: number; reviewCount: number; bestRating?: number }
) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": productName,
    "brand": { "@type": "Brand", "name": ORGANIZATION.name },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": rating.ratingValue,
      "reviewCount": rating.reviewCount,
      "bestRating": rating.bestRating || 5,
      "worstRating": 1
    }
  };
}

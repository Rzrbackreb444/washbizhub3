/**
 * WashBizHub SEO Configuration Matrix
 * 
 * Centralized SEO data for all pages to maximize indexing and ranking.
 * Each page includes:
 * - Title (55-60 chars with primary keyphrase)
 * - Description (155-160 chars with call to action)
 * - Focus keyphrases (primary + long-tail variations)
 * - Open Graph configuration
 * - Schema.org structured data types
 */

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface PageSEOConfig {
  title: string;
  description: string;
  keywords: string[];
  focusKeyphrases: string[];
  ogImage: string;
  ogType: 'website' | 'article' | 'product' | 'course';
  schema: string[];
  breadcrumbs?: BreadcrumbItem[];
  canonicalPath?: string;
  noIndex?: boolean;
  priority: number;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  primaryQuestion?: string;
  directAnswer?: string;
  faqs?: { q: string; a: string }[];
}

export const PAGE_SEO_CONFIG: Record<string, PageSEOConfig> = {
  '/': {
    title: 'WashBizHub — #1 Laundromat Business Intelligence Platform',
    description: 'Score any laundromat location with CLEANBI — AI analysis, 80+ calculators, and an equipment marketplace. Trusted by 80,000+ pros.',
    keywords: [
      'laundromat business',
      'laundromat software',
      'laundromat POS system',
      'laundromat for sale',
      'laundry business intelligence',
      'coin laundry management',
      'washateria software',
      'laundromat valuation'
    ],
    focusKeyphrases: [
      'laundromat software',
      'laundromat POS system',
      'laundromat business intelligence',
      'laundromat for sale near me',
      'coin laundry management software'
    ],
    ogImage: '/og-image.png',
    ogType: 'website',
    schema: ['Organization', 'WebSite', 'SoftwareApplication'],
    breadcrumbs: [{ name: 'Home', url: '/' }],
    canonicalPath: '/',
    priority: 1.0,
    changefreq: 'daily',
    primaryQuestion: 'What is the best platform for laundromat investors?',
    directAnswer: 'WashBizHub is the #1 laundromat business intelligence platform, offering CLEANBI location scoring, valuation calculators, and AI-powered tools trusted by 2,400+ operators.'
  },

  '/cleanbi-auto': {
    title: 'CLEANBI Score Calculator — Free Location Analysis',
    description: 'Get instant CLEANBI scores for any address worldwide. Analyze foot traffic, competition & location quality. 100% free, no login required. Try now!',
    keywords: [
      'business location score',
      'location analysis tool',
      'foot traffic analyzer',
      'competition analysis',
      'property score calculator',
      'business intelligence score',
      'commercial property analysis',
      'retail location score'
    ],
    focusKeyphrases: [
      'CLEANBI score',
      'business location score calculator',
      'free location analysis tool',
      'foot traffic analyzer',
      'commercial property score'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Tools', url: '/calculators' },
      { name: 'CLEANBI Score', url: '/cleanbi-auto' }
    ],
    ogImage: '/api/og-image?title=CLEANBI%20Score%20Calculator&sub=Free%2017-Factor%20Location%20Analysis%20for%20Any%20Address&badge=Try%20Free',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/cleanbi-auto',
    priority: 1.0,
    changefreq: 'daily',
    primaryQuestion: 'How do I analyze a laundromat location before buying?',
    directAnswer: 'Use CLEANBI Explorer to instantly score any laundromat location. It analyzes demographics, competition, traffic patterns, and 50+ data points to reveal hidden investment opportunities.',
    faqs: [
      { q: 'What is a CLEANBI score?', a: 'CLEANBI is a proprietary scoring system that rates laundromat locations from A to C based on demographics, competition, traffic, accessibility, economic factors, and location quality.' },
      { q: 'Is CLEANBI free to use?', a: 'Visitors get one free CLEANBI grade preview per day per IP — the A/B/C/Needs Work letter only. The full 17-factor report (competitor map, demographics at 1/3/5 mi, revenue projection, lender PDF) is $79 per address. Unlimited reports with WashBizHub Pro ($149/mo or $1,490/yr).' },
      { q: 'What data does CLEANBI analyze?', a: 'CLEANBI analyzes 6 key factors: Demographics (population, income, renters), Competition (nearby laundromats), Traffic (foot/vehicle), Accessibility (parking, transit), Economic indicators, and Location Quality.' }
    ]
  },

  '/pricing': {
    title: 'WashBizHub Pricing — Pro $149/mo or $1,490/yr | Consultant-Tier Tools',
    description: 'Pro $149/mo or $1,490/yr ($124/mo equivalent). Broker / Elite $399/mo or $3,990/yr ($332/mo equivalent). Full CLEANBI reports from $79 per address. Replaces the $1,500 broker market study.',
    keywords: [
      'laundromat software pricing',
      'POS system cost',
      'laundry management software price',
      'coin laundry software subscription',
      'laundromat business tools pricing',
      'washbizhub cost',
      'laundromat software money-back guarantee'
    ],
    focusKeyphrases: [
      'laundromat software pricing',
      'WashBizHub pricing plans',
      'laundromat POS cost',
      'free laundromat software',
      'laundry business software price'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Pricing', url: '/pricing' }
    ],
    ogImage: '/api/og-image?title=WashBizHub%20Pricing&sub=Free%20Forever%20Plan%20%7C%20Pro%20from%20%2459%2Fmo%20%7C%2030-Day%20Guarantee&badge=Start%20Free',
    ogType: 'product',
    schema: ['Product', 'Offer', 'FAQPage'],
    canonicalPath: '/pricing',
    priority: 0.9,
    changefreq: 'weekly',
    primaryQuestion: 'How much does WashBizHub cost?',
    directAnswer: 'WashBizHub Pro is $149/mo or $1,490/yr ($124/mo equivalent) for unlimited CLEANBI reports, all 80+ calculators, courses, and premium tools. Broker / Elite is $399/mo or $3,990/yr ($332/mo equivalent). One-time options: Acquisition Memo $129, SBA Lender Pack $179, Buyer Bundle $249 (memo + SBA, save $59), single CLEANBI report $79 per address. 30-day money-back guarantee.'
  },

  '/pos-command-center': {
    title: 'WashBizPOS - Smart Laundromat POS System with AI Alerts',
    description: 'Complete laundromat POS with AI predictive maintenance, dynamic pricing & IoT monitoring. Unlimited machines for $99/mo or 1.9% per transaction.',
    keywords: [
      'laundromat POS system',
      'coin laundry POS',
      'laundry point of sale',
      'washateria POS',
      'laundromat payment system',
      'card payment laundromat',
      'smart laundry POS',
      'IoT laundromat'
    ],
    focusKeyphrases: [
      'laundromat POS system',
      'smart laundry POS',
      'coin laundry point of sale',
      'AI laundromat management',
      'laundromat payment processing'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/pricing' },
      { name: 'POS Command Center', url: '/pos-command-center' }
    ],
    ogImage: '/api/og-image?title=WashBizPOS%20-%20Smart%20Laundromat%20POS&sub=AI%20Predictive%20Maintenance%20%7C%20Dynamic%20Pricing%20%7C%20IoT%20Monitoring&badge=From%20%2499%2Fmo',
    ogType: 'product',
    schema: ['SoftwareApplication', 'Product', 'FAQPage'],
    canonicalPath: '/pos-command-center',
    priority: 0.9,
    changefreq: 'weekly',
    primaryQuestion: 'What is the best POS system for a laundromat?',
    directAnswer: 'WashBizPOS is an AI-powered laundromat POS system with predictive maintenance alerts, dynamic pricing, IoT machine monitoring, and real-time revenue tracking. Supports unlimited machines starting at $99/mo with 1.9% card processing.',
    faqs: [
      { q: 'Does WashBizPOS work with existing laundromat equipment?', a: 'Yes, WashBizPOS integrates with all major commercial laundry equipment brands including Speed Queen, Dexter, Maytag, and Continental Girbau through IoT adapters and existing payment interfaces.' },
      { q: 'How does AI predictive maintenance work in a laundromat POS?', a: 'WashBizPOS monitors machine performance data in real-time — tracking cycle counts, vibration patterns, and error codes to predict failures before they happen, reducing downtime by up to 40%.' },
      { q: 'Can I accept card payments with WashBizPOS?', a: 'Yes, WashBizPOS supports credit/debit cards, mobile wallets (Apple Pay, Google Pay), and QR code payments at 1.9% per transaction with next-day deposits.' }
    ]
  },

  '/calculators': {
    title: 'Laundromat Calculators — 80+ Free Business Tools',
    description: 'Free laundromat ROI, valuation, loan & profit calculators. Analyze your laundry business with professional-grade tools. No signup required.',
    keywords: [
      'laundromat calculator',
      'laundromat ROI calculator',
      'laundromat valuation calculator',
      'laundry profit calculator',
      'coin laundry revenue calculator',
      'laundromat investment calculator',
      'laundry business calculator'
    ],
    focusKeyphrases: [
      'laundromat calculator',
      'laundromat ROI calculator',
      'laundry profit calculator',
      'laundromat valuation tool',
      'coin laundry revenue estimator'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Tools', url: '/calculators' },
      { name: 'Calculators', url: '/calculators' }
    ],
    ogImage: '/api/og-image?title=50%2B%20Free%20Laundromat%20Calculators&sub=ROI%20%7C%20Valuation%20%7C%20Loan%20%7C%20Startup%20Cost%20%7C%20Profit%20Analysis&badge=All%20Free',
    ogType: 'website',
    schema: ['WebApplication', 'SoftwareApplication', 'FAQPage'],
    canonicalPath: '/calculators',
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'What calculators do I need for a laundromat?',
    directAnswer: 'Essential laundromat calculators include: Valuation (determine worth), ROI (investment returns), Loan (financing costs), Utility (operating costs), and Labor (staffing optimization). WashBizHub offers all 80+ tools free.',
    faqs: [
      { q: 'How do I calculate laundromat profitability?', a: 'Use the WashBizHub profit calculator — enter gross revenue, rent, utilities, payroll, and maintenance costs to see net operating income, cash-on-cash return, and monthly cash flow projections.' },
      { q: 'What is the average profit margin for a laundromat?', a: 'Well-run laundromats generate 20-35% net profit margins. Unattended stores average 25-30% margins while attended/wash-and-fold operations run 15-25% due to higher labor costs.' },
      { q: 'Are WashBizHub calculators free to use?', a: 'Yes, all 80+ laundromat calculators are completely free with no signup required — including ROI, valuation, loan amortization, startup cost, utility, and labor optimization tools.' }
    ]
  },

  '/resources': {
    title: 'Laundromat Resources & Guides - Free Downloads — WashBizHub',
    description: 'Free laundromat business guides, templates, checklists & educational resources. Everything you need to start, operate & grow your laundry business.',
    keywords: [
      'laundromat resources',
      'laundry business guides',
      'laundromat templates',
      'coin laundry checklists',
      'laundromat business plan',
      'laundry startup guide',
      'laundromat operations manual'
    ],
    focusKeyphrases: [
      'laundromat resources',
      'laundry business guides',
      'free laundromat templates',
      'laundromat startup checklist',
      'laundry business plan template'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Resources', url: '/resources' }
    ],
    ogImage: '/api/og-image?title=Laundromat%20Resources%20%26%20Guides&sub=Free%20Templates%2C%20Checklists%20%26%20Business%20Plans&badge=Free%20Downloads',
    ogType: 'website',
    schema: ['CollectionPage', 'ItemList'],
    canonicalPath: '/resources',
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'Where can I find free laundromat business resources?',
    directAnswer: 'WashBizHub offers free downloadable laundromat business plans, due diligence checklists, operations templates, marketing guides, and financial spreadsheets — created by 3rd-generation industry veterans.',
    faqs: [
      { q: 'What should a laundromat business plan include?', a: 'A complete laundromat business plan needs: executive summary, market analysis with demographics, competitive landscape, equipment specifications, financial projections (5-year P&L), marketing strategy, and funding requirements. WashBizHub provides a free template covering all sections.' },
      { q: 'What is a laundromat due diligence checklist?', a: 'Due diligence for buying a laundromat covers: lease review (term, rent escalations, exclusivity), equipment age and condition, utility costs (12-month history), revenue verification (tax returns), environmental compliance, and CLEANBI location scoring.' }
    ]
  },

  '/laundromat-listings': {
    title: 'Laundromats for Sale - Browse 1000+ Listings — WashBizHub',
    description: 'Find laundromats for sale near you. Browse verified listings with CLEANBI scores, financials & photos. Connect with sellers directly. Updated daily.',
    keywords: [
      'laundromats for sale',
      'laundromat for sale near me',
      'buy a laundromat',
      'coin laundry for sale',
      'laundromat listings',
      'washateria for sale',
      'laundromat marketplace',
      'laundry business for sale'
    ],
    focusKeyphrases: [
      'laundromats for sale',
      'laundromat for sale near me',
      'buy a laundromat',
      'coin laundry for sale',
      'laundromat marketplace listings'
    ],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Marketplace', url: '/laundromat-listings' },
      { name: 'Laundromats for Sale', url: '/laundromat-listings' }
    ],
    ogImage: '/api/og-image?title=Laundromats%20for%20Sale&sub=1000%2B%20Verified%20Listings%20with%20CLEANBI%20Scores%20%26%20Financials&badge=Updated%20Daily',
    ogType: 'website',
    schema: ['ItemList', 'RealEstateListing', 'SearchResultsPage', 'FAQPage'],
    canonicalPath: '/laundromat-listings',
    priority: 0.9,
    changefreq: 'daily',
    primaryQuestion: 'Where can I find laundromats for sale?',
    directAnswer: 'WashBizHub lists verified laundromats for sale across the US with CLEANBI location scores, financials, and broker contact information. New listings added daily.',
    faqs: [
      { q: 'How much does a laundromat sell for?', a: 'The average laundromat sells for $200,000-$500,000, valued at 3-5x net operating income. Larger stores with newer equipment in strong demographics can command $500,000-$1M+. Asking prices depend on revenue, lease terms, equipment age, and location quality.' },
      { q: 'Should I buy an existing laundromat or build new?', a: 'Buying existing offers immediate cash flow, proven location, and lower risk — typically 3-5x NOI. Building new costs more upfront ($300K-$1M+) but gives brand-new equipment, custom layout, and potentially higher long-term returns. Most first-time buyers start with existing stores.' },
      { q: 'What should I look for when buying a laundromat?', a: 'Key factors: lease terms (10+ years remaining), equipment age and condition, 3 years of tax returns, utility cost history, CLEANBI location score, demographics (renters, population density), competition within 1-mile radius, and parking availability.' }
    ]
  },

  '/startup-funding': {
    title: 'Laundromat Startup Funding - SBA Loans & Equipment Financing',
    description: 'Get approved for laundromat financing. SBA loans, equipment financing & working capital. Compare lenders & apply online. Fast approvals available.',
    keywords: [
      'laundromat financing',
      'laundromat startup funding',
      'laundry equipment financing',
      'SBA laundromat loan',
      'coin laundry financing',
      'laundromat business loan',
      'laundry startup capital'
    ],
    focusKeyphrases: [
      'laundromat financing',
      'laundromat startup funding',
      'laundry equipment loans',
      'SBA laundromat loan',
      'coin laundry business financing'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Startup%20Funding&sub=SBA%20Loans%20%7C%20Equipment%20Financing%20%7C%20Working%20Capital&badge=Compare%207%2B%20Lenders',
    ogType: 'website',
    schema: ['FinancialProduct', 'Service', 'FAQPage'],
    canonicalPath: '/startup-funding',
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'How can I finance a laundromat?',
    directAnswer: 'Finance a laundromat through SBA 7(a) loans (10-25 yr terms, 10-20% down), equipment financing (100% financing available), or working capital loans. Compare 7+ lenders on WashBizHub.',
    faqs: [
      { q: 'Can I get an SBA loan for a laundromat?', a: 'Yes, SBA 7(a) loans are the most popular laundromat financing option. Typical terms: $50K-$5M, 10-25 year repayment, 10-20% down payment, and rates at prime + 2-3%. Requires 680+ credit score, 2+ years business experience (preferred), and a solid business plan.' },
      { q: 'How much down payment do I need to buy a laundromat?', a: 'Typical down payments range from 10-30% depending on financing type: SBA loans require 10-20%, conventional bank loans need 20-30%, and seller financing may accept 10-15% down. Equipment-only financing can be $0 down for qualified buyers.' },
      { q: 'What credit score do I need for laundromat financing?', a: 'SBA loans typically require 680+, conventional bank loans need 700+, and equipment financing may approve scores as low as 620. Higher credit scores secure better interest rates — a 750+ score can save $50,000+ in interest over a 10-year loan.' }
    ]
  },

  '/blog': {
    title: 'Laundromat Blog - Industry News, Tips & Success Stories',
    description: 'Expert laundromat advice from industry veterans. Tips on operations, marketing, equipment & profitability. New articles published daily.',
    keywords: [
      'laundromat blog',
      'laundry business tips',
      'coin laundry advice',
      'laundromat marketing',
      'laundromat operations',
      'laundry industry news',
      'laundromat success stories'
    ],
    focusKeyphrases: [
      'laundromat blog',
      'laundry business tips',
      'coin laundry advice',
      'laundromat industry news',
      'laundromat owner guide'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Industry%20Blog&sub=Expert%20Advice%20from%20Industry%20Veterans%20%7C%20Updated%20Daily&badge=800%2B%20Articles',
    ogType: 'website',
    schema: ['Blog', 'CollectionPage'],
    canonicalPath: '/blog',
    priority: 0.9,
    changefreq: 'daily',
    primaryQuestion: 'Where can I learn about the laundromat industry?',
    directAnswer: 'WashBizHub\'s blog covers laundromat industry news, business strategies, market analysis, and operational tips. Expert content updated weekly for owners and investors.',
    faqs: [
      { q: 'Is the laundromat industry growing?', a: 'Yes, the US laundromat industry generates $5.9B annually across 35,000+ locations with steady 2-3% annual growth. The shift from coin to card-operated machines and wash-and-fold services are driving higher revenues per location.' },
      { q: 'What are the biggest challenges for laundromat owners?', a: 'Top challenges include: rising utility costs (water/gas/electric account for 30-40% of expenses), equipment maintenance, lease negotiations, adapting to cashless payments, and competing with at-home laundry in newer housing developments.' }
    ]
  },

  '/courses': {
    title: 'Laundromat Courses - Professional Training & Certification',
    description: 'Master laundromat ownership with expert-led courses. Learn operations, marketing, financials & growth strategies. Certification available.',
    keywords: [
      'laundromat courses',
      'laundry business training',
      'coin laundry certification',
      'laundromat owner education',
      'laundry management course',
      'laundromat business school',
      'laundry industry training'
    ],
    focusKeyphrases: [
      'laundromat courses',
      'laundry business training',
      'laundromat certification program',
      'coin laundry education',
      'laundromat owner training'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Business%20Courses&sub=Professional%20Training%20%26%20Certification%20from%20Industry%20Experts&badge=Enroll%20Now',
    ogType: 'course',
    schema: ['Course', 'ItemList', 'EducationalOrganization', 'FAQPage'],
    canonicalPath: '/courses',
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'Where can I get training to run a laundromat?',
    directAnswer: 'WashBizHub offers professional laundromat courses covering operations, financial management, marketing, equipment maintenance, and growth strategies — taught by industry veterans with 30+ years experience.',
    faqs: [
      { q: 'Do I need training to own a laundromat?', a: 'While no formal license is required, trained operators earn 15-30% higher returns. Key areas to learn: equipment maintenance, financial management, lease negotiation, marketing, and customer retention strategies.' },
      { q: 'How long does laundromat training take?', a: 'WashBizHub courses are self-paced and take 4-12 hours total depending on the track. The complete owner certification covers everything from site selection to operations optimization across 8 modules.' }
    ]
  },

  '/error-codes': {
    title: 'Laundromat Error Codes Database - 2,388 Diagnostic Codes',
    description: 'Complete error code database for Speed Queen, Maytag, Dexter, Huebsch & more. Diagnose machine problems instantly. Free access for all brands.',
    keywords: [
      'laundromat error codes',
      'Speed Queen error codes',
      'Maytag commercial error codes',
      'Dexter washer error codes',
      'Huebsch error codes',
      'commercial washer troubleshooting',
      'laundry machine diagnostics'
    ],
    focusKeyphrases: [
      'laundromat error codes',
      'Speed Queen error codes',
      'commercial washer error codes',
      'Dexter dryer error codes',
      'laundry machine diagnostics'
    ],
    ogImage: '/api/og-image?title=81%20Machine%20Models%2C%2015%20Brands&sub=Speed%20Queen%20%7C%20Dexter%20%7C%20Maytag%20%7C%20Huebsch%20%7C%20Continental&badge=Free%20Lookup',
    ogType: 'website',
    schema: ['TechArticle', 'HowTo', 'FAQPage'],
    canonicalPath: '/error-codes',
    priority: 0.9,
    changefreq: 'daily',
    primaryQuestion: 'Where can I look up laundromat error codes?',
    directAnswer: 'WashBizHub\'s error code database covers 2,388 diagnostic codes across 74 manufacturers including Speed Queen, Dexter, Maytag, Huebsch, Continental Girbau, and other commercial laundry equipment brands — with step-by-step repair instructions and part numbers.',
    faqs: [
      { q: 'What does error code E1 mean on a Speed Queen washer?', a: 'Speed Queen E1 typically indicates a door lock error — the door switch is not engaging properly. Common fixes: check the door latch mechanism, inspect the door lock solenoid, verify wiring connections, or replace the door lock assembly (part #F0370431-20, ~$85).' },
      { q: 'How do I clear error codes on commercial laundry equipment?', a: 'Most commercial washers/dryers require: (1) power cycle by unplugging for 60 seconds, (2) access diagnostic mode (varies by brand), (3) clear the code through the control board menu. Recurring codes indicate an underlying issue that needs repair — don\'t just clear and ignore.' },
      { q: 'What are the most common laundromat equipment errors?', a: 'The top 5 most common errors across brands: drain/pump failures (30% of calls), door lock malfunctions (20%), water inlet valve issues (15%), motor/belt problems (15%), and control board errors (10%). Preventive maintenance reduces these by 60%+.' }
    ]
  },

  '/service-guy-ai': {
    title: 'Service Guy AI — Laundry Equipment Diagnostics',
    description: 'AI-powered laundromat equipment diagnostics for 81 machine models across 15 brands. Troubleshoot Speed Queen, Dexter, Maytag, Continental & Huebsch instantly.',
    keywords: [
      'commercial laundry equipment diagnostics',
      'laundromat repair diagnostic tool',
      'commercial washer error codes lookup',
      'Speed Queen error codes list',
      'Dexter dryer error code troubleshooting',
      'Maytag commercial washer repair guide',
      'Continental Girbau diagnostics',
      'Huebsch washer error codes',
      'coin laundry machine repair',
      'commercial dryer troubleshooting',
      'laundromat maintenance software',
      'service technician diagnostic tool',
      'AI equipment repair assistant',
      'washer dryer error code database',
      'predictive maintenance laundromat',
      'laundry equipment parts cross reference'
    ],
    focusKeyphrases: [
      'commercial laundry equipment diagnostics',
      'laundromat error code lookup',
      'washer dryer troubleshooting tool',
      'Speed Queen error codes',
      'Dexter equipment diagnostics'
    ],
    ogImage: '/api/og-image?title=Service%20Guy%20AI%20Diagnostics&sub=Instant%20Troubleshooting%20for%2074%20Brands%20%7C%202%2C388%2B%20Error%20Codes&badge=Try%20Free',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/service-guy-ai',
    priority: 0.95,
    changefreq: 'daily',
    primaryQuestion: 'How do I troubleshoot laundromat equipment?',
    directAnswer: 'Use Service Guy AI for instant troubleshooting help. Enter your error code or describe the problem, and get step-by-step repair instructions for Speed Queen, Dexter, Maytag, and other commercial equipment.',
    faqs: [
      { q: 'Can Service Guy AI diagnose problems from a photo?', a: 'Yes, Service Guy AI uses Gemini Vision to analyze photos of error displays, damaged parts, and equipment symptoms. Snap a photo of your machine\'s error screen or the problem area and get instant diagnostic results with repair steps and estimated costs.' },
      { q: 'What brands does Service Guy AI support?', a: 'Service Guy AI covers 74 commercial laundry brands including Speed Queen, Dexter, Maytag (MHN/MFR series), Continental Girbau, Huebsch, Wascomat, Primus, UniMac, IPSO, Milnor, and all major residential-to-commercial crossover brands.' },
      { q: 'How accurate is AI equipment diagnostics?', a: 'Service Guy AI cross-references manufacturer service bulletins, error code databases, and community-verified fixes. Diagnostic accuracy exceeds 90% for error code lookups and 80%+ for symptom-based troubleshooting, improving continuously with community feedback.' }
    ]
  },

  '/machine-scanner': {
    title: 'Equipment Vault — Commercial Laundry Equipment Appraisal & Valuation Tool',
    description: 'Appraise any commercial washer or dryer free. Verified dealer pricing, 81 models, 15 brands. Valuations, negotiation guides & insurance values.',
    keywords: [
      'commercial laundry equipment appraisal',
      'how much is my laundromat equipment worth',
      'used commercial washer value',
      'laundromat equipment depreciation calculator',
      'commercial laundry machine fair market value',
      'Dexter washer value estimator',
      'Speed Queen dryer appraisal',
      'used laundromat equipment pricing guide',
      'commercial washer dryer negotiation',
      'laundry equipment insurance replacement value',
      'MACRS depreciation commercial laundry',
      'CLA equipment depreciation standards',
      'commercial laundry machine identification',
      'laundromat equipment valuation tool',
      'coin laundry equipment worth'
    ],
    schemaTypes: ['SoftwareApplication', 'HowTo', 'FAQPage'],
    canonicalPath: '/machine-scanner',
    priority: 0.95,
    changefreq: 'weekly',
    primaryQuestion: 'How much is my commercial laundry equipment worth?',
    directAnswer: 'WashBizHub Equipment Vault calculates fair market value using verified dealer pricing for 81 models across 15 major brands (Dexter, Speed Queen, Continental Girbau, Electrolux, and more). Values are adjusted for age using an accelerated-then-linear depreciation model with a 12% salvage floor (CLA standard), then adjusted for condition (Excellent/Good/Fair/Poor). Each appraisal includes a negotiation guide with strong offer, fair price, maximum, and walk-away thresholds, plus insurance replacement cost and MACRS 7-year tax book value.',
    faqs: [
      { q: 'How much is my commercial laundry equipment worth?', a: 'Equipment Vault calculates fair market value using verified dealer pricing for 81 models across 15 brands, adjusted for machine age and condition. Values use accelerated depreciation (15%/year for first 55% of useful life, then 8%/year) with a 12% salvage floor based on Coin Laundry Association standards. Select your condition (Excellent/Good/Fair/Poor) and get an instant valuation with price range.' },
      { q: 'What brands and models does Equipment Vault cover?', a: 'Equipment Vault covers 81 verified models across 15 major commercial laundry brands: Dexter, Speed Queen, Continental Girbau, Electrolux Professional, Huebsch, Maytag Commercial, LG Commercial, Whirlpool Commercial, IPSO, UniMac, Wascomat, Milnor, B&C Technologies, ADC, and Chicago Dryer. All pricing is verified from authorized dealers, refurbishers, and secondary market data.' },
      { q: 'How does the equipment negotiation guide work?', a: 'For every appraisal, Equipment Vault generates four negotiation benchmarks based on the condition-adjusted value: Strong Offer (82%), Fair Price (90%), Maximum Price (105%), and Walk-Away threshold (70%). Each includes age-specific negotiation tips — for example, machines past 60% of useful life have more negotiation room.' },
      { q: 'Can Equipment Vault calculate insurance and tax values?', a: 'Yes. Insurance replacement cost is calculated at 110% of the verified new price (covers installation and setup). Tax book value uses the MACRS 7-year accelerated depreciation schedule used by the IRS for commercial laundry equipment. Both recalculate instantly when you change the condition selector.' },
      { q: 'How do I identify a commercial laundry machine I don\'t recognize?', a: 'Snap a photo of the machine\'s serial number sticker (usually on the back or side panel). Equipment Vault\'s AI vision system reads the serial number, model number, and brand, then performs deep analysis to decode manufacture date, specs, lifecycle data, and common failure points — even for models outside the verified catalog.' },
      { q: 'How does commercial laundry equipment depreciation work?', a: 'Commercial laundry equipment follows an accelerated-then-linear depreciation curve. Equipment loses value faster in early years (approximately 15% per year for the first 55% of useful life) then slows to about 8% per year. The salvage floor is 12% of new price — even a very old machine retains some value for parts and scrap. Speed Queen and Dexter hold value better than economy brands due to higher demand in the secondary market.' }
    ]
  },

  '/marketplace': {
    title: 'Laundromat Marketplace - Equipment, Parts & Supplies',
    description: 'Buy & sell laundromat equipment, parts & supplies. New & used washers, dryers, folding tables & more. 5-15% cash back on purchases.',
    keywords: [
      'laundromat equipment marketplace',
      'used laundry equipment',
      'commercial washers for sale',
      'laundromat parts',
      'laundry supplies',
      'coin laundry equipment',
      'washer dryer marketplace'
    ],
    focusKeyphrases: [
      'laundromat equipment marketplace',
      'used laundry equipment for sale',
      'commercial washers for sale',
      'laundromat parts supplier',
      'laundry business supplies'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Equipment%20Marketplace&sub=New%20%26%20Used%20Commercial%20Washers%2C%20Dryers%20%26%20Parts&badge=5-15%25%20Cash%20Back',
    ogType: 'website',
    schema: ['ItemList', 'Store', 'OfferCatalog', 'FAQPage'],
    canonicalPath: '/marketplace',
    priority: 0.85,
    changefreq: 'daily',
    primaryQuestion: 'Where can I buy commercial laundry equipment?',
    directAnswer: 'WashBizHub\'s equipment marketplace connects buyers with vendors for new and used commercial laundry equipment including Speed Queen, Dexter, Huebsch, and more. Get quotes from multiple suppliers.',
    faqs: [
      { q: 'Should I buy new or used laundromat equipment?', a: 'New equipment costs $3,000-$12,000 per machine with 2-3 year warranties and 15-20 year lifespans. Used equipment runs 40-60% less but carries higher maintenance risk. For a new laundromat build, most operators choose new equipment; for retooling, quality used machines from reputable dealers can save $50,000-$100,000.' },
      { q: 'What equipment do I need to start a laundromat?', a: 'Essential equipment: washers (mix of 20lb, 40lb, 60lb capacities), dryers (30lb and 50lb stacks), folding tables, laundry carts, change machines or card systems, security cameras, and signage. A 2,000 sq ft store typically needs 20-30 washers and 20-30 dryers.' }
    ]
  },

  '/superstore': {
    title: 'Laundromat Superstore - Shop Equipment & Supplies Online',
    description: 'Shop commercial washers, dryers, folding tables, carts & supplies. Free shipping on orders over $500. Trusted by 80,000+ laundromat professionals.',
    keywords: [
      'laundromat superstore',
      'commercial laundry equipment',
      'laundromat supplies store',
      'coin laundry products',
      'washer dryer shop',
      'laundry equipment online',
      'laundromat accessories'
    ],
    focusKeyphrases: [
      'laundromat superstore',
      'commercial laundry equipment store',
      'laundromat supplies online',
      'coin laundry equipment shop',
      'laundry business supplies store'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Superstore&sub=Commercial%20Washers%2C%20Dryers%2C%20Supplies%20%26%20Accessories&badge=Free%20Shipping%20%24500%2B',
    ogType: 'website',
    schema: ['Store', 'Product', 'OfferCatalog', 'FAQPage'],
    canonicalPath: '/superstore',
    priority: 0.85,
    changefreq: 'daily',
    primaryQuestion: 'Where can I shop for laundromat supplies online?',
    directAnswer: 'The WashBizHub Superstore offers commercial washers, dryers, folding tables, carts, cleaning supplies, and accessories from top brands. Free shipping on orders over $500, trusted by 80,000+ laundromat professionals.',
    faqs: [
      { q: 'What laundromat supplies do I need to stock?', a: 'Essential supplies: laundry bags, folding tables, rolling carts, cleaning chemicals (bleach, detergent for wash-and-fold), vending products (soap, fabric softener), trash bags, lint screens, and maintenance tools. Monthly supply costs average $200-$500 for a mid-size store.' },
      { q: 'Do laundromat owners get wholesale pricing?', a: 'Yes, WashBizHub Superstore offers volume discounts for verified laundromat owners. Bulk orders of 10+ units receive 5-15% off retail, plus cash back rewards on qualifying purchases.' }
    ]
  },

  '/vendors': {
    title: 'Laundromat Vendors Directory - Trusted Industry Partners',
    description: 'Find verified laundromat vendors, distributors & service providers. Equipment dealers, repair services, financing & more. Read reviews.',
    keywords: [
      'laundromat vendors',
      'laundry equipment distributors',
      'coin laundry suppliers',
      'laundromat service providers',
      'laundry equipment dealers',
      'laundromat parts vendors',
      'commercial laundry suppliers'
    ],
    focusKeyphrases: [
      'laundromat vendors',
      'laundry equipment distributors',
      'coin laundry suppliers',
      'laundromat service providers',
      'laundry equipment dealers near me'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Vendor%20Directory&sub=Verified%20Equipment%20Dealers%2C%20Service%20Providers%20%26%20Suppliers&badge=Read%20Reviews',
    ogType: 'website',
    schema: ['ItemList', 'Organization', 'LocalBusiness', 'FAQPage'],
    canonicalPath: '/vendors',
    priority: 0.8,
    changefreq: 'weekly',
    primaryQuestion: 'How do I find a reputable laundromat equipment dealer?',
    directAnswer: 'WashBizHub\'s vendor directory lists verified laundromat equipment dealers, distributors, and service providers with owner reviews and ratings. Find authorized Speed Queen, Dexter, and Continental Girbau dealers in your area.',
    faqs: [
      { q: 'Should I buy equipment from an authorized dealer?', a: 'Yes, buying from authorized dealers ensures factory warranties, access to genuine parts, installation support, and technical training. Unauthorized purchases may void manufacturer warranties and leave you without service support when machines need repair.' },
      { q: 'What should I look for in a laundromat equipment dealer?', a: 'Key factors: authorized brand certifications, years in business, installation capabilities, ongoing service/maintenance contracts, financing options, references from other laundromat owners, and response time for emergency repairs (ideally under 24 hours).' }
    ]
  },

  '/design-studio': {
    title: 'Laundromat Design Studio - 2D Floor Plan Builder',
    description: 'Design your perfect laundromat layout with our free 2D studio. Drag-and-drop equipment, calculate costs & get AI optimization tips.',
    keywords: [
      'laundromat design studio',
      'laundry floor plan',
      'coin laundry layout',
      'laundromat floor plan software',
      'laundry business design',
      'laundromat layout builder',
      'washateria design tool'
    ],
    focusKeyphrases: [
      'laundromat design studio',
      'laundry floor plan builder',
      'coin laundry layout tool',
      'laundromat design software',
      'laundry business floor plan'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Design%20Studio&sub=Drag-and-Drop%20Floor%20Plan%20Builder%20with%20AI%20Optimization&badge=Free%20Tool',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/design-studio',
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'How do I design a laundromat layout?',
    directAnswer: 'Use WashBizHub\'s Design Studio to create optimal laundromat layouts. Drag-and-drop equipment placement, optimize customer flow, and export professional floor plans for contractors.',
    faqs: [
      { q: 'What is the ideal laundromat layout?', a: 'The best layouts follow a U-shape or L-shape flow: entrance → washers along walls → folding tables in center → dryers opposite washers → exit past vending/seating. Allow 36" minimum aisles, place large-capacity machines at the back, and keep wash-and-fold near the front counter.' },
      { q: 'How many square feet per machine in a laundromat?', a: 'Budget 50-80 sq ft per machine (washer or dryer) including aisle space. A 2,000 sq ft store fits 20-25 washers and 20-25 dryers. Premium layouts with lounge areas may use 80-100 sq ft per machine for a more comfortable customer experience.' }
    ]
  },

  '/book': {
    title: 'The Laundromat Bible - Complete Business Guide — WashBizHub',
    description: 'The ultimate guide to laundromat ownership. 3 generations of expertise covering startup, operations, marketing & growth. Order your copy today!',
    keywords: [
      'laundromat bible',
      'laundromat business book',
      'coin laundry guide',
      'laundry business book',
      'laundromat ownership guide',
      'how to start a laundromat',
      'laundromat success book'
    ],
    focusKeyphrases: [
      'The Laundromat Bible',
      'laundromat business book',
      'laundry business guide',
      'how to start a laundromat book',
      'laundromat ownership manual'
    ],
    ogImage: '/api/og-image?title=The%20Laundromat%20Bible&sub=Complete%20Business%20Guide%20%7C%203%20Generations%20of%20Expertise&badge=Order%20Now',
    ogType: 'product',
    schema: ['Book', 'Product', 'CreativeWork', 'FAQPage'],
    canonicalPath: '/book',
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'What is the best book about starting a laundromat?',
    directAnswer: 'The Laundromat Doctrine by Nick Kremers covers everything from site selection to operations, drawing on 3 generations of Arkansas laundromat family experience. It includes the C.L.E.A.N. methodology for location analysis, equipment intelligence, lease negotiation, and the TAKE→LEARN→EXPERIMENT→COMBINE→APPLY framework.',
    faqs: [
      { q: 'What topics does The Laundromat Doctrine cover?', a: 'The book covers: site selection using the C.L.E.A.N. methodology, lease negotiation and protection strategies, equipment selection (Dexter vs Speed Queen vs Continental Girbau), financial projections, marketing and customer retention, operations management, scaling to multiple locations, and exit strategy planning.' },
      { q: 'Who wrote The Laundromat Doctrine?', a: 'Nick Kremers, a 3rd-generation laundromat professional and founder of WashBizHub. His grandfather Jerry ran Speed Queen routes through Arkansas, his father Guy operated Kremers Laundry Equipment Company, and Nick grew up in the back of a service truck. After a hemorrhagic stroke at 36, he rebuilt to 90%+ function and channeled that discipline into building WashBizHub and writing the Doctrine.' }
    ]
  },

  '/forum': {
    title: 'Laundromat Forum — Owner Community — WashBizHub',
    description: 'Join the largest laundromat owner community. Ask questions, share experiences & connect with industry veterans. Free to join.',
    keywords: [
      'laundromat forum',
      'laundry business community',
      'coin laundry forum',
      'laundromat owner network',
      'laundry industry forum',
      'laundromat discussion',
      'washateria community'
    ],
    focusKeyphrases: [
      'laundromat forum',
      'laundry owner community',
      'coin laundry discussion forum',
      'laundromat owner network',
      'laundry business questions'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Owner%20Forum&sub=78%2C000%2B%20Members%20%7C%20Expert%20Advice%20%7C%20Industry%20Networking&badge=Free%20to%20Join',
    ogType: 'website',
    schema: ['DiscussionForumPosting', 'CollectionPage', 'FAQPage'],
    canonicalPath: '/forum',
    priority: 0.85,
    changefreq: 'daily',
    primaryQuestion: 'Where can I connect with other laundromat owners?',
    directAnswer: 'WashBizHub\'s forum connects you with 80,000+ laundromat owners and operators. Get advice on equipment, locations, operations, and investments from experienced industry professionals.',
    faqs: [
      { q: 'What topics are discussed in the laundromat forum?', a: 'Popular topics include: equipment recommendations and reviews, location analysis and site selection, financing and deal structure advice, utility cost optimization, wash-and-fold pricing strategies, employee management, marketing tactics, and buy/sell opportunities.' },
      { q: 'Is the WashBizHub forum free?', a: 'Yes, forum access is completely free. Create an account and immediately start posting questions, sharing experiences, and connecting with other laundromat owners, technicians, and investors.' }
    ]
  },

  '/laundromat-equipment-comparison': {
    title: "Speed Queen vs Dexter vs Continental: 3rd-Gen Owner's Pick (2026)",
    description: "Honest comparison from a 3rd-gen laundromat pro — no manufacturer kickbacks. G-force, warranty, real 2026 prices ($5.5K–$18K), 10-yr utility cost.",
    keywords: [
      'laundromat equipment comparison',
      'Dexter vs Speed Queen',
      'commercial washer comparison',
      'best commercial laundry equipment',
      'Continental Girbau vs Dexter',
      'commercial dryer comparison 2026',
      'laundromat washer brands'
    ],
    focusKeyphrases: [
      'laundromat equipment comparison',
      'Dexter vs Speed Queen',
      'best commercial laundry equipment 2026',
      'commercial washer comparison'
    ],
    ogImage: '/api/og-image?title=Dexter%20vs%20Speed%20Queen%202026&sub=Side-by-Side%20Equipment%20Comparison%20%7C%20Specs%2C%20Pricing%20%26%20Reviews&badge=Expert%20Analysis',
    ogType: 'article',
    schema: ['FAQPage', 'Article'],
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Equipment', url: '/equipment' },
      { name: 'Equipment Comparison', url: '/laundromat-equipment-comparison' }
    ],
    canonicalPath: '/laundromat-equipment-comparison',
    priority: 0.9,
    changefreq: 'monthly',
    primaryQuestion: 'What is the best commercial laundry equipment brand for a laundromat?',
    directAnswer: 'The top three commercial laundry equipment brands are Speed Queen (best reliability), Dexter (best technology and G-force), and Continental Girbau (best value). Speed Queen dominates with 50%+ market share, while Dexter leads in extract speed at 400 G-force.',
    faqs: [
      { q: 'Dexter vs Speed Queen — which is better for a new laundromat?', a: 'Speed Queen offers proven reliability with lower maintenance costs, while Dexter provides superior extract speed (400 G-force vs 200) and more advanced payment technology. Most new laundromat builds choose Dexter for performance; existing operators often prefer Speed Queen for simplicity.' },
      { q: 'How much does commercial laundry equipment cost?', a: 'A commercial washer costs $3,000-$12,000 depending on capacity (20-80 lb). Commercial dryers run $2,500-$8,000. A full laundromat equipment package for a 2,000 sq ft store typically costs $150,000-$250,000 through authorized distributors like AAdvantage.' },
      { q: 'What G-force should I look for in a commercial washer?', a: 'Higher G-force means faster water extraction and shorter dry times. Dexter leads at 350-400 G-force, Continental Girbau offers 300-350, and Speed Queen provides 200. Higher G-force reduces utility costs by 15-25% through shorter dryer cycles.' },
      { q: 'Which laundromat equipment brand has the best warranty?', a: 'Speed Queen offers the longest standard warranty at 3 years parts and labor on most commercial models. Dexter provides 2-3 years depending on the model line. Continental Girbau offers 2 years standard with extended warranty options available.' }
    ]
  },

  '/laundromat-startup-cost-calculator': {
    title: 'Laundromat Startup Cost Calculator (2026)',
    description: 'Calculate exact startup costs for a new laundromat. Equipment, build-out, permits, deposits & working capital by store size. Free interactive tool.',
    keywords: [
      'laundromat startup costs',
      'how much to open a laundromat',
      'laundromat build out cost',
      'laundromat equipment cost',
      'coin laundry startup cost',
      'laundromat opening budget',
      'how much does a laundromat cost'
    ],
    focusKeyphrases: [
      'laundromat startup costs',
      'how much to open a laundromat',
      'laundromat startup cost calculator',
      'cost to open a laundromat 2026'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Startup%20Cost%20Calculator&sub=Full%20Budget%20Breakdown%20by%20Store%20Size%20%7C%202026%20Data&badge=Free%20Tool',
    ogType: 'website',
    schema: ['FAQPage', 'WebApplication'],
    canonicalPath: '/laundromat-startup-cost-calculator',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Calculators', url: '/calculators' },
      { name: 'Startup Cost Calculator', url: '/laundromat-startup-cost-calculator' }
    ],
    priority: 0.9,
    changefreq: 'monthly',
    primaryQuestion: 'How much does it cost to open a laundromat in 2026?',
    directAnswer: 'Opening a new laundromat costs $200,000-$1,000,000+ depending on size and location. A 1,500 sq ft store starts around $200,000; a 3,000 sq ft mid-size store runs $350,000-$500,000; and a 5,000+ sq ft premium build costs $600,000-$1M+. Equipment is 40-60% of total cost.',
    faqs: [
      { q: 'What are the biggest costs when opening a laundromat?', a: 'The three largest costs are: (1) Commercial laundry equipment at 40-60% of total budget ($150,000-$400,000), (2) Build-out and renovation at 20-30% ($50,000-$200,000 for plumbing, electrical, flooring, and HVAC), and (3) Security deposit and first/last month rent ($10,000-$50,000).' },
      { q: 'Can I open a laundromat for under $200,000?', a: 'Yes, by purchasing an existing laundromat or leasing used equipment. A retool of an existing location with used equipment can cost $100,000-$150,000. However, new builds with new equipment in a leased space typically start at $200,000 for a small 1,500 sq ft store.' },
      { q: 'How long does it take for a laundromat to break even?', a: 'Most new laundromats break even within 2-4 years. Well-located stores with strong demographics can break even in 18-24 months. Use the WashBizHub ROI Calculator alongside this startup cost tool to model your specific break-even timeline.' }
    ]
  },

  '/jobs': {
    title: 'Laundromat Jobs — Technician, Attendant & Manager Positions',
    description: 'Browse laundromat industry job listings. Find technician, attendant, manager, and route driver positions posted by the WashBizHub-member WashBizHub community.',
    keywords: [
      'laundromat jobs',
      'laundromat technician jobs',
      'laundromat attendant jobs',
      'laundromat manager jobs',
      'laundry industry employment',
      'coin laundry hiring'
    ],
    focusKeyphrases: [
      'laundromat jobs',
      'laundromat technician jobs near me',
      'laundromat attendant hiring'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Jobs%20Board&sub=Technician%2C%20Attendant%20%26%20Manager%20Positions%20Nationwide&badge=Post%20Free',
    ogType: 'website',
    schema: ['CollectionPage', 'FAQPage'],
    canonicalPath: '/jobs',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Community', url: '/community' },
      { name: 'Jobs Board', url: '/jobs' }
    ],
    priority: 0.8,
    changefreq: 'daily',
    primaryQuestion: 'Where can I find laundromat technician jobs?',
    directAnswer: 'WashBizHub\'s Jobs Board connects qualified technicians, attendants, and managers with laundromat owners across the US. Browse positions posted by the WashBizHub community and apply directly.',
    faqs: [
      { q: 'How much do laundromat technicians make?', a: 'Laundromat service technicians earn $45,000-$75,000/year depending on experience and location. Certified technicians with Speed Queen or Dexter training command premium rates of $35-$55/hour. Route technicians servicing multiple locations can earn $80,000+.' },
      { q: 'What qualifications do laundromat attendants need?', a: 'Most laundromat attendant positions require no formal education — just reliability, customer service skills, and basic equipment monitoring ability. Wash-and-fold attendants need experience handling garments. Management positions benefit from business or hospitality backgrounds.' }
    ]
  },

  '/community': {
    title: 'WashBizHub Community — 80,000+ Laundromat Professionals',
    description: 'Join 80,000+ laundromat owners, technicians & investors. Forums, jobs board, store showcase, group deals, and industry events. Free to join.',
    keywords: [
      'laundromat community',
      'laundromat owners group',
      'laundry industry network',
      'coin laundry community',
      'laundromat professionals'
    ],
    focusKeyphrases: [
      'laundromat community',
      'laundromat owners group',
      'laundry industry network'
    ],
    ogImage: '/api/og-image?title=WashBizHub%20Community&sub=78%2C000%2B%20Laundromat%20Professionals%20%7C%20Forums%2C%20Jobs%20%26%20Events&badge=Join%20Free',
    ogType: 'website',
    schema: ['CollectionPage', 'FAQPage'],
    canonicalPath: '/community',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Community', url: '/community' }
    ],
    priority: 0.8,
    changefreq: 'daily',
    primaryQuestion: 'What is the largest laundromat owner community?',
    directAnswer: 'WashBizHub hosts the largest online laundromat community with over 80,000+ members including owners, operators, technicians, and investors. The community provides peer support, industry news, job listings, and group equipment deals.',
    faqs: [
      { q: 'What benefits do WashBizHub community members get?', a: 'Members get access to: discussion forums with expert advice, a jobs board, store showcase gallery, group equipment purchasing deals, industry event announcements, curated Facebook community highlights, and direct messaging with other owners and technicians.' },
      { q: 'How do I join the WashBizHub community?', a: 'Create a free WashBizHub account to access all community features including forums, jobs board, store showcase, and member networking. No subscription required for community participation.' }
    ]
  },

  '/roi-calculator': {
    title: 'Laundromat ROI Calculator — Investment Returns',
    description: 'Free laundromat ROI calculator. Estimate returns, break-even period & cash flow. Make informed investment decisions with accurate projections.',
    keywords: [
      'laundromat ROI calculator',
      'laundry investment calculator',
      'coin laundry return calculator',
      'laundromat profit calculator',
      'laundry business ROI',
      'laundromat investment returns',
      'coin laundry profit estimator'
    ],
    focusKeyphrases: [
      'laundromat ROI calculator',
      'laundry investment ROI',
      'coin laundry return calculator',
      'laundromat profit calculator',
      'laundry business investment returns'
    ],
    ogImage: '/api/og-image?title=Laundromat%20ROI%20Calculator&sub=Estimate%20Returns%2C%20Break-Even%20%26%20Cash-on-Cash%20Analysis&badge=Free%20Tool',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/roi-calculator',
    priority: 0.85,
    changefreq: 'monthly',
    primaryQuestion: 'What is the average ROI on a laundromat?',
    directAnswer: 'Laundromats typically generate 20-35% annual ROI with a 3-5 year payback period. Cash-on-cash returns average 15-25% for well-run operations.',
    faqs: [
      { q: 'Is a laundromat a good investment?', a: 'Yes, laundromats are considered excellent investments with 20-35% average ROI, recession resistance, and predictable cash flows. They offer semi-passive income with proper systems.' },
      { q: 'How long to recoup laundromat investment?', a: 'Most laundromat investments have a 3-5 year payback period, though well-located, efficiently-run operations can achieve payback in 2-3 years.' }
    ]
  },

  '/valuation-calculator': {
    title: 'Laundromat Valuation Calculator - Know Your Business Worth',
    description: 'Get an accurate laundromat valuation estimate. Based on revenue multiples, EBITDA & comparable sales. Free instant calculation.',
    keywords: [
      'laundromat valuation calculator',
      'laundry business value',
      'coin laundry valuation',
      'laundromat worth calculator',
      'laundry business appraisal',
      'laundromat sale price calculator',
      'coin laundry value estimator'
    ],
    focusKeyphrases: [
      'laundromat valuation calculator',
      'laundry business valuation',
      'coin laundry value estimator',
      'laundromat worth calculator',
      'laundry business appraisal tool'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Valuation%20Calculator&sub=SDE%20%26%20EBITDA%20Multiples%20%7C%20Instant%20Business%20Appraisal&badge=Free%20Tool',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/valuation-calculator',
    priority: 0.85,
    changefreq: 'monthly',
    primaryQuestion: 'How much is my laundromat worth?',
    directAnswer: 'Laundromats typically sell for 3.16x-4.25x SDE (Seller\'s Discretionary Earnings) or 3.44x-4.85x EBITDA. Use our free calculator to get an instant valuation based on your financials.',
    faqs: [
      { q: 'What multiple do laundromats sell for?', a: 'Laundromats typically sell for 3.5x-5x net operating income, or 3.16x-4.25x SDE. Premium locations with newer equipment can command higher multiples.' },
      { q: 'What is SDE for a laundromat?', a: 'Seller\'s Discretionary Earnings (SDE) is net profit plus owner\'s salary, benefits, and discretionary expenses. It represents the true economic benefit to an owner-operator.' }
    ]
  },

  '/loan-calculator': {
    title: 'Laundromat Loan Calculator - Estimate Monthly Payments',
    description: 'Calculate laundromat loan payments, interest & amortization. Compare SBA loans, equipment financing & commercial mortgages. Free tool.',
    keywords: [
      'laundromat loan calculator',
      'laundry equipment loan calculator',
      'SBA loan calculator',
      'commercial laundry financing',
      'laundromat mortgage calculator',
      'equipment financing calculator',
      'laundry business loan payment'
    ],
    focusKeyphrases: [
      'laundromat loan calculator',
      'laundry equipment financing calculator',
      'SBA loan payment calculator',
      'commercial laundry loan estimator',
      'laundromat financing calculator'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Loan%20Calculator&sub=SBA%2C%20Equipment%20%26%20Commercial%20Mortgage%20Payment%20Estimator&badge=Free%20Tool',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/loan-calculator',
    priority: 0.85,
    changefreq: 'monthly',
    primaryQuestion: 'How do I finance a laundromat purchase?',
    directAnswer: 'Laundromats can be financed through SBA 7(a) loans (10-25 year terms), equipment financing (same-day approval), or commercial mortgages (up to 80% LTV). Use our calculator to compare options.',
    faqs: [
      { q: 'What is the interest rate on a laundromat loan?', a: 'SBA loans run prime + 2-3% (currently 8-10%), equipment financing averages 6-12% depending on credit, and commercial mortgages range 6-9%. Rates vary by lender, credit score, down payment, and loan term length.' },
      { q: 'How long are laundromat loan terms?', a: 'SBA 7(a) loans offer 10-25 year terms (longest available), equipment financing runs 3-7 years, and commercial mortgages typically offer 15-25 year amortization with 5-10 year balloon payments.' }
    ]
  },

  '/about': {
    title: 'About WashBizHub - The #1 Laundromat Resource Platform',
    description: 'Learn about WashBizHub, the team behind the #1 laundromat platform. Our mission, values & commitment to the laundry industry.',
    keywords: [
      'about washbizhub',
      'laundromat platform',
      'laundry industry leaders',
      'washbizhub team',
      'laundromat resource company',
      'laundry business platform',
      'washbizhub mission'
    ],
    focusKeyphrases: [
      'about WashBizHub',
      'WashBizHub team',
      'laundromat resource platform',
      'laundry industry company',
      'WashBizHub mission'
    ],
    ogImage: '/api/og-image?title=About%20WashBizHub&sub=The%20%231%20Laundromat%20Resource%20Platform%20%7C%20Founded%20by%20Nick%20Kremers&badge=Our%20Story',
    ogType: 'website',
    schema: ['Organization', 'AboutPage', 'FAQPage'],
    canonicalPath: '/about',
    priority: 0.7,
    changefreq: 'monthly',
    primaryQuestion: 'Who created WashBizHub?',
    directAnswer: 'WashBizHub was founded by Nick Kremers, a 3rd-generation laundromat professional whose family built a legacy in Arkansas laundromats. After a hemorrhagic stroke at 36 left him in a wheelchair for 2.5 years, Nick rebuilt to 90%+ function and channeled that discipline into building the platform. WashBizHub now serves 80,000+ professionals.',
    faqs: [
      { q: 'What does WashBizHub do?', a: 'WashBizHub is the #1 laundromat business intelligence platform offering CLEANBI location scoring, AI-powered consulting, 80+ financial calculators, equipment marketplace, industry courses, a WashBizHub community, and the Service Guy AI diagnostic tool.' },
      { q: 'Is WashBizHub legitimate?', a: 'Yes, WashBizHub is founded by Nick Kremers with 3 generations of laundromat industry experience. The platform serves 80,000+ professionals, partners with major equipment brands like Dexter and AAdvantage Laundry Systems, and is recognized across the laundromat industry.' }
    ]
  },

  '/privacy': {
    title: 'Privacy Policy — WashBizHub',
    description: 'WashBizHub privacy policy. Learn how we collect, use and protect your personal information.',
    keywords: ['privacy policy', 'data protection', 'washbizhub privacy'],
    focusKeyphrases: ['WashBizHub privacy policy'],
    ogImage: '/og-image.png',
    ogType: 'website',
    schema: ['WebPage'],
    noIndex: false,
    priority: 0.4,
    changefreq: 'monthly'
  },

  '/terms': {
    title: 'Terms of Service — WashBizHub',
    description: 'WashBizHub terms of service. Read our terms and conditions for using the platform.',
    keywords: ['terms of service', 'user agreement', 'washbizhub terms'],
    focusKeyphrases: ['WashBizHub terms of service'],
    ogImage: '/og-image.png',
    ogType: 'website',
    schema: ['WebPage'],
    noIndex: false,
    priority: 0.4,
    changefreq: 'monthly'
  },

  '/distributor-locator': {
    title: 'Laundromat Equipment Distributor Locator — WashBizHub',
    description: 'Find laundromat equipment distributors near you. Speed Queen, Dexter, Maytag & more. Contact dealers directly for quotes.',
    keywords: [
      'laundromat equipment distributor',
      'Speed Queen dealer',
      'Dexter distributor',
      'commercial laundry dealer',
      'washer dryer distributor',
      'laundry equipment dealer locator'
    ],
    focusKeyphrases: [
      'laundromat equipment distributor',
      'Speed Queen dealer near me',
      'Dexter distributor locator',
      'commercial laundry equipment dealer',
      'washer dryer distributor finder'
    ],
    ogImage: '/api/og-image?title=Equipment%20Distributor%20Locator&sub=Find%20Authorized%20Speed%20Queen%2C%20Dexter%20%26%20Maytag%20Dealers&badge=Get%20Quotes',
    ogType: 'website',
    schema: ['ItemList', 'LocalBusiness', 'FAQPage'],
    canonicalPath: '/distributor-locator',
    priority: 0.8,
    changefreq: 'weekly',
    primaryQuestion: 'How do I find a laundromat equipment distributor near me?',
    directAnswer: 'WashBizHub\'s distributor locator maps authorized dealers for Speed Queen, Dexter, Maytag, Continental Girbau, and Huebsch across the US. Contact dealers directly for quotes, installation, and service contracts.',
    faqs: [
      { q: 'What is the difference between a distributor and a dealer?', a: 'Distributors buy directly from manufacturers and sell to dealers or large operators. Dealers are local, authorized resellers who handle sales, installation, and service. For a single-store laundromat, work with an authorized dealer who provides local installation and ongoing support.' },
      { q: 'Can I buy laundromat equipment directly from the manufacturer?', a: 'Most commercial laundry manufacturers (Speed Queen, Dexter, Continental) sell exclusively through authorized distributor networks. This ensures proper installation, warranty coverage, and local technical support. Contact a dealer through WashBizHub\'s locator for the best experience.' }
    ]
  },

  '/equipment-financing': {
    title: 'Laundromat Equipment Financing - Low Rates & Fast Approval',
    description: 'Finance your laundromat equipment with competitive rates. $0 down options available. Apply online & get approved in 24 hours.',
    keywords: [
      'laundromat equipment financing',
      'commercial washer financing',
      'laundry equipment lease',
      'coin laundry financing',
      'washer dryer financing',
      'equipment loans laundromat'
    ],
    focusKeyphrases: [
      'laundromat equipment financing',
      'commercial washer lease',
      'laundry equipment loans',
      'coin laundry equipment financing',
      'washer dryer financing options'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Equipment%20Financing&sub=%240%20Down%20Options%20%7C%20Fast%20Approval%20%7C%20Competitive%20Rates&badge=Apply%20Online',
    ogType: 'website',
    schema: ['FinancialProduct', 'Service', 'FAQPage'],
    canonicalPath: '/equipment-financing',
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'Can I finance laundromat equipment with no money down?',
    directAnswer: 'Yes, several lenders offer $0 down equipment financing for qualified laundromat buyers. Typical terms: 3-7 year repayment, 6-12% APR, and same-day approval for equipment purchases up to $500,000. Compare options on WashBizHub.',
    faqs: [
      { q: 'Should I lease or buy laundromat equipment?', a: 'Buying builds equity and is cheaper long-term — ideal for permanent locations with strong leases. Leasing preserves cash and offers flexibility — better for new operators testing a market. Most established operators buy; startups often lease their first 1-2 years then purchase.' },
      { q: 'What documents do I need for equipment financing?', a: 'Standard requirements: business tax returns (2 years), personal financial statement, equipment quote from authorized dealer, business plan (for startups), and proof of business location (lease agreement). Approval times range from same-day to 2 weeks depending on loan size.' },
      { q: 'Can I finance used laundromat equipment?', a: 'Yes, many lenders finance used commercial laundry equipment up to 10 years old. Rates are typically 1-3% higher than new equipment financing. The equipment must be in good working condition and purchased from a reputable dealer.' }
    ]
  },

  '/consultation': {
    title: 'Laundromat Consulting — Expert Business Guidance',
    description: 'Get personalized laundromat consulting from industry experts. Site selection, operations, growth strategies & more. Book your session today.',
    keywords: [
      'laundromat consulting',
      'laundry business consultant',
      'coin laundry expert',
      'laundromat advisor',
      'laundry business coaching',
      'laundromat startup consulting'
    ],
    focusKeyphrases: [
      'laundromat consulting',
      'laundry business consultant',
      'coin laundry expert advice',
      'laundromat startup consultant',
      'laundry business coaching'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Consulting&sub=Expert%20Business%20Guidance%20from%20Industry%20Veterans&badge=Book%20a%20Session',
    ogType: 'website',
    schema: ['Service', 'ProfessionalService', 'FAQPage'],
    canonicalPath: '/consultation',
    priority: 0.8,
    changefreq: 'weekly',
    primaryQuestion: 'Should I hire a laundromat consultant?',
    directAnswer: 'A laundromat consultant saves first-time buyers $50,000-$200,000 in avoidable mistakes — from overpaying for a location to choosing the wrong equipment mix. WashBizHub offers consultations starting with a free quick call up to comprehensive VIP annual packages.',
    faqs: [
      { q: 'What does a laundromat consultant help with?', a: 'Expert consultants help with: site selection and demographic analysis, equipment selection and layout optimization, lease negotiation, financial modeling, competitive positioning, marketing strategy, and operational systems — saving months of trial-and-error for new owners.' },
      { q: 'How much does laundromat consulting cost?', a: 'WashBizHub offers 4 tiers: Quick Call (15 min, free for members), Strategy Session ($299, 60 min deep-dive), VIP Annual ($2,499/year, unlimited access), and Enterprise Retainer (custom pricing). All sessions are with industry veterans who have 30+ years experience.' }
    ]
  },

  '/locator': {
    title: 'Laundromat Locator - Find Laundromats Near You — WashBizHub',
    description: 'Find laundromats near you with our interactive map. Search by location, amenities & hours. Read reviews & get directions.',
    keywords: [
      'laundromat locator',
      'laundromat near me',
      'coin laundry finder',
      'laundry near me',
      'washateria locator',
      'laundromat map',
      'find laundromat'
    ],
    focusKeyphrases: [
      'laundromat locator',
      'laundromat near me',
      'find laundromat',
      'coin laundry finder',
      'laundry near me map'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Locator&sub=Find%20Laundromats%20Near%20You%20%7C%20Interactive%20Map%20%26%20Reviews&badge=Search%20Free',
    ogType: 'website',
    schema: ['LocalBusiness', 'ItemList', 'SearchResultsPage', 'FAQPage'],
    canonicalPath: '/locator',
    priority: 0.85,
    changefreq: 'daily',
    primaryQuestion: 'How do I find a laundromat near me?',
    directAnswer: 'WashBizHub\'s Laundromat Locator maps 35,000+ US laundromat locations with hours, amenities, reviews, and directions. Search by city, zip code, or use your current location to find the nearest laundromat.',
    faqs: [
      { q: 'How many laundromats are in the US?', a: 'There are approximately 35,000 self-service laundromats in the United States, generating $5.9 billion in annual revenue. California, Texas, New York, and Florida have the highest concentrations of laundromats.' },
      { q: 'What amenities should I look for in a laundromat?', a: 'Key amenities: card payment systems (not just coin), large-capacity washers (40-80 lb), folding tables, free WiFi, seating area, vending machines, clean restrooms, adequate parking, and extended hours. Premium laundromats also offer wash-and-fold drop-off service.' }
    ]
  },

  '/equipment': {
    title: 'Commercial Laundry Equipment — Washers & Dryers',
    description: 'Browse commercial laundry equipment from top brands. Compare washers, dryers, extractors & accessories. Get quotes from authorized dealers.',
    keywords: [
      'commercial laundry equipment',
      'laundromat washers',
      'commercial dryers',
      'coin laundry equipment',
      'Speed Queen equipment',
      'Dexter laundry equipment',
      'laundromat machines'
    ],
    focusKeyphrases: [
      'commercial laundry equipment',
      'laundromat washers and dryers',
      'commercial washing machines',
      'laundromat equipment for sale'
    ],
    ogImage: '/api/og-image?title=Commercial%20Laundry%20Equipment&sub=Top%20Brands%20%7C%20Washers%2C%20Dryers%20%26%20Parts%20%7C%20Dealer%20Quotes&badge=Compare%20Now',
    ogType: 'website',
    schema: ['ItemList', 'Product', 'FAQPage'],
    canonicalPath: '/equipment',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Equipment', url: '/equipment' }
    ],
    priority: 0.9,
    changefreq: 'weekly',
    primaryQuestion: 'What commercial laundry equipment do I need for a laundromat?',
    directAnswer: 'A standard laundromat needs: front-load washers in multiple sizes (20lb, 40lb, 60lb), stack dryers (30lb, 50lb), folding tables, laundry carts, a payment system (card/coin), and water heating equipment. Budget $150,000-$400,000 for a 2,000-3,000 sq ft store.',
    faqs: [
      { q: 'What is the best commercial washer brand for a laundromat?', a: 'The top 3 brands are Speed Queen (best reliability, 50%+ market share), Dexter (best technology, 400 G-force extract), and Continental Girbau (best value). Choice depends on priorities: Speed Queen for simplicity, Dexter for performance, Continental for cost-effectiveness.' },
      { q: 'How long do commercial laundry machines last?', a: 'Commercial washers last 15-20 years with proper maintenance, while dryers last 18-25 years. Speed Queen and Dexter machines frequently exceed 20 years in service. Key to longevity: regular preventive maintenance, proper water treatment, and prompt repair of minor issues.' },
      { q: 'How many machines do I need for a laundromat?', a: 'Rule of thumb: 1 washer per 100-150 people in your trade area. A 2,000 sq ft store typically has 20-25 washers and 20-25 dryers. Mix sizes: 40% small (20lb), 35% medium (40lb), 25% large (60-80lb) to serve all customer needs.' }
    ]
  },

  '/equipment-wizard': {
    title: 'Laundromat Equipment Wizard — Build Your Perfect Machine Mix',
    description: 'AI-powered equipment configurator for laundromats. Input your store size, demographics & budget to get a custom washer/dryer mix recommendation.',
    keywords: [
      'laundromat equipment wizard',
      'equipment configurator',
      'washer dryer mix calculator',
      'laundromat machine planning',
      'commercial laundry equipment planning'
    ],
    focusKeyphrases: [
      'laundromat equipment wizard',
      'laundromat machine mix calculator',
      'equipment planning tool'
    ],
    ogImage: '/api/og-image?title=Equipment%20Wizard&sub=AI-Powered%20Machine%20Mix%20Recommendations%20for%20Your%20Store&badge=Free%20Tool',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/equipment-wizard',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Equipment', url: '/equipment' },
      { name: 'Equipment Wizard', url: '/equipment-wizard' }
    ],
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'How do I choose the right equipment mix for my laundromat?',
    directAnswer: 'Use WashBizHub\'s Equipment Wizard — input your store square footage, local demographics, and budget to get an AI-recommended washer/dryer mix with specific machine counts, sizes, and estimated revenue projections.',
    faqs: [
      { q: 'What ratio of washers to dryers should a laundromat have?', a: 'The industry standard is 1:1 washer-to-dryer ratio, though some operators run 1:1.25 (more dryers than washers) in humid climates where dry times are longer. Stack dryers maximize floor space — two 30lb dryers in one stack uses less floor space than a single 50lb dryer.' },
      { q: 'Should I get top-load or front-load washers?', a: 'Front-load washers are the industry standard for commercial laundromats: they use 40% less water, extract more moisture (reducing dry time), handle larger loads, and generate higher revenue per cycle. Top-loaders are only recommended for supplementary small-load capacity.' }
    ]
  },

  '/funding': {
    title: 'Laundromat Funding Hub — Compare Loans, Leases & Grants',
    description: 'Compare 15+ laundromat financing options side-by-side. SBA loans, equipment leases, merchant cash advances & startup grants. Get pre-qualified in minutes.',
    keywords: [
      'laundromat funding',
      'laundromat loans',
      'laundry business financing',
      'commercial laundry loans',
      'laundromat grants',
      'coin laundry financing options'
    ],
    focusKeyphrases: [
      'laundromat funding options',
      'laundromat business loans',
      'laundry financing comparison',
      'laundromat startup funding'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Funding%20Hub&sub=Compare%2015%2B%20Financing%20Options%20%7C%20SBA%2C%20Equipment%20%26%20Grants&badge=Get%20Pre-Qualified',
    ogType: 'website',
    schema: ['FinancialProduct', 'Service', 'FAQPage'],
    canonicalPath: '/funding',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Funding', url: '/funding' }
    ],
    priority: 0.9,
    changefreq: 'weekly',
    primaryQuestion: 'What are the best funding options for a laundromat?',
    directAnswer: 'The top laundromat funding options are: SBA 7(a) loans (lowest rates, longest terms), equipment financing ($0 down available), business lines of credit (flexible working capital), and seller financing (when buying an existing store). Compare 15+ lenders on WashBizHub.',
    faqs: [
      { q: 'Are there grants available for starting a laundromat?', a: 'Federal grants for laundromats are rare, but USDA Rural Development grants, SBA Community Advantage loans, and state-level small business grants may apply. Minority and women-owned business programs also offer funding. Check WashBizHub\'s Funding Hub for current programs.' },
      { q: 'Can I buy a laundromat with no money?', a: 'While $0 total out-of-pocket is rare, creative strategies include: seller financing with low down payment (10-15%), SBA loans with 10% down, partnering with an investor, or lease-to-own arrangements. Most realistic minimum: $20,000-$50,000 in personal capital.' }
    ]
  },

  '/funding-wizard': {
    title: 'Laundromat Funding Wizard — Find Your Lender',
    description: 'Answer 5 questions to match with the best laundromat lenders. SBA loans, equipment financing, or working capital — personalized in 60 seconds.',
    keywords: [
      'laundromat funding wizard',
      'laundromat loan matcher',
      'best laundromat lender',
      'laundry financing match',
      'laundromat loan pre-qualification'
    ],
    focusKeyphrases: [
      'laundromat funding wizard',
      'laundromat loan matching tool',
      'find laundromat lender'
    ],
    ogImage: '/api/og-image?title=Funding%20Wizard&sub=Get%20Matched%20with%20the%20Right%20Laundromat%20Lender%20in%2060%20Seconds&badge=Free%20Match',
    ogType: 'website',
    schema: ['SoftwareApplication', 'FAQPage'],
    canonicalPath: '/funding-wizard',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Funding', url: '/funding' },
      { name: 'Funding Wizard', url: '/funding-wizard' }
    ],
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'How do I find the right lender for my laundromat?',
    directAnswer: 'WashBizHub\'s Funding Wizard matches you with qualified lenders based on your credit score, loan amount, business stage, and preferred terms. Answer 5 questions to get personalized recommendations in 60 seconds.',
    faqs: [
      { q: 'How do I get pre-qualified for a laundromat loan?', a: 'Through WashBizHub\'s Funding Wizard: provide your credit score range, desired loan amount, business experience, and timeline. You\'ll receive matched lender recommendations with estimated rates and terms — no hard credit pull required for pre-qualification.' }
    ]
  },

  '/sba-readiness': {
    title: 'SBA Loan Readiness Quiz — Check Eligibility',
    description: 'Take the free SBA loan readiness assessment. Evaluate your credit, collateral, business plan & experience to see if you qualify for laundromat SBA financing.',
    keywords: [
      'SBA loan readiness',
      'SBA loan eligibility',
      'SBA loan requirements laundromat',
      'SBA loan qualification test',
      'laundromat SBA loan checklist'
    ],
    focusKeyphrases: [
      'SBA loan readiness quiz',
      'SBA loan eligibility checker',
      'laundromat SBA loan requirements'
    ],
    ogImage: '/api/og-image?title=SBA%20Loan%20Readiness%20Quiz&sub=Check%20Your%20Eligibility%20Before%20Applying%20%7C%20Free%20Assessment&badge=Take%20Quiz',
    ogType: 'website',
    schema: ['SoftwareApplication', 'FAQPage'],
    canonicalPath: '/sba-readiness',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Funding', url: '/funding' },
      { name: 'SBA Readiness', url: '/sba-readiness' }
    ],
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'Do I qualify for an SBA loan to buy a laundromat?',
    directAnswer: 'SBA loan qualification requires: 680+ credit score, 10-20% down payment, 2+ years business experience (preferred but not required), a solid business plan, and US citizenship or permanent residency. Take WashBizHub\'s free readiness quiz to evaluate your eligibility.',
    faqs: [
      { q: 'What credit score do I need for an SBA loan?', a: 'Most SBA lenders require a minimum 680 FICO score, though some Community Advantage lenders may consider 650+. A score of 720+ significantly improves your chances of approval and secures better interest rates.' },
      { q: 'Can I get an SBA loan with no business experience?', a: 'Yes, but it\'s harder. SBA lenders prefer 2+ years of relevant business experience. If you lack experience, strengthen your application with: a detailed business plan, industry training certificates, a mentor or advisor with laundromat experience, and a strong financial position.' }
    ]
  },

  '/on-premise-laundry': {
    title: 'On-Premise Laundry — Hotels, Hospitals & Housing',
    description: 'Commercial laundry solutions for hotels, hospitals, gyms & apartments. Equipment selection, installation & ROI analysis for on-premise operations.',
    keywords: [
      'on premise laundry',
      'hotel laundry equipment',
      'hospital laundry solutions',
      'multi-housing laundry',
      'commercial on-premise laundry',
      'apartment laundry equipment'
    ],
    focusKeyphrases: [
      'on-premise laundry solutions',
      'hotel laundry equipment',
      'commercial laundry for businesses',
      'multi-housing laundry systems'
    ],
    ogImage: '/api/og-image?title=On-Premise%20Laundry%20Solutions&sub=Hotels%20%7C%20Hospitals%20%7C%20Gyms%20%7C%20Multi-Housing&badge=Get%20a%20Quote',
    ogType: 'website',
    schema: ['Service', 'Product', 'FAQPage'],
    canonicalPath: '/on-premise-laundry',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Equipment', url: '/equipment' },
      { name: 'On-Premise Laundry', url: '/on-premise-laundry' }
    ],
    priority: 0.8,
    changefreq: 'monthly',
    primaryQuestion: 'What is on-premise laundry and who needs it?',
    directAnswer: 'On-premise laundry (OPL) means doing laundry in-house rather than outsourcing to a service. Hotels, hospitals, nursing homes, gyms, and multi-housing complexes save 30-50% on linen costs with OPL. Equipment investment starts at $50,000 for a basic setup.',
    faqs: [
      { q: 'Is on-premise laundry cheaper than outsourcing?', a: 'Yes, on-premise laundry typically saves 30-50% versus outsourced linen services. A hotel processing 500 lbs/day saves $40,000-$80,000 annually after equipment costs. Break-even is usually 12-18 months.' },
      { q: 'What equipment do I need for on-premise laundry?', a: 'Basic OPL setup: 1-2 washer-extractors (35-60 lb capacity), matching dryers, a flatwork ironer (for hotels), folding tables, and laundry carts. Commercial-grade equipment from Dexter, Continental, or Milnor is recommended for daily heavy use.' }
    ]
  },

  '/fast-cash-funding': {
    title: 'Fast Cash Funding for Laundromats — Same-Day Working Capital',
    description: 'Get fast working capital for your laundromat. Merchant cash advances, short-term loans & emergency funding. Apply online, funded in 24-48 hours.',
    keywords: [
      'fast cash laundromat',
      'laundromat emergency funding',
      'merchant cash advance laundromat',
      'quick laundromat loan',
      'same day business funding'
    ],
    focusKeyphrases: [
      'fast cash funding laundromat',
      'same day laundromat loan',
      'laundromat merchant cash advance'
    ],
    ogImage: '/api/og-image?title=Fast%20Cash%20Funding&sub=Same-Day%20Working%20Capital%20for%20Laundromats%20%7C%2024-48hr%20Funding&badge=Apply%20Now',
    ogType: 'website',
    schema: ['FinancialProduct', 'Service', 'FAQPage'],
    canonicalPath: '/fast-cash-funding',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Funding', url: '/funding' },
      { name: 'Fast Cash Funding', url: '/fast-cash-funding' }
    ],
    priority: 0.75,
    changefreq: 'monthly',
    primaryQuestion: 'How can I get emergency funding for my laundromat?',
    directAnswer: 'Merchant cash advances and short-term business loans provide emergency laundromat funding in 24-48 hours. Approval based on monthly revenue (not credit score). Amounts from $5,000-$500,000 with flexible daily/weekly repayment.',
    faqs: [
      { q: 'What is a merchant cash advance for a laundromat?', a: 'A merchant cash advance (MCA) provides a lump sum in exchange for a percentage of future card revenue. No fixed payments — repayment adjusts with your sales volume. Ideal for equipment repairs, renovations, or seasonal cash flow gaps. Factor rates typically run 1.2-1.5x.' },
      { q: 'Can I get a laundromat loan with bad credit?', a: 'Yes, merchant cash advances and revenue-based loans focus on monthly revenue rather than credit score. Laundromats generating $10,000+/month in card transactions typically qualify. Expect higher costs (factor rates 1.2-1.5x) compared to traditional loans.' }
    ]
  },

  '/cleanbi-map': {
    title: 'Laundromat Locator Map — Find & Score 35,000+ US Locations',
    description: 'Interactive laundromat finder powered by CLEANBI. Find any US laundromat, see its score, revenue estimate, competition & investment grade.',
    keywords: [
      'laundromat locator map',
      'find laundromat near me',
      'laundromat finder',
      'coin laundry near me',
      'laundromat map',
      'laundromat search',
      'CLEANBI map'
    ],
    focusKeyphrases: [
      'laundromat locator',
      'find laundromat near me',
      'laundromat finder map',
      'coin laundry near me',
      'laundromat map search'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Locator%20Map&sub=Find%20%26%20Score%2035%2C000%2B%20US%20Locations%20with%20CLEANBI&badge=Search%20Free',
    ogType: 'website',
    schema: ['WebApplication', 'SearchResultsPage', 'FAQPage'],
    canonicalPath: '/cleanbi-map',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Tools', url: '/calculators' },
      { name: 'Laundromat Locator', url: '/cleanbi-map' }
    ],
    priority: 1.0,
    changefreq: 'daily',
    primaryQuestion: 'How do I find laundromats near me with ratings?',
    directAnswer: 'WashBizHub\'s Laundromat Locator maps 35,000+ US laundromat locations with CLEANBI investment scores, revenue estimates, competition analysis, and demographic data. Click any pin to see a full location breakdown — completely free.',
    faqs: [
      { q: 'What is the CLEANBI Locator?', a: 'The CLEANBI Locator is an interactive map showing every laundromat in the US (35,000+ locations). Each pin reveals the location\'s CLEANBI investment grade, estimated revenue, nearby competition, demographics, and whether it\'s a potential acquisition opportunity.' },
      { q: 'Is the laundromat locator free to use?', a: 'Yes, the locator map is free to browse — pan any US city and click pins for basic location info. Full investment analysis (CLEANBI grade, competitor scoring, demographics, revenue projection) is $79 per address, or unlimited with WashBizHub Pro ($149/mo or $1,490/yr).' },
      { q: 'How accurate are the laundromat locations on the map?', a: 'Location data comes from Google Places combined with WashBizHub\'s proprietary database of 35,000+ verified US laundromats. New locations are added automatically and verified by the community. If you spot a missing or closed location, you can submit a correction.' }
    ]
  },

  '/my-laundromat': {
    title: 'My Laundromat Dashboard — Owner Intelligence Platform',
    description: 'Track your laundromat\'s performance in real-time. Live valuation, financial analytics, equipment portfolio, competitor monitoring & AI diagnostics.',
    keywords: [
      'laundromat dashboard',
      'laundromat management software',
      'laundromat analytics',
      'laundromat performance tracking',
      'laundromat owner dashboard'
    ],
    focusKeyphrases: [
      'laundromat owner dashboard',
      'laundromat performance tracker',
      'laundromat management analytics'
    ],
    ogImage: '/api/og-image?title=My%20Laundromat%20Dashboard&sub=Live%20Valuation%20%7C%20Financial%20Analytics%20%7C%20Equipment%20Portfolio&badge=Premium',
    ogType: 'website',
    schema: ['SoftwareApplication', 'WebApplication', 'FAQPage'],
    canonicalPath: '/my-laundromat',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Operate', url: '/my-laundromat' }
    ],
    priority: 0.85,
    changefreq: 'weekly',
    primaryQuestion: 'What software do laundromat owners use to track performance?',
    directAnswer: 'WashBizHub\'s My Laundromat dashboard provides real-time business intelligence: live valuation estimates, financial trend analysis, equipment portfolio management with maintenance scheduling, competitor monitoring, and AI-powered diagnostics — all in one platform.',
    faqs: [
      { q: 'What metrics should a laundromat owner track?', a: 'Key metrics: revenue per square foot, revenue per machine, turns per day (washer utilization), utility cost per pound of laundry, labor cost ratio, customer retention rate, and equipment downtime. WashBizHub tracks all of these automatically.' },
      { q: 'How does live laundromat valuation work?', a: 'WashBizHub calculates your laundromat\'s estimated value in real-time using your financial data, local market comps, equipment depreciation, and lease terms. The valuation updates as you enter new revenue/expense data, showing how operational improvements affect your business worth.' }
    ]
  },

  '/laundromat-industry-statistics': {
    title: 'Laundromat Industry Statistics 2026 — Market Data & Trends',
    description: '35,000+ locations, $5.9B revenue, and growing. Comprehensive US laundromat industry statistics, market size, growth trends, and investment benchmarks for 2026.',
    keywords: [
      'laundromat industry statistics',
      'laundromat market size',
      'coin laundry industry data',
      'laundromat industry growth',
      'laundry industry revenue',
      'laundromat industry trends 2026'
    ],
    focusKeyphrases: [
      'laundromat industry statistics',
      'laundromat market size 2026',
      'laundry industry data',
      'coin laundry industry growth'
    ],
    ogImage: '/api/og-image?title=Laundromat%20Industry%20Statistics%202026&sub=35%2C000%2B%20Locations%20%7C%20%245.9B%20Revenue%20%7C%20Market%20Trends&badge=Free%20Data',
    ogType: 'article',
    schema: ['Article', 'Dataset', 'FAQPage'],
    canonicalPath: '/laundromat-industry-statistics',
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Learn', url: '/blog' },
      { name: 'Industry Statistics', url: '/laundromat-industry-statistics' }
    ],
    priority: 0.9,
    changefreq: 'monthly',
    primaryQuestion: 'How big is the US laundromat industry?',
    directAnswer: 'The US laundromat industry comprises 35,000+ self-service locations generating $5.9 billion in annual revenue with steady 2-3% growth. The average laundromat generates $150,000-$300,000 in annual revenue with 20-35% profit margins.',
    faqs: [
      { q: 'How many laundromats are there in the US?', a: 'Approximately 35,000 self-service laundromats operate in the US as of 2026. This number has been relatively stable, with closures offset by new openings. About 35% of US households don\'t own a washer/dryer, creating consistent demand.' },
      { q: 'What is the average revenue of a laundromat?', a: 'The average US laundromat generates $150,000-$300,000 in annual revenue. Top-performing stores in dense urban areas can exceed $500,000-$1M+. Revenue depends on location demographics, equipment mix, store size, and whether wash-and-fold service is offered.' },
      { q: 'Is the laundromat industry recession-proof?', a: 'Laundromats are considered recession-resistant because laundry is a non-discretionary need. During the 2008-2009 recession and 2020 pandemic, laundromat revenues declined only 5-10% compared to 20-40% drops in other service industries. Demand from renter households remains consistent regardless of economic conditions.' }
    ]
  }
};

/**
 * Get SEO config for a specific path
 */
export function getPageSEOConfig(path: string): PageSEOConfig | undefined {
  const normalizedPath = path.endsWith('/') && path !== '/' ? path.slice(0, -1) : path;
  return PAGE_SEO_CONFIG[normalizedPath];
}

/**
 * Get all configured page paths
 */
export function getAllConfiguredPaths(): string[] {
  return Object.keys(PAGE_SEO_CONFIG);
}

/**
 * Generate meta tags for a page
 */
export function generateMetaTags(config: PageSEOConfig, baseUrl: string): Record<string, string> {
  return {
    'title': config.title,
    'description': config.description,
    'keywords': config.keywords.join(', '),
    'og:title': config.title,
    'og:description': config.description,
    'og:type': config.ogType,
    'og:image': `${baseUrl}${config.ogImage}`,
    'twitter:card': 'summary_large_image',
    'twitter:title': config.title,
    'twitter:description': config.description,
    'twitter:image': `${baseUrl}${config.ogImage}`,
  };
}

/**
 * IndexNow Configuration
 */
export const INDEXNOW_CONFIG = {
  apiKey: process.env.INDEXNOW_API_KEY || 'd8dd574359317a7a428e5402f039fd0a',
  keyLocation: '/.well-known/indexnow',
  supportedEngines: [
    { name: 'Bing', url: 'https://www.bing.com/indexnow' },
    { name: 'Yandex', url: 'https://yandex.com/indexnow' },
    { name: 'IndexNow API', url: 'https://api.indexnow.org/indexnow' },
  ],
  autoSubmitOn: [
    'blog_create',
    'blog_update',
    'listing_create',
    'listing_update',
    'resource_create',
    'course_create',
    'forum_topic_create',
  ],
};

/**
 * Robots.txt directives configuration
 */
export const ROBOTS_CONFIG = {
  userAgentRules: [
    { userAgent: '*', allow: ['/'], crawlDelay: 1 },
    { userAgent: 'Googlebot', allow: ['/'], crawlDelay: 0 },
    { userAgent: 'Bingbot', allow: ['/'], crawlDelay: 1 },
    { userAgent: 'ChatGPT-User', allow: ['/'] },
    { userAgent: 'Claude-Web', allow: ['/'] },
    { userAgent: 'PerplexityBot', allow: ['/'] },
    { userAgent: 'anthropic-ai', allow: ['/'] },
  ],
  globalDisallow: [
    '/api/',
    '/admin/',
    '/admin-*',
    '/owner-dashboard',
    '/settings',
    '/vault',
    '/seo-command-center',
    '/*?*sort=',
    '/*?*filter=',
    '/*?*page=',
  ],
  globalAllow: [
    '/sitemap.xml',
    '/sitemap_index.xml',
    '/sitemap-blog.xml',
    '/sitemap-listings.xml',
    '/sitemap-error-codes.xml',
    '/sitemap-resources.xml',
    '/sitemap-courses.xml',
    '/sitemap-forum.xml',
    '/sitemap-vendors.xml',
    '/error-codes/',
    '/calculators/',
    '/courses/',
    '/marketplace/',
    '/resources/',
    '/blog/',
    '/listings/',
    '/cleanbi/',
    '/design-studio/',
    '/pricing/',
    '/forum/',
  ],
  sitemaps: [
    'https://washbizhub.com/sitemap_index.xml',
    'https://washbizhub.com/sitemap.xml',
  ],
};

/**
 * Schema.org structured data templates
 */
export const SCHEMA_TEMPLATES = {
  Organization: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'WashBizHub',
    alternateName: ['The Laundromat Bible', 'The #1 Laundromat Resource Hub'],
    url: 'https://washbizhub.com',
    logo: 'https://washbizhub.com/washbizhub-logo.png',
    description: 'The #1 laundromat resource and educational hub serving 80,000+ industry professionals across the US.',
    foundingDate: '2024',
    sameAs: [
      'https://www.facebook.com/washbizhub1',
      'https://twitter.com/washbizhub',
      'https://www.linkedin.com/company/washbizhub'
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      email: 'info@washbizhub.com',
      areaServed: 'Worldwide'
    }
  },

  WebSite: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'WashBizHub',
    url: 'https://washbizhub.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://washbizhub.com/resources?searchQuery={search_term_string}',
      'query-input': 'required name=search_term_string'
    }
  },

  SoftwareApplication: {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'WashBizHub Platform',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    }
  }
};

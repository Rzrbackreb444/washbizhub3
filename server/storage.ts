import {
  type User,
  type UpsertUser,
  type Design,
  type InsertDesign,
  type CleanbiScore,
  type InsertCleanbiScore,
  type CleanbiReport,
  type InsertCleanbiReport,
  type BlogPost,
  type InsertBlogPost,
  type CalculatorScenario,
  type InsertCalculatorScenario,
  type Vendor,
  type InsertVendor,
  type ResourcePartner,
  type InsertResourcePartner,
  type Part,
  type InsertPart,
  type Affiliate,
  type InsertAffiliate,
  type AffiliateClick,
  type InsertAffiliateClick,
  type Laundromat,
  type InsertLaundromat,
  type Course,
  type InsertCourse,
  type Lesson,
  type InsertLesson,
  type Enrollment,
  type InsertEnrollment,
  type BookChapter,
  type InsertBookChapter,
  type BookAccess,
  type InsertBookAccess,
  type AiBlogTask,
  type InsertAiBlogTask,
  type SeoKeyword,
  type InsertSeoKeyword,
  type CompetitorAnalysis,
  type InsertCompetitorAnalysis,
  type Consultation,
  type InsertConsultation,
  type Listing,
  type InsertListing,
  type ListingMedia,
  type InsertListingMedia,
  type BrokerProfile,
  type InsertBrokerProfile,
  type ListingInquiry,
  type InsertListingInquiry,
  type Template,
  type InsertTemplate,
  type TemplateDownload,
  type InsertTemplateDownload,
  type Resource,
  type InsertResource,
  type ResourceUsage,
  type InsertResourceUsage,
  type VendorDirectory,
  type InsertVendorDirectory,
  type VendorReview,
  type InsertVendorReview,
  type IndustryBenchmark,
  type InsertIndustryBenchmark,
  // Forum System
  type ForumCategory,
  type InsertForumCategory,
  type ForumTopic,
  type InsertForumTopic,
  type ForumReply,
  type InsertForumReply,
  type ForumVote,
  type InsertForumVote,
  type ForumNeedPost,
  type InsertForumNeedPost,
  type ReputationEvent,
  type InsertReputationEvent,
  type Badge,
  type InsertBadge,
  type BadgeAward,
  type InsertBadgeAward,
  type PlatformSetting,
  type InsertPlatformSetting,
  type NewsletterCampaign,
  type InsertNewsletterCampaign,
  // AI Agent Builder
  type AiAgent,
  type InsertAiAgent,
  type AgentFlow,
  type InsertAgentFlow,
  type AgentKnowledgeSource,
  type InsertAgentKnowledgeSource,
  type AgentConversation,
  type InsertAgentConversation,
  type AgentTemplate,
  type InsertAgentTemplate,
  // Website Builder
  type SiteProject,
  type InsertSiteProject,
  type SitePage,
  type InsertSitePage,
  type PageSection,
  type InsertPageSection,
  type MediaAsset,
  type InsertMediaAsset,
  type WebsiteTemplate,
  type InsertWebsiteTemplate,
  // Logo Builder
  type LogoProject,
  type InsertLogoProject,
  type LogoTemplate,
  type InsertLogoTemplate,
  // Banner Builder
  type BannerProject,
  type InsertBannerProject,
  type BannerTemplate,
  type InsertBannerTemplate,
  // Enhanced Calculator System
  type CalculatorConfig,
  type InsertCalculatorConfig,
  type CalculatorInstance,
  type InsertCalculatorInstance,
  // Calculator Marketplace
  type CalculatorTemplate,
  type InsertCalculatorTemplate,
  type CalculatorReview,
  type InsertCalculatorReview,
  type CalculatorPurchase,
  type InsertCalculatorPurchase,
  type CalculatorUsageEvent,
  type InsertCalculatorUsageEvent,
  type CreatorProfile,
  type InsertCreatorProfile,
  // Blog Suite Expansion
  type BlogSeries,
  type InsertBlogSeries,
  type BlogSeriesMember,
  type InsertBlogSeriesMember,
  type BlogPostTemplate,
  type InsertBlogPostTemplate,
  // Enhanced Marketplace
  type MarketplaceProduct,
  type InsertMarketplaceProduct,
  type AdCampaign,
  type InsertAdCampaign,
  type CommissionLedger,
  type InsertCommissionLedger,
  // Dashboard & Analytics
  type ModuleMetric,
  type InsertModuleMetric,
  type ActivityEvent,
  type InsertActivityEvent,
  // User Profile & Social
  type UserProfile,
  type InsertUserProfile,
  type UserSocialLink,
  type InsertUserSocialLink,
  type UserConnection,
  type InsertUserConnection,
  // Vendor Marketplace
  type VendorStore,
  type InsertVendorStore,
  type VendorProduct,
  type InsertVendorProduct,
  type EquipmentInquiry,
  type InsertEquipmentInquiry,
  type SearchIndex,
  type InsertSearchIndex,
  type EmailSubscriber,
  type InsertEmailSubscriber,
  // Advertisements
  type Advertisement,
  type InsertAdvertisement,
  // SEO Suite
  type SeoProject,
  type InsertSeoProject,
  type SeoAudit,
  type InsertSeoAudit,
  type SeoMetric,
  type InsertSeoMetric,
  type SeoTask,
  type InsertSeoTask,
  type SeoAgentTemplate,
  type InsertSeoAgentTemplate,
  type SeoAgent,
  type InsertSeoAgent,
  type DomainOrder,
  type InsertDomainOrder,
  type SeoIndexingJob,
  type InsertSeoIndexingJob,
  // Email Alerts
  type PriceAlert,
  type InsertPriceAlert,
  type StockAlert,
  type InsertStockAlert,
  type NewProductAlert,
  type InsertNewProductAlert,
  type DealAlert,
  type InsertDealAlert,
  type BrowseAbandonment,
  type InsertBrowseAbandonment,
  type RateLimitLog,
  type InsertRateLimitLog,
  type EmailVerificationToken,
  type InsertEmailVerificationToken,
  // Multi-Tenant
  type Tenant,
  type InsertTenant,
  type TenantUser,
  type InsertTenantUser,
  // SRA Companion System
  type Medication,
  type InsertMedication,
  type MedicationLog,
  type InsertMedicationLog,
  type Appointment,
  type InsertAppointment,
  type Exercise,
  type InsertExercise,
  type ExerciseLog,
  type InsertExerciseLog,
  type DailyCheckin,
  type InsertDailyCheckin,
  type RecoveryGoal,
  type InsertRecoveryGoal,
  type ProgressMilestone,
  type InsertProgressMilestone,
  type AiCompanionSettings,
  type InsertAiCompanionSettings,
  type AiCompanionChat,
  type InsertAiCompanionChat,
  // SRA Ghostwriting/Factory
  type GhostwritingProject,
  type InsertGhostwritingProject,
  type GhostwritingChapter,
  type InsertGhostwritingChapter,
  type VoiceProfile,
  type InsertVoiceProfile,
  type IndustryKnowledgeBase,
  type InsertIndustryKnowledgeBase,
  type ContentPipeline,
  type InsertContentPipeline,
  type PipelineRun,
  type InsertPipelineRun,
  type IndexingEvent,
  type InsertIndexingEvent,
  type MarketplaceListing,
  type InsertMarketplaceListing,
  // Buyer Engagement System
  type SavedSearch,
  type InsertSavedSearch,
  type SavedSearchAlert,
  type InsertSavedSearchAlert,
  type FavoriteListing,
  type InsertFavoriteListing,
  type BuyerMessageThread,
  type InsertBuyerMessageThread,
  type BuyerMessage,
  type InsertBuyerMessage,
  type DueDiligenceTask,
  type InsertDueDiligenceTask,
  type ListingComparison,
  type InsertListingComparison,
  type BuyerListingHistory,
  type InsertBuyerListingHistory,
  // Design Consulting Services
  type DesignServiceCatalog,
  type InsertDesignServiceCatalog,
  type DesignQuote,
  type InsertDesignQuote,
  type DesignOrder,
  type InsertDesignOrder,
  // Dashboard Layouts
  type DashboardLayout,
  type InsertDashboardLayout,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Multi-Tenant
  getTenants(): Promise<Tenant[]>;
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantByDomain(domain: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  updateTenant(id: string, tenant: Partial<InsertTenant>): Promise<Tenant>;
  
  // Tenant Users (multi-tenant access)
  getTenantUser(tenantId: string, userId: string): Promise<TenantUser | undefined>;
  createTenantUser(tenantUser: InsertTenantUser): Promise<TenantUser>;
  updateTenantUser(id: string, tenantUser: Partial<InsertTenantUser>): Promise<TenantUser>;
  
  // Users (Replit Auth compatible)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User>;
  
  // Email/Password Authentication Methods
  createUserWithPassword(email: string, passwordHash: string, firstName?: string, lastName?: string): Promise<User>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  
  // Magic Link Token Methods
  setMagicLinkToken(email: string, token: string, expires: Date): Promise<void>;
  verifyMagicLinkToken(token: string): Promise<User | undefined>;
  
  // Password Reset Token Methods
  setPasswordResetToken(email: string, token: string, expires: Date): Promise<void>;
  verifyPasswordResetToken(token: string): Promise<User | undefined>;
  
  // Email Verification Token Methods
  setEmailVerificationToken(userId: string, token: string, expires: Date): Promise<void>;
  verifyEmailToken(token: string): Promise<User | undefined>;
  markEmailVerified(userId: string): Promise<void>;
  
  // AI Consultant Quota Management
  resetAiQuota(userId: string): Promise<void>;
  incrementAiUsage(userId: string): Promise<void>;
  
  // Designs
  getDesigns(userId?: string): Promise<Design[]>;
  getDesign(id: string): Promise<Design | undefined>;
  createDesign(design: InsertDesign): Promise<Design>;
  updateDesign(id: string, design: Partial<InsertDesign>): Promise<Design>;
  deleteDesign(id: string): Promise<void>;
  
  // CLEANBI Scores
  getCleanbiScores(userId?: string): Promise<CleanbiScore[]>;
  getCleanbiScore(id: string): Promise<CleanbiScore | undefined>;
  createCleanbiScore(score: InsertCleanbiScore): Promise<CleanbiScore>;
  
  // CLEANBI Reports (Premium PDF Reports)
  getCleanbiReports(userId?: string): Promise<CleanbiReport[]>;
  getCleanbiReport(id: string): Promise<CleanbiReport | undefined>;
  getCleanbiReportByStripeSession(sessionId: string): Promise<CleanbiReport | undefined>;
  createCleanbiReport(report: InsertCleanbiReport): Promise<CleanbiReport>;
  updateCleanbiReport(id: string, report: Partial<InsertCleanbiReport>): Promise<CleanbiReport>;
  
  // Blog Posts
  getBlogPosts(filters?: { type?: string; category?: string; tag?: string; status?: string }): Promise<BlogPost[]>;
  getBlogTagCounts(): Promise<{ tag: string; count: number }[]>;
  getBlogPost(id: string): Promise<BlogPost | undefined>;
  getBlogPostBySlug(slug: string): Promise<BlogPost | undefined>;
  getBlogPostsBySubcategory(subcategory: string): Promise<BlogPost[]>;
  getBlogPostsBySubcategoryPrefix(prefix: string): Promise<BlogPost[]>;
  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  updateBlogPost(id: string, post: Partial<InsertBlogPost>): Promise<BlogPost>;
  deleteBlogPost(id: string): Promise<void>;
  incrementBlogViews(id: string): Promise<void>;
  incrementBlogOrganicTraffic(id: string): Promise<void>;
  incrementBlogConversions(id: string): Promise<void>;
  
  // Calculator Scenarios
  getCalculatorScenarios(userId?: string): Promise<CalculatorScenario[]>;
  getCalculatorScenario(id: string): Promise<CalculatorScenario | undefined>;
  createCalculatorScenario(scenario: InsertCalculatorScenario): Promise<CalculatorScenario>;
  deleteCalculatorScenario(id: string): Promise<void>;
  
  // Vendors
  getVendors(category?: string): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;

  // Resource Partners (curated Master Resource Index)
  getResourcePartners(opts?: { includeInactive?: boolean }): Promise<ResourcePartner[]>;
  getResourcePartner(id: string): Promise<ResourcePartner | undefined>;
  createResourcePartner(partner: InsertResourcePartner): Promise<ResourcePartner>;
  updateResourcePartner(id: string, partner: Partial<InsertResourcePartner>): Promise<ResourcePartner>;
  deleteResourcePartner(id: string): Promise<void>;
  
  // Parts
  getParts(filters?: { category?: string; vendorId?: string }): Promise<Part[]>;
  getPart(id: string): Promise<Part | undefined>;
  createPart(part: InsertPart): Promise<Part>;
  
  // Affiliates
  getAffiliates(userId?: string): Promise<Affiliate[]>;
  getAffiliate(id: string): Promise<Affiliate | undefined>;
  getAffiliateByCode(code: string): Promise<Affiliate | undefined>;
  createAffiliate(affiliate: InsertAffiliate): Promise<Affiliate>;
  trackAffiliateClick(click: InsertAffiliateClick): Promise<AffiliateClick>;
  trackAffiliateSale(affiliateId: string, saleAmount: number): Promise<void>;
  
  // Laundromats
  getLaundromats(filters?: { city?: string; state?: string; zipCode?: string }): Promise<Laundromat[]>;
  getLaundromat(id: string): Promise<Laundromat | undefined>;
  createLaundromat(laundromat: InsertLaundromat): Promise<Laundromat>;
  
  // Courses (Premium Learning Platform)
  getCourses(filters?: { category?: string; published?: boolean }): Promise<Course[]>;
  getCourse(id: string): Promise<Course | undefined>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: string, course: Partial<InsertCourse>): Promise<Course>;
  
  // Lessons
  getLessons(courseId: string): Promise<Lesson[]>;
  getLesson(id: string): Promise<Lesson | undefined>;
  createLesson(lesson: InsertLesson): Promise<Lesson>;
  updateLesson(id: string, lesson: Partial<InsertLesson>): Promise<Lesson>;
  
  // Enrollments
  getEnrollments(userId: string): Promise<Enrollment[]>;
  getEnrollment(userId: string, courseId: string): Promise<Enrollment | undefined>;
  createEnrollment(enrollment: InsertEnrollment): Promise<Enrollment>;
  updateEnrollmentProgress(id: string, progress: number, currentLessonId?: string, completedLessons?: string[]): Promise<Enrollment>;
  
  // Book Chapters
  getBookChapters(): Promise<BookChapter[]>;
  getBookChapter(id: string): Promise<BookChapter | undefined>;
  createBookChapter(chapter: InsertBookChapter): Promise<BookChapter>;
  
  // Book Access
  getUserBookAccess(userId: string): Promise<BookAccess | undefined>;
  createBookAccess(access: InsertBookAccess): Promise<BookAccess>;
  
  // AI Blog Tasks
  getAiBlogTasks(filters?: { userId?: string; status?: string }): Promise<AiBlogTask[]>;
  getAiBlogTask(id: string): Promise<AiBlogTask | undefined>;
  createAiBlogTask(task: InsertAiBlogTask): Promise<AiBlogTask>;
  updateAiBlogTask(id: string, task: Partial<InsertAiBlogTask>): Promise<AiBlogTask>;
  
  // SEO Keywords
  getSeoKeywords(filters?: { minSearchVolume?: number; maxDifficulty?: number }): Promise<SeoKeyword[]>;
  getSeoKeyword(id: string): Promise<SeoKeyword | undefined>;
  createSeoKeyword(keyword: InsertSeoKeyword): Promise<SeoKeyword>;
  
  // Competitor Analysis
  getCompetitorAnalyses(keyword?: string): Promise<CompetitorAnalysis[]>;
  getCompetitorAnalysis(id: string): Promise<CompetitorAnalysis | undefined>;
  createCompetitorAnalysis(analysis: InsertCompetitorAnalysis): Promise<CompetitorAnalysis>;
  
  // Consultations
  getConsultations(userId?: string, status?: string): Promise<Consultation[]>;
  getConsultation(id: string): Promise<Consultation | undefined>;
  createConsultation(consultation: InsertConsultation): Promise<Consultation>;
  updateConsultation(id: string, consultation: Partial<InsertConsultation>): Promise<Consultation>;
  
  // Listings (Marketplace)
  getListings(status?: string, state?: string): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | undefined>;
  getListingsByUserId(userId: string): Promise<Listing[]>;
  createListing(listing: InsertListing): Promise<Listing>;
  updateListing(id: string, listing: Partial<InsertListing>): Promise<Listing>;
  deleteListing(id: string): Promise<void>;
  
  // Listing Media
  getListingMedia(listingId: string): Promise<ListingMedia[]>;
  getListingMediaItem(id: string): Promise<ListingMedia | undefined>;
  createListingMedia(media: InsertListingMedia): Promise<ListingMedia>;
  updateListingMedia(id: string, media: Partial<InsertListingMedia>): Promise<ListingMedia>;
  deleteListingMedia(id: string): Promise<void>;
  reorderListingMedia(listingId: string, mediaIdOrder: string[]): Promise<void>;
  
  // Broker Profiles
  getAllBrokerProfiles(): Promise<BrokerProfile[]>;
  getBrokerProfile(id: number): Promise<BrokerProfile | undefined>;
  getBrokerProfileByUserId(userId: string): Promise<BrokerProfile | undefined>;
  getBrokerProfileBySlug(slug: string): Promise<BrokerProfile | undefined>;
  createBrokerProfile(profile: InsertBrokerProfile): Promise<BrokerProfile>;
  updateBrokerProfile(id: string, profile: Partial<InsertBrokerProfile>): Promise<BrokerProfile>;
  
  // Listing Inquiries (Leads)
  getListingInquiriesByListingIds(listingIds: string[]): Promise<ListingInquiry[]>;
  getListingInquiry(id: string): Promise<ListingInquiry | undefined>;
  createListingInquiry(inquiry: InsertListingInquiry): Promise<ListingInquiry>;
  updateListingInquiry(id: string, inquiry: Partial<InsertListingInquiry>): Promise<ListingInquiry>;
  
  // Templates (Premium)
  getTemplates(filters?: { category?: string; featured?: boolean }): Promise<Template[]>;
  getTemplate(id: string): Promise<Template | undefined>;
  createTemplate(template: InsertTemplate): Promise<Template>;
  updateTemplate(id: string, template: Partial<InsertTemplate>): Promise<Template>;
  recordTemplateDownload(templateId: string, userId: string, isPaid: boolean, amount?: number): Promise<TemplateDownload>;
  
  // Resources (Comprehensive Industry Library)
  getResources(filters?: { 
    resourceType?: string; 
    category?: string; 
    targetAudience?: string;
    searchQuery?: string;
    featured?: boolean;
  }): Promise<Resource[]>;
  getResource(id: string): Promise<Resource | undefined>;
  getResourceBySlug(slug: string): Promise<Resource | undefined>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: string, resource: Partial<InsertResource>): Promise<Resource>;
  incrementResourceViews(id: string): Promise<void>;
  incrementResourceUses(id: string): Promise<void>;
  recordResourceUsage(usage: InsertResourceUsage): Promise<ResourceUsage>;
  
  // Vendor Directory
  getVendorDirectory(filters?: {
    primaryCategory?: string;
    searchQuery?: string;
    serviceArea?: string;
    featured?: boolean;
  }): Promise<VendorDirectory[]>;
  getVendorDirectoryItem(id: string): Promise<VendorDirectory | undefined>;
  getVendorDirectoryItemBySlug(slug: string): Promise<VendorDirectory | undefined>;
  createVendorDirectoryItem(vendor: InsertVendorDirectory): Promise<VendorDirectory>;
  updateVendorDirectoryItem(id: string, vendor: Partial<InsertVendorDirectory>): Promise<VendorDirectory>;
  incrementVendorViews(id: string): Promise<void>;
  
  // Vendor Reviews
  getVendorReviews(vendorId: string): Promise<VendorReview[]>;
  getVendorReview(id: string): Promise<VendorReview | undefined>;
  createVendorReview(review: InsertVendorReview): Promise<VendorReview>;
  updateVendorReview(id: string, review: Partial<InsertVendorReview>): Promise<VendorReview>;
  
  // Industry Benchmarks
  getIndustryBenchmarks(filters?: {
    category?: string;
    metric?: string;
    year?: number;
    region?: string;
  }): Promise<IndustryBenchmark[]>;
  getIndustryBenchmark(id: string): Promise<IndustryBenchmark | undefined>;
  createIndustryBenchmark(benchmark: InsertIndustryBenchmark): Promise<IndustryBenchmark>;
  
  // Forum System
  getForumCategories(): Promise<ForumCategory[]>;
  getForumCategory(id: string): Promise<ForumCategory | undefined>;
  createForumCategory(category: InsertForumCategory): Promise<ForumCategory>;
  updateForumCategory(id: string, category: Partial<InsertForumCategory>): Promise<ForumCategory>;
  deleteForumCategory(id: string): Promise<void>;
  
  getForumTopics(filters?: { categoryId?: string; userId?: string }): Promise<ForumTopic[]>;
  getForumTopic(id: string): Promise<ForumTopic | undefined>;
  getForumTopicBySlug(slug: string): Promise<ForumTopic | undefined>;
  createForumTopic(topic: InsertForumTopic): Promise<ForumTopic>;
  updateForumTopic(id: string, topic: Partial<InsertForumTopic>): Promise<ForumTopic>;
  deleteForumTopic(id: string): Promise<void>;
  incrementTopicViews(id: string): Promise<void>;
  
  getForumReplies(topicId: string): Promise<ForumReply[]>;
  getForumReply(id: string): Promise<ForumReply | undefined>;
  createForumReply(reply: InsertForumReply): Promise<ForumReply>;
  updateForumReply(id: string, reply: Partial<InsertForumReply>): Promise<ForumReply>;
  deleteForumReply(id: string): Promise<void>;
  
  getUserVote(userId: string, entityType: string, entityId: string): Promise<ForumVote | undefined>;
  createForumVote(vote: InsertForumVote): Promise<ForumVote>;
  updateForumVote(id: string, voteType: number): Promise<ForumVote>;
  deleteForumVote(userId: string, entityType: string, entityId: string): Promise<void>;
  
  getUserReputation(userId: string): Promise<number>;
  getReputationEvents(userId: string): Promise<ReputationEvent[]>;
  createReputationEvent(event: InsertReputationEvent): Promise<ReputationEvent>;
  
  getBadges(): Promise<Badge[]>;
  getBadge(id: string): Promise<Badge | undefined>;
  createBadge(badge: InsertBadge): Promise<Badge>;
  
  getUserBadges(userId: string): Promise<BadgeAward[]>;
  awardBadge(award: InsertBadgeAward): Promise<BadgeAward>;
  
  // Forum Need Posts (Post Your Need)
  getForumNeedPosts(filters?: {
    needType?: string;
    locationState?: string;
    locationCity?: string;
    urgency?: string;
    status?: string;
    userId?: string;
    searchQuery?: string;
  }): Promise<ForumNeedPost[]>;
  getForumNeedPost(id: string): Promise<ForumNeedPost | undefined>;
  getForumNeedPostBySlug(slug: string): Promise<ForumNeedPost | undefined>;
  createForumNeedPost(post: InsertForumNeedPost): Promise<ForumNeedPost>;
  updateForumNeedPost(id: string, post: Partial<InsertForumNeedPost>): Promise<ForumNeedPost>;
  deleteForumNeedPost(id: string): Promise<void>;
  incrementNeedPostViews(id: string): Promise<void>;
  
  // AI Agent Builder
  getAiAgents(userId?: string): Promise<AiAgent[]>;
  getAiAgent(id: string): Promise<AiAgent | undefined>;
  createAiAgent(agent: InsertAiAgent): Promise<AiAgent>;
  updateAiAgent(id: string, agent: Partial<InsertAiAgent>): Promise<AiAgent>;
  deleteAiAgent(id: string): Promise<void>;
  
  getAgentFlows(agentId: string): Promise<AgentFlow[]>;
  getAgentFlow(id: string): Promise<AgentFlow | undefined>;
  createAgentFlow(flow: InsertAgentFlow): Promise<AgentFlow>;
  updateAgentFlow(id: string, flow: Partial<InsertAgentFlow>): Promise<AgentFlow>;
  deleteAgentFlow(id: string): Promise<void>;
  
  getAgentKnowledgeSources(agentId: string): Promise<AgentKnowledgeSource[]>;
  getAgentKnowledgeSource(id: string): Promise<AgentKnowledgeSource | undefined>;
  createAgentKnowledgeSource(source: InsertAgentKnowledgeSource): Promise<AgentKnowledgeSource>;
  deleteAgentKnowledgeSource(id: string): Promise<void>;
  
  getAgentConversations(agentId: string): Promise<AgentConversation[]>;
  getAgentConversation(id: string): Promise<AgentConversation | undefined>;
  createAgentConversation(conversation: InsertAgentConversation): Promise<AgentConversation>;
  updateAgentConversation(id: string, conversation: Partial<InsertAgentConversation>): Promise<AgentConversation>;
  
  getAgentTemplates(filters?: { industry?: string; category?: string }): Promise<AgentTemplate[]>;
  getAgentTemplate(id: string): Promise<AgentTemplate | undefined>;
  createAgentTemplate(template: InsertAgentTemplate): Promise<AgentTemplate>;
  
  // Website Builder
  getSiteProjects(userId?: string): Promise<SiteProject[]>;
  getSiteProject(id: string): Promise<SiteProject | undefined>;
  getSiteProjectBySubdomain(subdomain: string): Promise<SiteProject | undefined>;
  createSiteProject(project: InsertSiteProject): Promise<SiteProject>;
  updateSiteProject(id: string, project: Partial<InsertSiteProject>): Promise<SiteProject>;
  deleteSiteProject(id: string): Promise<void>;
  
  getSitePages(projectId: string): Promise<SitePage[]>;
  getSitePage(id: string): Promise<SitePage | undefined>;
  createSitePage(page: InsertSitePage): Promise<SitePage>;
  updateSitePage(id: string, page: Partial<InsertSitePage>): Promise<SitePage>;
  deleteSitePage(id: string): Promise<void>;
  
  getPageSections(pageId: string): Promise<PageSection[]>;
  getPageSection(id: string): Promise<PageSection | undefined>;
  createPageSection(section: InsertPageSection): Promise<PageSection>;
  updatePageSection(id: string, section: Partial<InsertPageSection>): Promise<PageSection>;
  deletePageSection(id: string): Promise<void>;
  
  // Website Templates
  getWebsiteTemplates(filters?: { industry?: string; category?: string; isPro?: boolean }): Promise<WebsiteTemplate[]>;
  getWebsiteTemplate(id: string): Promise<WebsiteTemplate | undefined>;
  createWebsiteTemplate(template: InsertWebsiteTemplate): Promise<WebsiteTemplate>;
  incrementTemplateUseCount(id: string): Promise<void>;
  
  getMediaAssets(userId?: string, projectId?: string): Promise<MediaAsset[]>;
  getMediaAsset(id: string): Promise<MediaAsset | undefined>;
  createMediaAsset(asset: InsertMediaAsset): Promise<MediaAsset>;
  deleteMediaAsset(id: string): Promise<void>;
  
  // Logo Builder
  getLogoProjects(userId: string): Promise<LogoProject[]>;
  getLogoProject(id: string): Promise<LogoProject | undefined>;
  createLogoProject(project: InsertLogoProject): Promise<LogoProject>;
  updateLogoProject(id: string, project: Partial<InsertLogoProject>): Promise<LogoProject>;
  deleteLogoProject(id: string): Promise<void>;
  
  getLogoTemplates(filters?: { industry?: string; style?: string }): Promise<LogoTemplate[]>;
  getLogoTemplate(id: string): Promise<LogoTemplate | undefined>;
  createLogoTemplate(template: InsertLogoTemplate): Promise<LogoTemplate>;
  
  // Banner Builder
  getBannerProjects(userId: string): Promise<BannerProject[]>;
  getBannerProject(id: string): Promise<BannerProject | undefined>;
  createBannerProject(project: InsertBannerProject): Promise<BannerProject>;
  updateBannerProject(id: string, project: Partial<InsertBannerProject>): Promise<BannerProject>;
  deleteBannerProject(id: string): Promise<void>;
  
  getBannerTemplates(filters?: { industry?: string; size?: string }): Promise<BannerTemplate[]>;
  getBannerTemplate(id: string): Promise<BannerTemplate | undefined>;
  createBannerTemplate(template: InsertBannerTemplate): Promise<BannerTemplate>;
  
  // Enhanced Calculator System
  getCalculatorConfigs(filters?: { category?: string; industry?: string }): Promise<CalculatorConfig[]>;
  getCalculatorConfig(id: string): Promise<CalculatorConfig | undefined>;
  createCalculatorConfig(config: InsertCalculatorConfig): Promise<CalculatorConfig>;
  updateCalculatorConfig(id: string, config: Partial<InsertCalculatorConfig>): Promise<CalculatorConfig>;
  deleteCalculatorConfig(id: string): Promise<void>;
  
  getCalculatorInstances(configId?: string, userId?: string): Promise<CalculatorInstance[]>;
  getCalculatorInstance(id: string): Promise<CalculatorInstance | undefined>;
  createCalculatorInstance(instance: InsertCalculatorInstance): Promise<CalculatorInstance>;
  deleteCalculatorInstance(id: string): Promise<void>;
  
  // Calculator Marketplace
  getCalculatorTemplates(filters?: { 
    category?: string; 
    status?: string; 
    creatorId?: string;
    featured?: boolean;
    pricingType?: string;
  }): Promise<CalculatorTemplate[]>;
  getCalculatorTemplate(id: string): Promise<CalculatorTemplate | undefined>;
  getCalculatorTemplateBySlug(slug: string): Promise<CalculatorTemplate | undefined>;
  createCalculatorTemplate(template: InsertCalculatorTemplate): Promise<CalculatorTemplate>;
  updateCalculatorTemplate(id: string, template: Partial<InsertCalculatorTemplate>): Promise<CalculatorTemplate>;
  deleteCalculatorTemplate(id: string): Promise<void>;
  incrementCalculatorViewCount(id: string): Promise<void>;
  incrementCalculatorUseCount(id: string): Promise<void>;
  
  getCalculatorReviews(calculatorId: string): Promise<CalculatorReview[]>;
  getCalculatorReview(id: string): Promise<CalculatorReview | undefined>;
  createCalculatorReview(review: InsertCalculatorReview): Promise<CalculatorReview>;
  updateCalculatorReview(id: string, review: Partial<InsertCalculatorReview>): Promise<CalculatorReview>;
  deleteCalculatorReview(id: string): Promise<void>;
  
  getCalculatorPurchases(filters?: { buyerId?: string; creatorId?: string; calculatorId?: string }): Promise<CalculatorPurchase[]>;
  getCalculatorPurchase(id: string): Promise<CalculatorPurchase | undefined>;
  createCalculatorPurchase(purchase: InsertCalculatorPurchase): Promise<CalculatorPurchase>;
  updateCalculatorPurchase(id: string, purchase: Partial<InsertCalculatorPurchase>): Promise<CalculatorPurchase>;
  hasUserPurchasedCalculator(userId: string, calculatorId: string): Promise<boolean>;
  
  getCreatorProfiles(): Promise<CreatorProfile[]>;
  getCreatorProfile(id: string): Promise<CreatorProfile | undefined>;
  getCreatorProfileByUserId(userId: string): Promise<CreatorProfile | undefined>;
  createCreatorProfile(profile: InsertCreatorProfile): Promise<CreatorProfile>;
  updateCreatorProfile(id: string, profile: Partial<InsertCreatorProfile>): Promise<CreatorProfile>;
  
  logCalculatorUsageEvent(event: InsertCalculatorUsageEvent): Promise<CalculatorUsageEvent>;
  getCalculatorUsageStats(calculatorId: string): Promise<{ views: number; calculations: number; shares: number }>;
  
  // Blog Suite Expansion
  getBlogSeries(filters?: { isPublished?: boolean }): Promise<BlogSeries[]>;
  getBlogSeriesItem(id: string): Promise<BlogSeries | undefined>;
  getBlogSeriesBySlug(slug: string): Promise<BlogSeries | undefined>;
  createBlogSeries(series: InsertBlogSeries): Promise<BlogSeries>;
  updateBlogSeries(id: string, series: Partial<InsertBlogSeries>): Promise<BlogSeries>;
  deleteBlogSeries(id: string): Promise<void>;
  
  getSeriesMembers(seriesId: string): Promise<BlogSeriesMember[]>;
  addPostToSeries(member: InsertBlogSeriesMember): Promise<BlogSeriesMember>;
  removePostFromSeries(id: string): Promise<void>;
  
  getBlogPostTemplates(filters?: { category?: string }): Promise<BlogPostTemplate[]>;
  getBlogPostTemplate(id: string): Promise<BlogPostTemplate | undefined>;
  createBlogPostTemplate(template: InsertBlogPostTemplate): Promise<BlogPostTemplate>;
  
  // Enhanced Marketplace
  getMarketplaceProducts(filters?: { vendorId?: string; category?: string }): Promise<MarketplaceProduct[]>;
  getMarketplaceProduct(id: string): Promise<MarketplaceProduct | undefined>;
  getMarketplaceProductBySlug(slug: string): Promise<MarketplaceProduct | undefined>;
  createMarketplaceProduct(product: InsertMarketplaceProduct): Promise<MarketplaceProduct>;
  updateMarketplaceProduct(id: string, product: Partial<InsertMarketplaceProduct>): Promise<MarketplaceProduct>;
  deleteMarketplaceProduct(id: string): Promise<void>;
  
  getAdCampaigns(userId?: string): Promise<AdCampaign[]>;
  getAdCampaign(id: string): Promise<AdCampaign | undefined>;
  createAdCampaign(campaign: InsertAdCampaign): Promise<AdCampaign>;
  updateAdCampaign(id: string, campaign: Partial<InsertAdCampaign>): Promise<AdCampaign>;
  deleteAdCampaign(id: string): Promise<void>;
  
  getCommissionLedger(filters?: { vendorId?: string; affiliateId?: string }): Promise<CommissionLedger[]>;
  createCommissionEntry(entry: InsertCommissionLedger): Promise<CommissionLedger>;
  
  // Advertisement System
  getAdvertisements(filters?: { status?: string; placement?: string; type?: string; vendorId?: string; userId?: string }): Promise<Advertisement[]>;
  getAdvertisement(id: string): Promise<Advertisement | undefined>;
  createAdvertisement(ad: InsertAdvertisement): Promise<Advertisement>;
  updateAdvertisement(id: string, ad: Partial<InsertAdvertisement>): Promise<Advertisement>;
  deleteAdvertisement(id: string): Promise<void>;
  updateAdStatus(id: string, status: string, reviewerId?: string, rejectionReason?: string): Promise<Advertisement>;
  trackAdImpression(id: string): Promise<void>;
  trackAdClick(id: string): Promise<void>;
  
  // Dashboard & Analytics
  getModuleMetrics(filters?: { userId?: string; module?: string; period?: string }): Promise<ModuleMetric[]>;
  createModuleMetric(metric: InsertModuleMetric): Promise<ModuleMetric>;
  
  getActivityEvents(userId?: string, limit?: number): Promise<ActivityEvent[]>;
  createActivityEvent(event: InsertActivityEvent): Promise<ActivityEvent>;
  
  // Vendor Stores (Dokan Pro Style Marketplace)
  getVendorStores(filters?: { status?: string; verified?: boolean; featured?: boolean }): Promise<VendorStore[]>;
  getVendorStore(id: string): Promise<VendorStore | undefined>;
  getVendorStoreBySlug(slug: string): Promise<VendorStore | undefined>;
  getVendorStoreByOwner(ownerId: string): Promise<VendorStore | undefined>;
  createVendorStore(store: InsertVendorStore): Promise<VendorStore>;
  updateVendorStore(id: string, store: Partial<InsertVendorStore>): Promise<VendorStore>;
  
  // Vendor Products
  getVendorProducts(filters?: { storeId?: string; category?: string; status?: string; featured?: boolean }): Promise<VendorProduct[]>;
  getVendorProduct(id: string): Promise<VendorProduct | undefined>;
  getVendorProductBySlug(slug: string, storeId: string): Promise<VendorProduct | undefined>;
  createVendorProduct(product: InsertVendorProduct): Promise<VendorProduct>;
  updateVendorProduct(id: string, product: Partial<InsertVendorProduct>): Promise<VendorProduct>;
  deleteVendorProduct(id: string): Promise<void>;
  incrementProductViews(id: string): Promise<void>;
  
  // Equipment Inquiries (goes to nick@washbizhub.com)
  getEquipmentInquiries(filters?: { status?: string; email?: string }): Promise<EquipmentInquiry[]>;
  getEquipmentInquiry(id: string): Promise<EquipmentInquiry | undefined>;
  createEquipmentInquiry(inquiry: InsertEquipmentInquiry): Promise<EquipmentInquiry>;
  updateEquipmentInquiry(id: string, inquiry: Partial<InsertEquipmentInquiry>): Promise<EquipmentInquiry>;
  
  // Platform-Wide Search
  searchContent(query: string, limit?: number): Promise<SearchIndex[]>;
  getSearchIndex(id: string): Promise<SearchIndex | undefined>;
  upsertSearchIndex(index: InsertSearchIndex): Promise<SearchIndex>;
  deleteSearchIndex(contentType: string, contentId: string): Promise<void>;
  incrementSearchPopularity(id: string): Promise<void>;
  
  // Search Analytics
  createSearchAnalytic(analytic: any): Promise<any>;
  getPopularSearches(limit?: number): Promise<{ query: string; count: number }[]>;
  
  // Email Subscribers
  getEmailSubscribers(filters?: { status?: string; tag?: string }): Promise<EmailSubscriber[]>;
  getEmailSubscriber(email: string): Promise<EmailSubscriber | undefined>;
  getEmailSubscriberById(id: string): Promise<EmailSubscriber | undefined>;
  createEmailSubscriber(subscriber: InsertEmailSubscriber): Promise<EmailSubscriber>;
  updateEmailSubscriber(email: string, subscriber: Partial<InsertEmailSubscriber>): Promise<EmailSubscriber>;
  unsubscribeEmail(email: string): Promise<void>;
  
  // ========== SEO SUITE ==========
  // SEO Projects
  getSeoProjects(userId?: string): Promise<SeoProject[]>;
  getSeoProject(id: string): Promise<SeoProject | undefined>;
  createSeoProject(project: InsertSeoProject): Promise<SeoProject>;
  updateSeoProject(id: string, project: Partial<InsertSeoProject>): Promise<SeoProject>;
  deleteSeoProject(id: string): Promise<void>;
  
  // SEO Audits
  getSeoAudits(projectId: string): Promise<SeoAudit[]>;
  getSeoAudit(id: string): Promise<SeoAudit | undefined>;
  getLatestSeoAudit(projectId: string): Promise<SeoAudit | undefined>;
  createSeoAudit(audit: InsertSeoAudit): Promise<SeoAudit>;
  
  // SEO Metrics
  getSeoMetrics(projectId: string, limit?: number): Promise<SeoMetric[]>;
  createSeoMetric(metric: InsertSeoMetric): Promise<SeoMetric>;
  
  // SEO Tasks
  getSeoTasks(projectId: string, filters?: { status?: string; priority?: string }): Promise<SeoTask[]>;
  getSeoTask(id: string): Promise<SeoTask | undefined>;
  createSeoTask(task: InsertSeoTask): Promise<SeoTask>;
  updateSeoTask(id: string, task: Partial<InsertSeoTask>): Promise<SeoTask>;
  deleteSeoTask(id: string): Promise<void>;
  
  // SEO Agent Templates
  getSeoAgentTemplates(filters?: { category?: string; isPremium?: boolean }): Promise<SeoAgentTemplate[]>;
  getSeoAgentTemplate(id: string): Promise<SeoAgentTemplate | undefined>;
  createSeoAgentTemplate(template: InsertSeoAgentTemplate): Promise<SeoAgentTemplate>;
  incrementAgentTemplateUsage(id: string): Promise<void>;
  
  // SEO Agents
  getSeoAgents(userId?: string, projectId?: string): Promise<SeoAgent[]>;
  getSeoAgent(id: string): Promise<SeoAgent | undefined>;
  createSeoAgent(agent: InsertSeoAgent): Promise<SeoAgent>;
  updateSeoAgent(id: string, agent: Partial<InsertSeoAgent>): Promise<SeoAgent>;
  deleteSeoAgent(id: string): Promise<void>;
  incrementAgentTasksCompleted(id: string): Promise<void>;
  
  // Domain Orders
  getDomainOrders(userId?: string): Promise<DomainOrder[]>;
  getDomainOrder(id: string): Promise<DomainOrder | undefined>;
  createDomainOrder(order: InsertDomainOrder): Promise<DomainOrder>;
  updateDomainOrder(id: string, order: Partial<InsertDomainOrder>): Promise<DomainOrder>;
  
  // SEO Indexing Jobs
  getSeoIndexingJobs(projectId: string): Promise<SeoIndexingJob[]>;
  getSeoIndexingJob(id: string): Promise<SeoIndexingJob | undefined>;
  createSeoIndexingJob(job: InsertSeoIndexingJob): Promise<SeoIndexingJob>;
  updateSeoIndexingJob(id: string, job: Partial<InsertSeoIndexingJob>): Promise<SeoIndexingJob>;
  
  // Platform Settings
  getPlatformSettings(category?: string): Promise<PlatformSetting[]>;
  getPlatformSetting(key: string): Promise<PlatformSetting | undefined>;
  upsertPlatformSetting(setting: InsertPlatformSetting): Promise<PlatformSetting>;
  deletePlatformSetting(key: string): Promise<void>;
  
  // Newsletter Campaigns
  getNewsletterCampaigns(filters?: { status?: string }): Promise<NewsletterCampaign[]>;
  getNewsletterCampaign(id: string): Promise<NewsletterCampaign | undefined>;
  createNewsletterCampaign(campaign: InsertNewsletterCampaign): Promise<NewsletterCampaign>;
  updateNewsletterCampaign(id: string, campaign: Partial<InsertNewsletterCampaign>): Promise<NewsletterCampaign>;
  deleteNewsletterCampaign(id: string): Promise<void>;
  
  // ==================== EMAIL ALERT SYSTEM ====================
  
  // Price Alerts - notify when product price drops below target
  getPriceAlerts(filters?: { email?: string; productASIN?: string; alertSent?: boolean }): Promise<PriceAlert[]>;
  getPriceAlert(id: string): Promise<PriceAlert | undefined>;
  createPriceAlert(alert: InsertPriceAlert): Promise<PriceAlert>;
  updatePriceAlert(id: string, alert: Partial<InsertPriceAlert>): Promise<PriceAlert>;
  deletePriceAlert(id: string): Promise<void>;
  markPriceAlertSent(id: string): Promise<void>;
  
  // Stock Alerts - notify when out-of-stock product becomes available
  getStockAlerts(filters?: { email?: string; productASIN?: string; alertSent?: boolean }): Promise<StockAlert[]>;
  getStockAlert(id: string): Promise<StockAlert | undefined>;
  createStockAlert(alert: InsertStockAlert): Promise<StockAlert>;
  deleteStockAlert(id: string): Promise<void>;
  markStockAlertSent(id: string): Promise<void>;
  
  // New Product Alerts - notify when new products added to category
  getNewProductAlerts(filters?: { email?: string; category?: string }): Promise<NewProductAlert[]>;
  getNewProductAlert(id: string): Promise<NewProductAlert | undefined>;
  createNewProductAlert(alert: InsertNewProductAlert): Promise<NewProductAlert>;
  deleteNewProductAlert(id: string): Promise<void>;
  
  // Deal Alerts - notify when products go on sale
  getDealAlerts(filters?: { email?: string }): Promise<DealAlert[]>;
  getDealAlert(id: string): Promise<DealAlert | undefined>;
  createDealAlert(alert: InsertDealAlert): Promise<DealAlert>;
  deleteDealAlert(id: string): Promise<void>;
  
  // Browse Abandonment - follow up when users view products but don't purchase
  getBrowseAbandonment(filters?: { sessionId?: string; email?: string; reminderSent?: boolean }): Promise<BrowseAbandonment[]>;
  createBrowseAbandonment(abandonment: InsertBrowseAbandonment): Promise<BrowseAbandonment>;
  updateBrowseAbandonment(id: string, abandonment: Partial<InsertBrowseAbandonment>): Promise<BrowseAbandonment>;
  markBrowseReminderSent(id: string): Promise<void>;
  
  // ==================== SECURITY: RATE LIMITING & EMAIL VERIFICATION ====================
  
  // Rate Limiting - Track and limit API requests per IP
  checkRateLimit(ipAddress: string, endpoint: string, maxRequests: number, windowHours: number): Promise<boolean>;
  recordRequest(ipAddress: string, endpoint: string, windowHours: number): Promise<void>;
  getRateLimitCount(ipAddress: string, endpoint: string, windowHours: number): Promise<number>;
  cleanupExpiredRateLimits(): Promise<void>;
  
  // Email Verification - Ensure users own the emails they register
  createEmailVerificationToken(token: InsertEmailVerificationToken): Promise<EmailVerificationToken>;
  getEmailVerificationToken(token: string): Promise<EmailVerificationToken | undefined>;
  markEmailVerified(token: string): Promise<void>;
  cleanupExpiredTokens(): Promise<void>;
  
  // ==================== SRA COMPANION SYSTEM ====================
  
  // Medications
  getMedications(userId: string): Promise<Medication[]>;
  getMedication(id: string): Promise<Medication | undefined>;
  createMedication(medication: InsertMedication): Promise<Medication>;
  updateMedication(id: string, medication: Partial<InsertMedication>): Promise<Medication>;
  deleteMedication(id: string): Promise<void>;
  
  // Medication Logs
  getMedicationLogs(userId: string, medicationId?: string): Promise<MedicationLog[]>;
  createMedicationLog(log: InsertMedicationLog): Promise<MedicationLog>;
  updateMedicationLog(id: string, log: Partial<InsertMedicationLog>): Promise<MedicationLog>;
  
  // Appointments
  getAppointments(userId: string): Promise<Appointment[]>;
  getAppointment(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment>;
  deleteAppointment(id: string): Promise<void>;
  
  // Exercises
  getExercises(userId: string): Promise<Exercise[]>;
  getExercise(id: string): Promise<Exercise | undefined>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;
  updateExercise(id: string, exercise: Partial<InsertExercise>): Promise<Exercise>;
  deleteExercise(id: string): Promise<void>;
  
  // Exercise Logs
  getExerciseLogs(userId: string, exerciseId?: string): Promise<ExerciseLog[]>;
  createExerciseLog(log: InsertExerciseLog): Promise<ExerciseLog>;
  
  // Daily Check-ins
  getDailyCheckins(userId: string, limit?: number): Promise<DailyCheckin[]>;
  getDailyCheckin(id: string): Promise<DailyCheckin | undefined>;
  getTodaysCheckin(userId: string): Promise<DailyCheckin | undefined>;
  createDailyCheckin(checkin: InsertDailyCheckin): Promise<DailyCheckin>;
  updateDailyCheckin(id: string, checkin: Partial<InsertDailyCheckin>): Promise<DailyCheckin>;
  
  // Recovery Goals
  getRecoveryGoals(userId: string): Promise<RecoveryGoal[]>;
  getRecoveryGoal(id: string): Promise<RecoveryGoal | undefined>;
  createRecoveryGoal(goal: InsertRecoveryGoal): Promise<RecoveryGoal>;
  updateRecoveryGoal(id: string, goal: Partial<InsertRecoveryGoal>): Promise<RecoveryGoal>;
  deleteRecoveryGoal(id: string): Promise<void>;
  
  // Progress Milestones
  getProgressMilestones(userId: string): Promise<ProgressMilestone[]>;
  getProgressMilestone(id: string): Promise<ProgressMilestone | undefined>;
  createProgressMilestone(milestone: InsertProgressMilestone): Promise<ProgressMilestone>;
  
  // AI Companion Settings
  getAiCompanionSettings(userId: string): Promise<AiCompanionSettings | undefined>;
  createOrUpdateAiCompanionSettings(settings: InsertAiCompanionSettings): Promise<AiCompanionSettings>;
  
  // AI Companion Chats
  getAiCompanionChats(userId: string, limit?: number): Promise<AiCompanionChat[]>;
  createAiCompanionChat(chat: InsertAiCompanionChat): Promise<AiCompanionChat>;
  
  // ==================== SRA FACTORY/GHOSTWRITING ====================
  
  // Voice Profiles
  getVoiceProfiles(userId: string): Promise<VoiceProfile[]>;
  getVoiceProfile(id: string): Promise<VoiceProfile | undefined>;
  createVoiceProfile(profile: InsertVoiceProfile): Promise<VoiceProfile>;
  updateVoiceProfile(id: string, profile: Partial<InsertVoiceProfile>): Promise<VoiceProfile>;
  deleteVoiceProfile(id: string): Promise<void>;
  
  // Ghostwriting Projects
  getGhostwritingProjects(userId: string): Promise<GhostwritingProject[]>;
  getGhostwritingProject(id: string): Promise<GhostwritingProject | undefined>;
  createGhostwritingProject(project: InsertGhostwritingProject): Promise<GhostwritingProject>;
  updateGhostwritingProject(id: string, project: Partial<InsertGhostwritingProject>): Promise<GhostwritingProject>;
  deleteGhostwritingProject(id: string): Promise<void>;
  
  // Ghostwriting Chapters (manuscripts)
  getGhostwritingChapters(projectId: string): Promise<GhostwritingChapter[]>;
  getGhostwritingChapter(id: string): Promise<GhostwritingChapter | undefined>;
  createGhostwritingChapter(chapter: InsertGhostwritingChapter): Promise<GhostwritingChapter>;
  updateGhostwritingChapter(id: string, chapter: Partial<InsertGhostwritingChapter>): Promise<GhostwritingChapter>;
  
  // Industry Knowledge Bases
  getIndustryKnowledgeBases(): Promise<IndustryKnowledgeBase[]>;
  getIndustryKnowledgeBase(id: string): Promise<IndustryKnowledgeBase | undefined>;
  createIndustryKnowledgeBase(kb: InsertIndustryKnowledgeBase): Promise<IndustryKnowledgeBase>;
  
  // Content Pipelines
  getContentPipelines(userId: string): Promise<ContentPipeline[]>;
  getContentPipeline(id: string): Promise<ContentPipeline | undefined>;
  createContentPipeline(pipeline: InsertContentPipeline): Promise<ContentPipeline>;
  updateContentPipeline(id: string, pipeline: Partial<InsertContentPipeline>): Promise<ContentPipeline>;
  
  // Pipeline Runs
  getPipelineRuns(pipelineId: string): Promise<PipelineRun[]>;
  getPipelineRun(id: string): Promise<PipelineRun | undefined>;
  createPipelineRun(run: InsertPipelineRun): Promise<PipelineRun>;
  updatePipelineRun(id: string, run: Partial<InsertPipelineRun>): Promise<PipelineRun>;
  
  // Indexing Events
  getIndexingEvents(userId?: string): Promise<IndexingEvent[]>;
  getIndexingEvent(id: string): Promise<IndexingEvent | undefined>;
  createIndexingEvent(event: InsertIndexingEvent): Promise<IndexingEvent>;
  updateIndexingEvent(id: string, event: Partial<InsertIndexingEvent>): Promise<IndexingEvent>;
  
  // ==================== SRA MARKETPLACE ====================
  
  // Marketplace Listings
  getMarketplaceListings(filters?: { userId?: string; category?: string; status?: string }): Promise<MarketplaceListing[]>;
  getMarketplaceListing(id: string): Promise<MarketplaceListing | undefined>;
  getMarketplaceListingBySlug(slug: string): Promise<MarketplaceListing | undefined>;
  createMarketplaceListing(listing: InsertMarketplaceListing): Promise<MarketplaceListing>;
  updateMarketplaceListing(id: string, listing: Partial<InsertMarketplaceListing>): Promise<MarketplaceListing>;
  deleteMarketplaceListing(id: string): Promise<void>;
  
  // ==================== BUYER ENGAGEMENT SYSTEM ====================
  
  // Saved Searches with Email Alerts
  getSavedSearches(userId: string): Promise<SavedSearch[]>;
  getSavedSearch(id: string): Promise<SavedSearch | undefined>;
  createSavedSearch(search: InsertSavedSearch): Promise<SavedSearch>;
  updateSavedSearch(id: string, search: Partial<InsertSavedSearch>): Promise<SavedSearch>;
  deleteSavedSearch(id: string): Promise<void>;
  getSavedSearchesForAlerts(frequency: string): Promise<SavedSearch[]>;
  recordSavedSearchAlert(savedSearchId: string, listingId: string): Promise<SavedSearchAlert>;
  hasAlertBeenSent(savedSearchId: string, listingId: string): Promise<boolean>;
  
  // Favorite Listings (Buyer Watchlist)
  getFavoriteListings(userId: string): Promise<FavoriteListing[]>;
  getFavoriteListingsWithDetails(userId: string): Promise<(FavoriteListing & { listing: Listing })[]>;
  addFavoriteListing(favorite: InsertFavoriteListing): Promise<FavoriteListing>;
  removeFavoriteListing(userId: string, listingId: string): Promise<void>;
  isListingFavorited(userId: string, listingId: string): Promise<boolean>;
  updateFavoriteNotes(userId: string, listingId: string, notes: string): Promise<FavoriteListing>;
  
  // Buyer-Seller Messaging
  getMessageThreads(userId: string, role: 'buyer' | 'seller'): Promise<BuyerMessageThread[]>;
  getMessageThread(id: string): Promise<BuyerMessageThread | undefined>;
  getMessageThreadByListing(listingId: string, buyerId: string): Promise<BuyerMessageThread | undefined>;
  createMessageThread(thread: InsertBuyerMessageThread): Promise<BuyerMessageThread>;
  getMessages(threadId: string): Promise<BuyerMessage[]>;
  sendMessage(message: InsertBuyerMessage): Promise<BuyerMessage>;
  markMessagesAsRead(threadId: string, userId: string): Promise<void>;
  getUnreadMessageCount(userId: string, role: 'buyer' | 'seller'): Promise<number>;
  
  // Due Diligence Tasks
  getDueDiligenceTasks(ndaRequestId: string): Promise<DueDiligenceTask[]>;
  getDueDiligenceTask(id: string): Promise<DueDiligenceTask | undefined>;
  createDueDiligenceTask(task: InsertDueDiligenceTask): Promise<DueDiligenceTask>;
  updateDueDiligenceTask(id: string, task: Partial<InsertDueDiligenceTask>): Promise<DueDiligenceTask>;
  deleteDueDiligenceTask(id: string): Promise<void>;
  createDefaultDueDiligenceTasks(ndaRequestId: string): Promise<DueDiligenceTask[]>;
  
  // Listing Comparisons
  getListingComparisons(userId: string): Promise<ListingComparison[]>;
  getListingComparison(id: string): Promise<ListingComparison | undefined>;
  createListingComparison(comparison: InsertListingComparison): Promise<ListingComparison>;
  updateListingComparison(id: string, comparison: Partial<InsertListingComparison>): Promise<ListingComparison>;
  deleteListingComparison(id: string): Promise<void>;
  
  // Buyer Listing History
  trackListingView(userId: string, listingId: string, timeSpent?: number): Promise<BuyerListingHistory>;
  getBuyerListingHistory(userId: string, limit?: number): Promise<BuyerListingHistory[]>;
  getRecentlyViewedListings(userId: string, limit?: number): Promise<(BuyerListingHistory & { listing: Listing })[]>;
  
  // ==================== DESIGN CONSULTING SERVICES ====================
  
  // Design Service Catalog
  getDesignServices(): Promise<DesignServiceCatalog[]>;
  getDesignService(id: string): Promise<DesignServiceCatalog | undefined>;
  getDesignServiceByKey(serviceKey: string): Promise<DesignServiceCatalog | undefined>;
  createDesignService(service: InsertDesignServiceCatalog): Promise<DesignServiceCatalog>;
  updateDesignService(id: string, service: Partial<InsertDesignServiceCatalog>): Promise<DesignServiceCatalog>;
  
  // Design Quotes
  getDesignQuotes(userId?: string): Promise<DesignQuote[]>;
  getDesignQuote(id: string): Promise<DesignQuote | undefined>;
  getDesignQuoteByNumber(quoteNumber: string): Promise<DesignQuote | undefined>;
  createDesignQuote(quote: InsertDesignQuote): Promise<DesignQuote>;
  updateDesignQuote(id: string, quote: Partial<InsertDesignQuote>): Promise<DesignQuote>;
  
  // Design Orders
  getDesignOrders(userId?: string): Promise<DesignOrder[]>;
  getDesignOrder(id: string): Promise<DesignOrder | undefined>;
  getDesignOrderByNumber(orderNumber: string): Promise<DesignOrder | undefined>;
  getDesignOrderByStripeSession(sessionId: string): Promise<DesignOrder | undefined>;
  createDesignOrder(order: InsertDesignOrder): Promise<DesignOrder>;
  updateDesignOrder(id: string, order: Partial<InsertDesignOrder>): Promise<DesignOrder>;
  
  // ==================== PROFILE SYSTEM ====================
  
  // User Profiles
  getProfileByUsername(username: string): Promise<UserProfile | undefined>;
  getProfileByUserId(userId: string): Promise<UserProfile | undefined>;
  createOrUpdateProfile(userId: string, data: Partial<InsertUserProfile>): Promise<UserProfile>;
  incrementProfileViews(userId: string): Promise<void>;
  
  // Social Links
  getUserSocialLinks(userId: string): Promise<UserSocialLink[]>;
  updateUserSocialLinks(userId: string, links: InsertUserSocialLink[]): Promise<UserSocialLink[]>;
  
  // Follow System
  followUser(followerId: string, followingId: string): Promise<UserConnection>;
  unfollowUser(followerId: string, followingId: string): Promise<void>;
  getFollowers(userId: string, limit?: number, offset?: number): Promise<{ followers: User[]; total: number }>;
  getFollowing(userId: string, limit?: number, offset?: number): Promise<{ following: User[]; total: number }>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;
  
  // Activity Feed
  getActivityFeed(userId: string, limit?: number, offset?: number): Promise<{ activities: ActivityEvent[]; total: number }>;
  createActivityEvent(event: InsertActivityEvent): Promise<ActivityEvent>;
  
  // ==================== DASHBOARD LAYOUTS ====================
  getDashboardLayouts(userId: string): Promise<DashboardLayout[]>;
  getDashboardLayout(id: string): Promise<DashboardLayout | undefined>;
  getDefaultDashboardLayout(userId: string): Promise<DashboardLayout | undefined>;
  createDashboardLayout(layout: InsertDashboardLayout): Promise<DashboardLayout>;
  updateDashboardLayout(id: string, layout: Partial<InsertDashboardLayout>): Promise<DashboardLayout>;
  deleteDashboardLayout(id: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private designs: Map<string, Design>;
  private cleanbiScores: Map<string, CleanbiScore>;
  private cleanbiReports: Map<string, CleanbiReport>;
  private blogPosts: Map<string, BlogPost>;
  private calculatorScenarios: Map<string, CalculatorScenario>;
  private vendors: Map<string, Vendor>;
  private resourcePartners: Map<string, ResourcePartner> = new Map();
  private parts: Map<string, Part>;
  private affiliates: Map<string, Affiliate>;
  private laundromats: Map<string, Laundromat>;
  private siteProjects: Map<string, SiteProject>;
  private sitePages: Map<string, SitePage>;
  private pageSections: Map<string, PageSection>;
  private websiteTemplates: Map<string, WebsiteTemplate>;

  constructor() {
    this.users = new Map();
    this.designs = new Map();
    this.cleanbiScores = new Map();
    this.cleanbiReports = new Map();
    this.blogPosts = new Map();
    this.calculatorScenarios = new Map();
    this.vendors = new Map();
    this.parts = new Map();
    this.affiliates = new Map();
    this.laundromats = new Map();
    this.siteProjects = new Map();
    this.sitePages = new Map();
    this.pageSections = new Map();
    this.websiteTemplates = new Map();
    
    // Seed templates on initialization
    this.seedTemplates();
  }
  
  private async seedTemplates() {
    // Dynamically import templates to avoid circular dependencies
    const { laundromatTemplates } = await import("./seed-templates");
    
    for (const template of laundromatTemplates) {
      await this.createWebsiteTemplate(template);
    }
  }

  // Users (Replit Auth compatible)
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email
    );
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => (user as any).googleId === googleId
    );
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existing = userData.id ? await this.getUser(userData.id) : null;
    
    const user: User = {
      id: userData.id || randomUUID(),
      email: userData.email || null,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      phone: existing?.phone || null,
      bio: existing?.bio || null,
      timezone: existing?.timezone || "America/New_York",
      companyName: existing?.companyName || null,
      role: existing?.role || null,
      industry: existing?.industry || null,
      numberOfLocations: existing?.numberOfLocations || 1,
      preferredCurrency: existing?.preferredCurrency || "USD",
      preferredLanguage: existing?.preferredLanguage || "en",
      isPro: existing?.isPro || false,
      stripeCustomerId: existing?.stripeCustomerId || null,
      stripeSubscriptionId: existing?.stripeSubscriptionId || null,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    
    this.users.set(user.id, user);
    return user;
  }

  async updateUserStripeInfo(
    userId: string,
    stripeCustomerId: string,
    stripeSubscriptionId: string
  ): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updated: User = {
      ...user,
      isPro: true,
      stripeCustomerId,
      stripeSubscriptionId,
    };
    this.users.set(userId, updated);
    return updated;
  }

  // Email/Password Authentication Methods
  async createUserWithPassword(
    email: string, 
    passwordHash: string, 
    firstName?: string, 
    lastName?: string
  ): Promise<User> {
    const id = randomUUID();
    const user: User = {
      id,
      email,
      passwordHash,
      firstName: firstName || null,
      lastName: lastName || null,
      profileImageUrl: null,
      username: null,
      phone: null,
      bio: null,
      tagline: null,
      timezone: "America/New_York",
      companyName: null,
      role: null,
      industry: null,
      numberOfLocations: 1,
      preferredCurrency: "USD",
      preferredLanguage: "en",
      isPro: false,
      isAdmin: false,
      subscriptionTier: "free",
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      trialEndDate: null,
      aiConsultantTier: "free",
      aiMonthlyQuota: 10,
      aiMessagesUsed: 0,
      aiQuotaResetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      cleanbiQuotaResetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      onboardingCompleted: false,
      onboardingStep: 0,
      onboardingChecklist: null,
      referralCode: null,
      referredBy: null,
      emailVerified: false,
      emailVerificationToken: null,
      emailVerificationExpires: null,
      passwordResetToken: null,
      passwordResetExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updated: User = { ...user, passwordHash, updatedAt: new Date() };
    this.users.set(userId, updated);
  }

  // Magic Link Token Methods
  async setMagicLinkToken(email: string, token: string, expires: Date): Promise<void> {
    const user = await this.getUserByEmail(email);
    if (!user) throw new Error("User not found");
    
    const updated: User = { 
      ...user, 
      emailVerificationToken: token, 
      emailVerificationExpires: expires,
      updatedAt: new Date() 
    };
    this.users.set(user.id, updated);
  }

  async verifyMagicLinkToken(token: string): Promise<User | undefined> {
    const users = Array.from(this.users.values());
    return users.find(u => u.emailVerificationToken === token && 
      u.emailVerificationExpires && new Date() < u.emailVerificationExpires);
  }

  // Password Reset Token Methods
  async setPasswordResetToken(email: string, token: string, expires: Date): Promise<void> {
    const user = await this.getUserByEmail(email);
    if (!user) throw new Error("User not found");
    
    const updated: User = { 
      ...user, 
      passwordResetToken: token, 
      passwordResetExpires: expires,
      updatedAt: new Date() 
    };
    this.users.set(user.id, updated);
  }

  async verifyPasswordResetToken(token: string): Promise<User | undefined> {
    const users = Array.from(this.users.values());
    return users.find(u => u.passwordResetToken === token && 
      u.passwordResetExpires && new Date() < u.passwordResetExpires);
  }

  // Email Verification Token Methods
  async setEmailVerificationToken(userId: string, token: string, expires: Date): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updated: User = { 
      ...user, 
      emailVerificationToken: token, 
      emailVerificationExpires: expires,
      updatedAt: new Date() 
    };
    this.users.set(userId, updated);
  }

  async verifyEmailToken(token: string): Promise<User | undefined> {
    const users = Array.from(this.users.values());
    return users.find(u => u.emailVerificationToken === token && 
      u.emailVerificationExpires && new Date() < u.emailVerificationExpires);
  }

  async markEmailVerified(userId: string): Promise<void> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    const updated: User = { 
      ...user, 
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
      updatedAt: new Date() 
    };
    this.users.set(userId, updated);
  }

  // Designs
  async getDesigns(userId?: string): Promise<Design[]> {
    const designs = Array.from(this.designs.values());
    if (userId) {
      return designs.filter((d) => d.userId === userId);
    }
    return designs;
  }

  async getDesign(id: string): Promise<Design | undefined> {
    return this.designs.get(id);
  }

  async createDesign(design: InsertDesign): Promise<Design> {
    const id = randomUUID();
    const newDesign: Design = {
      ...design,
      id,
      createdAt: new Date(),
    } as Design;
    this.designs.set(id, newDesign);
    return newDesign;
  }

  async updateDesign(id: string, design: Partial<InsertDesign>): Promise<Design> {
    const existing = await this.getDesign(id);
    if (!existing) throw new Error("Design not found");
    
    const updated: Design = { ...existing, ...design } as Design;
    this.designs.set(id, updated);
    return updated;
  }

  async deleteDesign(id: string): Promise<void> {
    this.designs.delete(id);
  }

  // Site Projects (Website Builder)
  async getSiteProjects(userId?: string): Promise<SiteProject[]> {
    const projects = Array.from(this.siteProjects.values());
    if (userId) {
      return projects.filter((p) => p.userId === userId);
    }
    return projects.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  async getSiteProject(id: string): Promise<SiteProject | undefined> {
    return this.siteProjects.get(id);
  }

  async getSiteProjectBySubdomain(subdomain: string): Promise<SiteProject | undefined> {
    return Array.from(this.siteProjects.values()).find((p) => p.subdomain === subdomain);
  }

  async createSiteProject(project: InsertSiteProject): Promise<SiteProject> {
    const id = randomUUID();
    const now = new Date();
    const newProject: SiteProject = {
      ...project,
      id,
      createdAt: now,
      updatedAt: now,
    } as SiteProject;
    this.siteProjects.set(id, newProject);
    return newProject;
  }

  async updateSiteProject(id: string, project: Partial<InsertSiteProject>): Promise<SiteProject> {
    const existing = await this.getSiteProject(id);
    if (!existing) throw new Error("Site project not found");
    
    const updated: SiteProject = {
      ...existing,
      ...project,
      updatedAt: new Date(),
    } as SiteProject;
    this.siteProjects.set(id, updated);
    return updated;
  }

  async deleteSiteProject(id: string): Promise<void> {
    // Also delete associated pages and sections
    const pages = Array.from(this.sitePages.values()).filter((p) => p.projectId === id);
    pages.forEach((page) => {
      const sections = Array.from(this.pageSections.values()).filter((s) => s.pageId === page.id);
      sections.forEach((section) => this.pageSections.delete(section.id));
      this.sitePages.delete(page.id);
    });
    this.siteProjects.delete(id);
  }

  // Site Pages
  async getSitePages(projectId: string): Promise<SitePage[]> {
    return Array.from(this.sitePages.values())
      .filter((p) => p.projectId === projectId)
      .sort((a, b) => a.order - b.order);
  }

  async getSitePage(id: string): Promise<SitePage | undefined> {
    return this.sitePages.get(id);
  }

  async createSitePage(page: InsertSitePage): Promise<SitePage> {
    const id = randomUUID();
    const newPage: SitePage = {
      ...page,
      id,
      createdAt: new Date(),
    } as SitePage;
    this.sitePages.set(id, newPage);
    return newPage;
  }

  async updateSitePage(id: string, page: Partial<InsertSitePage>): Promise<SitePage> {
    const existing = await this.getSitePage(id);
    if (!existing) throw new Error("Site page not found");
    
    const updated: SitePage = { ...existing, ...page } as SitePage;
    this.sitePages.set(id, updated);
    return updated;
  }

  async deleteSitePage(id: string): Promise<void> {
    // Also delete associated sections
    const sections = Array.from(this.pageSections.values()).filter((s) => s.pageId === id);
    sections.forEach((section) => this.pageSections.delete(section.id));
    this.sitePages.delete(id);
  }

  // Page Sections
  async getPageSections(pageId: string): Promise<PageSection[]> {
    return Array.from(this.pageSections.values())
      .filter((s) => s.pageId === pageId)
      .sort((a, b) => a.order - b.order);
  }

  async getPageSection(id: string): Promise<PageSection | undefined> {
    return this.pageSections.get(id);
  }

  async createPageSection(section: InsertPageSection): Promise<PageSection> {
    const id = randomUUID();
    const newSection: PageSection = {
      ...section,
      id,
    } as PageSection;
    this.pageSections.set(id, newSection);
    return newSection;
  }

  async updatePageSection(id: string, section: Partial<InsertPageSection>): Promise<PageSection> {
    const existing = await this.getPageSection(id);
    if (!existing) throw new Error("Page section not found");
    
    const updated: PageSection = { ...existing, ...section } as PageSection;
    this.pageSections.set(id, updated);
    return updated;
  }

  async deletePageSection(id: string): Promise<void> {
    this.pageSections.delete(id);
  }

  // Website Templates
  async getWebsiteTemplates(filters?: { industry?: string; category?: string; isPro?: boolean }): Promise<WebsiteTemplate[]> {
    let templates = Array.from(this.websiteTemplates.values());
    
    if (filters?.industry) {
      templates = templates.filter((t) => t.industry === filters.industry);
    }
    if (filters?.category) {
      templates = templates.filter((t) => t.category === filters.category);
    }
    if (filters?.isPro !== undefined) {
      templates = templates.filter((t) => t.isPro === filters.isPro);
    }
    
    return templates.sort((a, b) => b.useCount - a.useCount);
  }

  async getWebsiteTemplate(id: string): Promise<WebsiteTemplate | undefined> {
    return this.websiteTemplates.get(id);
  }

  async createWebsiteTemplate(template: InsertWebsiteTemplate): Promise<WebsiteTemplate> {
    const id = randomUUID();
    const newTemplate: WebsiteTemplate = {
      ...template,
      id,
      useCount: 0,
      rating: "0",
      createdAt: new Date(),
    } as WebsiteTemplate;
    this.websiteTemplates.set(id, newTemplate);
    return newTemplate;
  }

  async incrementTemplateUseCount(id: string): Promise<void> {
    const template = await this.getWebsiteTemplate(id);
    if (template) {
      const updated = { ...template, useCount: template.useCount + 1 };
      this.websiteTemplates.set(id, updated);
    }
  }

  // CLEANBI Scores
  async getCleanbiScores(userId?: string): Promise<CleanbiScore[]> {
    const scores = Array.from(this.cleanbiScores.values());
    if (userId) {
      return scores.filter((s) => s.userId === userId);
    }
    return scores;
  }

  async getCleanbiScore(id: string): Promise<CleanbiScore | undefined> {
    return this.cleanbiScores.get(id);
  }

  async createCleanbiScore(score: InsertCleanbiScore): Promise<CleanbiScore> {
    const id = randomUUID();
    const newScore: CleanbiScore = {
      ...score,
      id,
      createdAt: new Date(),
    } as CleanbiScore;
    this.cleanbiScores.set(id, newScore);
    return newScore;
  }

  // CLEANBI Reports (Premium PDF Reports)
  async getCleanbiReports(userId?: string): Promise<CleanbiReport[]> {
    const reports = Array.from(this.cleanbiReports.values());
    if (userId) {
      return reports.filter((r) => r.userId === userId);
    }
    return reports.sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getCleanbiReport(id: string): Promise<CleanbiReport | undefined> {
    return this.cleanbiReports.get(id);
  }

  async getCleanbiReportByStripeSession(sessionId: string): Promise<CleanbiReport | undefined> {
    return Array.from(this.cleanbiReports.values()).find((r) => r.stripeSessionId === sessionId);
  }

  async createCleanbiReport(report: InsertCleanbiReport): Promise<CleanbiReport> {
    const id = randomUUID();
    const newReport: CleanbiReport = {
      ...report,
      id,
      createdAt: new Date(),
      completedAt: null,
    } as CleanbiReport;
    this.cleanbiReports.set(id, newReport);
    return newReport;
  }

  async updateCleanbiReport(id: string, report: Partial<InsertCleanbiReport>): Promise<CleanbiReport> {
    const existing = await this.getCleanbiReport(id);
    if (!existing) throw new Error("CLEANBI Report not found");
    const updated = { ...existing, ...report } as CleanbiReport;
    this.cleanbiReports.set(id, updated);
    return updated;
  }

  // Blog Posts
  async getBlogTagCounts(): Promise<{ tag: string; count: number }[]> { return []; }
  async getBlogPosts(filters?: { type?: string; category?: string; tag?: string; status?: string }): Promise<BlogPost[]> {
    let posts = Array.from(this.blogPosts.values());
    
    if (filters?.type) {
      posts = posts.filter((p) => p.type === filters.type);
    }
    if (filters?.category) {
      posts = posts.filter((p) => p.category === filters.category);
    }
    
    return posts.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getBlogPost(id: string): Promise<BlogPost | undefined> {
    return this.blogPosts.get(id);
  }

  async getBlogPostBySlug(slug: string): Promise<BlogPost | undefined> {
    return Array.from(this.blogPosts.values()).find(post => post.slug === slug);
  }

  async getBlogPostsBySubcategory(subcategory: string): Promise<BlogPost[]> {
    return Array.from(this.blogPosts.values())
      .filter(post => post.subcategory === subcategory)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getBlogPostsBySubcategoryPrefix(prefix: string): Promise<BlogPost[]> {
    return Array.from(this.blogPosts.values())
      .filter(post => post.subcategory?.startsWith(prefix))
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async createBlogPost(post: InsertBlogPost): Promise<BlogPost> {
    const id = randomUUID();
    const newPost: BlogPost = {
      ...post,
      id,
      views: 0,
      createdAt: new Date(),
    } as BlogPost;
    this.blogPosts.set(id, newPost);
    return newPost;
  }

  async updateBlogPost(id: string, post: Partial<InsertBlogPost>): Promise<BlogPost> {
    const existing = await this.getBlogPost(id);
    if (!existing) throw new Error("Blog post not found");
    
    const updated: BlogPost = { ...existing, ...post } as BlogPost;
    this.blogPosts.set(id, updated);
    return updated;
  }

  async deleteBlogPost(id: string): Promise<void> {
    this.blogPosts.delete(id);
  }

  async incrementBlogViews(id: string): Promise<void> {
    const post = await this.getBlogPost(id);
    if (post) {
      post.views += 1;
      this.blogPosts.set(id, post);
    }
  }

  async incrementBlogOrganicTraffic(id: string): Promise<void> {
    const post = await this.getBlogPost(id);
    if (post) {
      post.organicTraffic += 1;
      this.blogPosts.set(id, post);
    }
  }

  async incrementBlogConversions(id: string): Promise<void> {
    const post = await this.getBlogPost(id);
    if (post) {
      post.conversions += 1;
      this.blogPosts.set(id, post);
    }
  }

  // Calculator Scenarios
  async getCalculatorScenarios(userId?: string): Promise<CalculatorScenario[]> {
    const scenarios = Array.from(this.calculatorScenarios.values());
    if (userId) {
      return scenarios.filter((s) => s.userId === userId);
    }
    return scenarios.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getCalculatorScenario(id: string): Promise<CalculatorScenario | undefined> {
    return this.calculatorScenarios.get(id);
  }

  async createCalculatorScenario(scenario: InsertCalculatorScenario): Promise<CalculatorScenario> {
    const id = randomUUID();
    const newScenario: CalculatorScenario = {
      ...scenario,
      id,
      createdAt: new Date(),
    } as CalculatorScenario;
    this.calculatorScenarios.set(id, newScenario);
    return newScenario;
  }

  async deleteCalculatorScenario(id: string): Promise<void> {
    this.calculatorScenarios.delete(id);
  }

  // Vendors
  async getVendors(category?: string): Promise<Vendor[]> {
    const vendors = Array.from(this.vendors.values());
    if (category) {
      return vendors.filter((v) => v.category === category);
    }
    return vendors;
  }

  async getVendor(id: string): Promise<Vendor | undefined> {
    return this.vendors.get(id);
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const id = randomUUID();
    const newVendor: Vendor = {
      ...vendor,
      id,
      rating: "0",
      totalReviews: 0,
      createdAt: new Date(),
    } as Vendor;
    this.vendors.set(id, newVendor);
    return newVendor;
  }

  // Resource Partners
  async getResourcePartners(opts?: { includeInactive?: boolean }): Promise<ResourcePartner[]> {
    const all = Array.from(this.resourcePartners.values());
    const filtered = opts?.includeInactive ? all : all.filter((p) => p.active);
    return filtered.sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getResourcePartner(id: string): Promise<ResourcePartner | undefined> {
    return this.resourcePartners.get(id);
  }

  async createResourcePartner(partner: InsertResourcePartner): Promise<ResourcePartner> {
    const id = randomUUID();
    const newPartner: ResourcePartner = {
      ...partner,
      id,
      createdAt: new Date(),
    } as ResourcePartner;
    this.resourcePartners.set(id, newPartner);
    return newPartner;
  }

  async updateResourcePartner(id: string, partner: Partial<InsertResourcePartner>): Promise<ResourcePartner> {
    const existing = this.resourcePartners.get(id);
    if (!existing) throw new Error("Resource partner not found");
    const updated = { ...existing, ...partner } as ResourcePartner;
    this.resourcePartners.set(id, updated);
    return updated;
  }

  async deleteResourcePartner(id: string): Promise<void> {
    this.resourcePartners.delete(id);
  }

  // Parts
  async getParts(filters?: { category?: string; vendorId?: string }): Promise<Part[]> {
    let parts = Array.from(this.parts.values());
    
    if (filters?.category) {
      parts = parts.filter((p) => p.category === filters.category);
    }
    if (filters?.vendorId) {
      parts = parts.filter((p) => p.vendorId === filters.vendorId);
    }
    
    return parts;
  }

  async getPart(id: string): Promise<Part | undefined> {
    return this.parts.get(id);
  }

  async createPart(part: InsertPart): Promise<Part> {
    const id = randomUUID();
    const newPart: Part = { ...part, id } as Part;
    this.parts.set(id, newPart);
    return newPart;
  }

  // Affiliates
  async getAffiliates(userId?: string): Promise<Affiliate[]> {
    const affiliates = Array.from(this.affiliates.values());
    if (userId) {
      return affiliates.filter((a) => a.userId === userId);
    }
    return affiliates;
  }

  async getAffiliate(id: string): Promise<Affiliate | undefined> {
    return this.affiliates.get(id);
  }

  async getAffiliateByCode(code: string): Promise<Affiliate | undefined> {
    return Array.from(this.affiliates.values()).find((a) => a.affiliateCode === code);
  }

  async createAffiliate(affiliate: InsertAffiliate): Promise<Affiliate> {
    const id = randomUUID();
    const newAffiliate: Affiliate = {
      ...affiliate,
      id,
      totalClicks: 0,
      totalSales: 0,
      totalEarnings: "0",
      createdAt: new Date(),
    } as Affiliate;
    this.affiliates.set(id, newAffiliate);
    return newAffiliate;
  }

  async trackAffiliateClick(click: InsertAffiliateClick): Promise<AffiliateClick> {
    const id = randomUUID();
    const newClick: AffiliateClick = {
      ...click,
      id,
      clickedAt: new Date(),
      convertedToSale: false,
    } as AffiliateClick;
    
    // Increment affiliate clicks if affiliateId provided
    if (click.affiliateId) {
      const affiliate = await this.getAffiliate(click.affiliateId);
      if (affiliate) {
        affiliate.totalClicks += 1;
        this.affiliates.set(click.affiliateId, affiliate);
      }
    }
    
    return newClick;
  }

  async trackAffiliateSale(affiliateId: string, saleAmount: number): Promise<void> {
    const affiliate = await this.getAffiliate(affiliateId);
    if (affiliate) {
      affiliate.totalSales += 1;
      const commission = (saleAmount * parseFloat(affiliate.commissionRate as string)) / 100;
      affiliate.totalEarnings = (parseFloat(affiliate.totalEarnings as string) + commission).toString();
      this.affiliates.set(affiliateId, affiliate);
    }
  }

  // Laundromats
  async getLaundromats(filters?: { city?: string; state?: string; zipCode?: string }): Promise<Laundromat[]> {
    let laundromats = Array.from(this.laundromats.values());
    
    if (filters?.city) {
      laundromats = laundromats.filter((l) => 
        l.city.toLowerCase().includes(filters.city!.toLowerCase())
      );
    }
    if (filters?.state) {
      laundromats = laundromats.filter((l) => l.state === filters.state);
    }
    if (filters?.zipCode) {
      laundromats = laundromats.filter((l) => l.zipCode === filters.zipCode);
    }
    
    return laundromats;
  }

  async getLaundromat(id: string): Promise<Laundromat | undefined> {
    return this.laundromats.get(id);
  }

  async createLaundromat(laundromat: InsertLaundromat): Promise<Laundromat> {
    const id = randomUUID();
    const newLaundromat: Laundromat = { ...laundromat, id } as Laundromat;
    this.laundromats.set(id, newLaundromat);
    return newLaundromat;
  }
  
  // Stubs for premium features (not implemented in MemStorage)
  async getCourses(): Promise<Course[]> { return []; }
  async getCourse(): Promise<Course | undefined> { return undefined; }
  async createCourse(): Promise<Course> { throw new Error("Use DbStorage for premium features"); }
  async updateCourse(): Promise<Course> { throw new Error("Use DbStorage for premium features"); }
  
  async getLessons(): Promise<Lesson[]> { return []; }
  async getLesson(): Promise<Lesson | undefined> { return undefined; }
  async createLesson(): Promise<Lesson> { throw new Error("Use DbStorage for premium features"); }
  async updateLesson(): Promise<Lesson> { throw new Error("Use DbStorage for premium features"); }
  
  async getEnrollments(): Promise<Enrollment[]> { return []; }
  async getEnrollment(): Promise<Enrollment | undefined> { return undefined; }
  async createEnrollment(): Promise<Enrollment> { throw new Error("Use DbStorage for premium features"); }
  async updateEnrollmentProgress(): Promise<Enrollment> { throw new Error("Use DbStorage for premium features"); }
  
  async getBookChapters(): Promise<BookChapter[]> { return []; }
  async getBookChapter(): Promise<BookChapter | undefined> { return undefined; }
  async createBookChapter(): Promise<BookChapter> { throw new Error("Use DbStorage for premium features"); }
  
  async getUserBookAccess(): Promise<BookAccess | undefined> { return undefined; }
  async createBookAccess(): Promise<BookAccess> { throw new Error("Use DbStorage for premium features"); }
  
  async getAiBlogTasks(): Promise<AiBlogTask[]> { return []; }
  async getAiBlogTask(): Promise<AiBlogTask | undefined> { return undefined; }
  async createAiBlogTask(): Promise<AiBlogTask> { throw new Error("Use DbStorage for premium features"); }
  async updateAiBlogTask(): Promise<AiBlogTask> { throw new Error("Use DbStorage for premium features"); }
  
  async getSeoKeywords(): Promise<SeoKeyword[]> { return []; }
  async getSeoKeyword(): Promise<SeoKeyword | undefined> { return undefined; }
  async createSeoKeyword(): Promise<SeoKeyword> { throw new Error("Use DbStorage for premium features"); }
  
  async getCompetitorAnalyses(): Promise<CompetitorAnalysis[]> { return []; }
  async getCompetitorAnalysis(): Promise<CompetitorAnalysis | undefined> { return undefined; }
  async createCompetitorAnalysis(): Promise<CompetitorAnalysis> { throw new Error("Use DbStorage for premium features"); }
  
  async getConsultations(): Promise<Consultation[]> { return []; }
  async getConsultation(): Promise<Consultation | undefined> { return undefined; }
  async createConsultation(): Promise<Consultation> { throw new Error("Use DbStorage for premium features"); }
  async updateConsultation(): Promise<Consultation> { throw new Error("Use DbStorage for premium features"); }
  
  async getListings(): Promise<Listing[]> { return []; }
  async getListing(): Promise<Listing | undefined> { return undefined; }
  async createListing(): Promise<Listing> { throw new Error("Use DbStorage for premium features"); }
  async updateListing(): Promise<Listing> { throw new Error("Use DbStorage for premium features"); }
  async deleteListing(): Promise<void> { throw new Error("Use DbStorage for premium features"); }
  async getListingsByUserId(): Promise<Listing[]> { return []; }
  
  async getListingMedia(): Promise<ListingMedia[]> { return []; }
  async getListingMediaItem(): Promise<ListingMedia | undefined> { return undefined; }
  async createListingMedia(): Promise<ListingMedia> { throw new Error("Use DbStorage for premium features"); }
  async updateListingMedia(): Promise<ListingMedia> { throw new Error("Use DbStorage for premium features"); }
  async deleteListingMedia(): Promise<void> { throw new Error("Use DbStorage for premium features"); }
  async reorderListingMedia(): Promise<void> { throw new Error("Use DbStorage for premium features"); }
  
  async getAllBrokerProfiles(): Promise<BrokerProfile[]> { return []; }
  async getBrokerProfile(_id: number): Promise<BrokerProfile | undefined> { return undefined; }
  async getBrokerProfileByUserId(): Promise<BrokerProfile | undefined> { return undefined; }
  async getBrokerProfileBySlug(): Promise<BrokerProfile | undefined> { return undefined; }
  async createBrokerProfile(): Promise<BrokerProfile> { throw new Error("Use DbStorage for premium features"); }
  async updateBrokerProfile(): Promise<BrokerProfile> { throw new Error("Use DbStorage for premium features"); }
  
  async getListingInquiriesByListingIds(): Promise<ListingInquiry[]> { return []; }
  async getListingInquiry(): Promise<ListingInquiry | undefined> { return undefined; }
  async createListingInquiry(): Promise<ListingInquiry> { throw new Error("Use DbStorage for premium features"); }
  async updateListingInquiry(): Promise<ListingInquiry> { throw new Error("Use DbStorage for premium features"); }
  
  async getTemplates(): Promise<any[]> { return []; }
  async getTemplate(): Promise<any | undefined> { return undefined; }
  async createTemplate(): Promise<any> { throw new Error("Use DbStorage for premium features"); }
  async updateTemplate(): Promise<any> { throw new Error("Use DbStorage for premium features"); }
  async recordTemplateDownload(): Promise<any> { throw new Error("Use DbStorage for premium features"); }

  // Email Alert System Stubs (use DbStorage for actual functionality)
  async getPriceAlerts(): Promise<PriceAlert[]> { return []; }
  async getPriceAlert(): Promise<PriceAlert | undefined> { return undefined; }
  async createPriceAlert(): Promise<PriceAlert> { throw new Error("Use DbStorage for alert features"); }
  async updatePriceAlert(): Promise<PriceAlert> { throw new Error("Use DbStorage for alert features"); }
  async deletePriceAlert(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  async markPriceAlertSent(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  
  async getStockAlerts(): Promise<StockAlert[]> { return []; }
  async getStockAlert(): Promise<StockAlert | undefined> { return undefined; }
  async createStockAlert(): Promise<StockAlert> { throw new Error("Use DbStorage for alert features"); }
  async deleteStockAlert(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  async markStockAlertSent(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  
  async getNewProductAlerts(): Promise<NewProductAlert[]> { return []; }
  async getNewProductAlert(): Promise<NewProductAlert | undefined> { return undefined; }
  async createNewProductAlert(): Promise<NewProductAlert> { throw new Error("Use DbStorage for alert features"); }
  async deleteNewProductAlert(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  
  async getDealAlerts(): Promise<DealAlert[]> { return []; }
  async getDealAlert(): Promise<DealAlert | undefined> { return undefined; }
  async createDealAlert(): Promise<DealAlert> { throw new Error("Use DbStorage for alert features"); }
  async deleteDealAlert(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  
  async getBrowseAbandonment(): Promise<BrowseAbandonment[]> { return []; }
  async createBrowseAbandonment(): Promise<BrowseAbandonment> { throw new Error("Use DbStorage for alert features"); }
  async updateBrowseAbandonment(): Promise<BrowseAbandonment> { throw new Error("Use DbStorage for alert features"); }
  async markBrowseReminderSent(): Promise<void> { throw new Error("Use DbStorage for alert features"); }
  
  // Security: Rate Limiting & Email Verification Stubs
  async checkRateLimit(): Promise<boolean> { return true; } // No rate limiting in MemStorage
  async recordRequest(): Promise<void> { } // No-op in MemStorage
  async getRateLimitCount(): Promise<number> { return 0; } // No tracking in MemStorage
  async cleanupExpiredRateLimits(): Promise<void> { }
  async createEmailVerificationToken(): Promise<EmailVerificationToken> { throw new Error("Use DbStorage for security features"); }
  async getEmailVerificationToken(): Promise<EmailVerificationToken | undefined> { return undefined; }
  async cleanupExpiredTokens(): Promise<void> { }
  
  // Buyer Engagement System Stubs (use DbStorage for actual functionality)
  async getSavedSearches(): Promise<SavedSearch[]> { return []; }
  async getSavedSearch(): Promise<SavedSearch | undefined> { return undefined; }
  async createSavedSearch(): Promise<SavedSearch> { throw new Error("Use DbStorage for buyer engagement features"); }
  async updateSavedSearch(): Promise<SavedSearch> { throw new Error("Use DbStorage for buyer engagement features"); }
  async deleteSavedSearch(): Promise<void> { throw new Error("Use DbStorage for buyer engagement features"); }
  async getSavedSearchesForAlerts(): Promise<SavedSearch[]> { return []; }
  async recordSavedSearchAlert(): Promise<SavedSearchAlert> { throw new Error("Use DbStorage for buyer engagement features"); }
  async hasAlertBeenSent(): Promise<boolean> { return false; }
  
  async getFavoriteListings(): Promise<FavoriteListing[]> { return []; }
  async getFavoriteListingsWithDetails(): Promise<(FavoriteListing & { listing: Listing })[]> { return []; }
  async addFavoriteListing(): Promise<FavoriteListing> { throw new Error("Use DbStorage for buyer engagement features"); }
  async removeFavoriteListing(): Promise<void> { throw new Error("Use DbStorage for buyer engagement features"); }
  async isListingFavorited(): Promise<boolean> { return false; }
  async updateFavoriteNotes(): Promise<FavoriteListing> { throw new Error("Use DbStorage for buyer engagement features"); }
  
  async getMessageThreads(): Promise<BuyerMessageThread[]> { return []; }
  async getMessageThread(): Promise<BuyerMessageThread | undefined> { return undefined; }
  async getMessageThreadByListing(): Promise<BuyerMessageThread | undefined> { return undefined; }
  async createMessageThread(): Promise<BuyerMessageThread> { throw new Error("Use DbStorage for buyer engagement features"); }
  async getMessages(): Promise<BuyerMessage[]> { return []; }
  async sendMessage(): Promise<BuyerMessage> { throw new Error("Use DbStorage for buyer engagement features"); }
  async markMessagesAsRead(): Promise<void> { throw new Error("Use DbStorage for buyer engagement features"); }
  async getUnreadMessageCount(): Promise<number> { return 0; }
  
  async getDueDiligenceTasks(): Promise<DueDiligenceTask[]> { return []; }
  async getDueDiligenceTask(): Promise<DueDiligenceTask | undefined> { return undefined; }
  async createDueDiligenceTask(): Promise<DueDiligenceTask> { throw new Error("Use DbStorage for buyer engagement features"); }
  async updateDueDiligenceTask(): Promise<DueDiligenceTask> { throw new Error("Use DbStorage for buyer engagement features"); }
  async deleteDueDiligenceTask(): Promise<void> { throw new Error("Use DbStorage for buyer engagement features"); }
  async createDefaultDueDiligenceTasks(): Promise<DueDiligenceTask[]> { throw new Error("Use DbStorage for buyer engagement features"); }
  
  async getListingComparisons(): Promise<ListingComparison[]> { return []; }
  async getListingComparison(): Promise<ListingComparison | undefined> { return undefined; }
  async createListingComparison(): Promise<ListingComparison> { throw new Error("Use DbStorage for buyer engagement features"); }
  async updateListingComparison(): Promise<ListingComparison> { throw new Error("Use DbStorage for buyer engagement features"); }
  async deleteListingComparison(): Promise<void> { throw new Error("Use DbStorage for buyer engagement features"); }
  
  async trackListingView(): Promise<BuyerListingHistory> { throw new Error("Use DbStorage for buyer engagement features"); }
  async getBuyerListingHistory(): Promise<BuyerListingHistory[]> { return []; }
  async getRecentlyViewedListings(): Promise<(BuyerListingHistory & { listing: Listing })[]> { return []; }
  
  // Profile System stubs
  async getProfileByUsername(): Promise<UserProfile | undefined> { return undefined; }
  async getProfileByUserId(): Promise<UserProfile | undefined> { return undefined; }
  async createOrUpdateProfile(): Promise<UserProfile> { throw new Error("Use DbStorage for profile features"); }
  async incrementProfileViews(): Promise<void> { throw new Error("Use DbStorage for profile features"); }
  async getUserSocialLinks(): Promise<UserSocialLink[]> { return []; }
  async updateUserSocialLinks(): Promise<UserSocialLink[]> { throw new Error("Use DbStorage for profile features"); }
  async followUser(): Promise<UserConnection> { throw new Error("Use DbStorage for profile features"); }
  async unfollowUser(): Promise<void> { throw new Error("Use DbStorage for profile features"); }
  async getFollowers(): Promise<{ followers: User[]; total: number }> { return { followers: [], total: 0 }; }
  async getFollowing(): Promise<{ following: User[]; total: number }> { return { following: [], total: 0 }; }
  async isFollowing(): Promise<boolean> { return false; }
  async getActivityFeed(): Promise<{ activities: ActivityEvent[]; total: number }> { return { activities: [], total: 0 }; }
  async createActivityEvent(): Promise<ActivityEvent> { throw new Error("Use DbStorage for profile features"); }
  
  // Dashboard Layouts stubs
  async getDashboardLayouts(): Promise<DashboardLayout[]> { return []; }
  async getDashboardLayout(): Promise<DashboardLayout | undefined> { return undefined; }
  async getDefaultDashboardLayout(): Promise<DashboardLayout | undefined> { return undefined; }
  async createDashboardLayout(): Promise<DashboardLayout> { throw new Error("Use DbStorage for dashboard layout features"); }
  async updateDashboardLayout(): Promise<DashboardLayout> { throw new Error("Use DbStorage for dashboard layout features"); }
  async deleteDashboardLayout(): Promise<void> { throw new Error("Use DbStorage for dashboard layout features"); }
}

// Use DbStorage for production-grade persistence
import { dbStorage } from "./db-storage";
export const storage = dbStorage;

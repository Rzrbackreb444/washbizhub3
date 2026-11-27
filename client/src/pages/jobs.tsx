import { useState } from "react";
import heroJobsBg from '@assets/Untitled_design_1772165409487.png';
// @ts-ignore — groupBy is available on Node 21+ / modern browsers
const groupBy = <T, K extends string | number>(items: T[], keyFn: (item: T) => K): Record<K, T[]> =>
  items.reduce((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(item);
    return acc;
  }, {} as Record<K, T[]>);
import { Link } from "wouter";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { Briefcase, MapPin, DollarSign, Search, Plus, X, ChevronRight, Clock, Building2, ChevronLeft, ImageIcon, Upload, Loader2 } from "lucide-react";
import type { CommunityJob } from "@shared/schema";
import { EcosystemCTA } from "@/components/EcosystemCTA";

const JOBS_PER_PAGE = 10;

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA",
  "ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK",
  "OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"
];

const JOB_TYPES = [
  { value: "technician", label: "Service Technician" },
  { value: "attendant", label: "Laundry Attendant" },
  { value: "manager", label: "Store Manager" },
  { value: "driver", label: "Route Driver" },
  { value: "sales", label: "Sales / Business Dev" },
  { value: "other", label: "Other" },
];

const COMP_TYPES = [
  { value: "hourly", label: "Hourly" },
  { value: "salary", label: "Salary" },
  { value: "per-route", label: "Per Route" },
  { value: "negotiable", label: "Negotiable" },
];

function StateBrowse({ jobs, activeState, onStateClick }: {
  jobs: CommunityJob[];
  activeState: string;
  onStateClick: (state: string) => void;
}) {
  const counts: Record<string, number> = {};
  for (const j of jobs) {
    counts[j.state] = (counts[j.state] ?? 0) + 1;
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return null;
  return (
    <div className="mb-8" data-testid="state-browse">
      <p className="text-white/40 text-xs font-bold uppercase tracking-widest mb-3">Browse by state</p>
      <div className="flex flex-wrap gap-2">
        {entries.map(([state, count]) => {
          const isActive = activeState === state;
          return (
            <button
              key={state}
              onClick={() => onStateClick(isActive ? "all" : state)}
              data-testid={`state-pill-${state}`}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-all border ${
                isActive
                  ? "bg-[#C8A661]/20 border-[#C8A661]/40 text-[#C8A661]"
                  : "bg-white/[0.04] border-white/10 text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              <MapPin className="w-3 h-3" />
              {state}
              <span className={`text-xs font-medium rounded-full px-1.5 py-0.5 ${isActive ? "bg-[#C8A661]/20 text-[#C8A661]" : "bg-white/10 text-white/50"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CityBrowse({ jobs, activeState, activeCity, onCityClick }: {
  jobs: CommunityJob[];
  activeState: string;
  activeCity: string;
  onCityClick: (city: string) => void;
}) {
  const stateJobs = activeState !== "all" ? jobs.filter(j => j.state === activeState) : jobs;
  const counts: Record<string, number> = {};
  for (const j of stateJobs) {
    counts[j.city] = (counts[j.city] ?? 0) + 1;
  }
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (entries.length <= 1) return null;
  return (
    <div className="mb-8" data-testid="city-browse">
      <p className="text-white/40 text-xs font-bold uppercase tracking-widest mb-3">
        {activeState !== "all" ? `Browse by city in ${activeState}` : "Browse by city"}
      </p>
      <div className="flex flex-wrap gap-2">
        {entries.map(([city, count]) => {
          const isActive = activeCity === city;
          return (
            <button
              key={city}
              onClick={() => onCityClick(isActive ? "all" : city)}
              data-testid={`city-pill-${city}`}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-all border ${
                isActive
                  ? "bg-[#C8A661]/20 border-[#C8A661]/40 text-[#C8A661]"
                  : "bg-white/[0.04] border-white/10 text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              <MapPin className="w-3 h-3" />
              {city}
              <span className={`text-xs font-medium rounded-full px-1.5 py-0.5 ${isActive ? "bg-[#C8A661]/20 text-[#C8A661]" : "bg-white/10 text-white/50"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const postJobSchema = z.object({
  title: z.string().min(5, "Job title required (min 5 chars)"),
  direction: z.enum(["hiring", "offering"]).default("hiring"),
  jobType: z.string().min(1, "Select a job type"),
  description: z.string().min(50, "Please provide at least 50 characters describing the role"),
  storeName: z.string().optional(),
  city: z.string().min(2, "City required"),
  state: z.string().min(2, "State required"),
  compensation: z.string().optional(),
  compensationType: z.string().optional(),
  contactName: z.string().min(2, "Contact name required"),
  contactEmail: z.string().email("Valid email required"),
  contactPhone: z.string().optional(),
  requirements: z.string().optional(),
});

type PostJobForm = z.infer<typeof postJobSchema>;

function JobCard({ job }: { job: CommunityJob }) {
  const typeLabel = JOB_TYPES.find(t => t.value === job.jobType)?.label ?? job.jobType;
  const daysAgo = job.postedAt ? Math.floor((Date.now() - new Date(job.postedAt).getTime()) / 86400000) : 0;
  const thumbUrl = job.images?.[0] ?? null;

  return (
    <>
      <div
        className={`bg-white/[0.04] border rounded-xl overflow-hidden transition-all hover-elevate ${job.featured ? 'border-[#C8A661]/40' : 'border-white/10'}`}
        data-testid={`card-job-${job.id}`}
      >
        {/* Crawlable detail-page link (above visible content; rest of card kept as-is for inline browsing) */}
        <Link
          href={`/community/jobs/${job.id}`}
          className="sr-only"
          data-testid={`link-job-detail-${job.id}`}
        >
          {job.title} — full details
        </Link>

        <div className="flex gap-0">
          {thumbUrl && (
            <div className="shrink-0 w-28 sm:w-36 self-stretch">
              <img
                src={thumbUrl}
                alt={job.storeName || job.title}
                className="w-full h-full object-cover"
                data-testid={`img-job-thumb-${job.id}`}
              />
            </div>
          )}
          <div className="flex-1 min-w-0 p-5 sm:p-6">
            <div className="flex flex-wrap gap-2 mb-2">
              {job.featured && (
                <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 text-xs no-default-active-elevate">Featured</Badge>
              )}
              <Badge className={`text-xs no-default-active-elevate ${
                job.direction === "offering"
                  ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
                  : "bg-green-500/20 text-green-300 border-green-500/30"
              }`}>
                {job.direction === "offering" ? "For Hire" : "Hiring"}
              </Badge>
            </div>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-bold text-white mb-1 leading-tight">{job.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-sm text-white/60 mb-3">
                  {job.storeName && (
                    <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{job.storeName}</span>
                  )}
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.city}, {job.state}</span>
                  {job.compensation && (
                    <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />{job.compensation}</span>
                  )}
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />
                    {daysAgo === 0 ? "Today" : daysAgo === 1 ? "Yesterday" : `${daysAgo}d ago`}
                  </span>
                </div>
                <p className="text-white/70 text-sm leading-relaxed line-clamp-3">
                  {job.description ? stripHtml(job.description) : ""}
                </p>
              </div>
              <Badge className="shrink-0 bg-[#184788]/40 text-blue-300 border-blue-700/30 text-xs no-default-active-elevate whitespace-nowrap">
                {typeLabel}
              </Badge>
            </div>
            {job.requirements && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-white/50 text-xs leading-relaxed line-clamp-2">
                  <span className="text-white/70 font-semibold">Requirements: </span>
                  {stripHtml(job.requirements)}
                </p>
              </div>
            )}
            <div className="mt-4 pt-4 border-t border-white/10 flex items-center gap-3 flex-wrap">
              {job.contactEmail && (
                <a href={`mailto:${job.contactEmail}`}>
                  <Button size="sm" className="bg-[#C8A661] text-[#09152B] font-bold" data-testid={`button-apply-${job.id}`}>
                    Apply / Contact
                  </Button>
                </a>
              )}
              <Link href={`/community/jobs/${job.id}`}>
                <Button size="sm" variant="outline" className="border-white/20 text-white" data-testid={`button-view-job-${job.id}`}>
                  View full details
                </Button>
              </Link>
              {job.contactPhone && (
                <a href={`tel:${job.contactPhone}`} className="text-sm text-white/50 hover:text-white/70 transition-colors">
                  {job.contactPhone}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const FAQS = [
  { q: "How much does it cost to post a job?", a: "Posting a job on WashBizHub is 100% free. No account required. Your listing goes live immediately and stays active for 60 days." },
  { q: "What types of laundromat jobs can I post?", a: "Any laundry industry position: service technicians, laundry attendants, store managers, WDF route drivers, sales reps, equipment installers, and more." },
  { q: "How do applicants contact me?", a: "Applicants contact you directly via the email address you provide. We never share your info with third parties." },
  { q: "How long do job listings stay active?", a: "Job listings are active for 60 days and then automatically expire. You can repost at any time for free." },
  { q: "Can I post jobs for multiple locations?", a: "Yes. Post a separate listing for each location, or include multiple locations in the description. There's no limit on how many jobs you can post." },
];

export default function JobsBoardPage() {
  const [showForm, setShowForm] = useState(false);
  const [filterDirection, setFilterDirection] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterState, setFilterState] = useState("all");
  const [filterCity, setFilterCity] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = new URLSearchParams();
  if (filterDirection !== "all") params.set("direction", filterDirection);
  if (filterType !== "all") params.set("type", filterType);
  if (filterState !== "all") params.set("state", filterState);
  if (filterCity !== "all") params.set("city", filterCity);
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("limit", String(JOBS_PER_PAGE));

  const { data, isLoading, isError } = useQuery<{ jobs: CommunityJob[]; total: number; page: number; totalPages: number }>({
    queryKey: ["/api/community/jobs", filterDirection, filterType, filterState, filterCity, search, page],
    queryFn: () => fetch(`/api/community/jobs?${params}`).then(r => r.json()),
  });

  const jobs = data?.jobs ?? [];
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? 1;
  const total = data?.total ?? 0;

  const handleFilterChange = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPage(1);
  };

  const form = useForm<PostJobForm>({
    resolver: zodResolver(postJobSchema),
    defaultValues: {
      title: "", direction: "hiring", jobType: "", description: "", storeName: "",
      city: "", state: "", compensation: "", compensationType: "",
      contactName: "", contactEmail: "", contactPhone: "", requirements: "",
    },
  });

  const mutation = useMutation({
    mutationFn: (data: PostJobForm) =>
      apiRequest("POST", "/api/community/jobs", { ...data, images: uploadedImages.length ? uploadedImages : undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/jobs"] });
      toast({ title: "Job Posted!", description: "Your listing is live. Applicants will contact you directly." });
      form.reset();
      setUploadedImages([]);
      setShowForm(false);
    },
    onError: () => toast({ title: "Error", description: "Failed to post job. Please try again.", variant: "destructive" }),
  });

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (uploadedImages.length >= 3) {
      toast({ title: "Max 3 images per listing", variant: "destructive" });
      return;
    }
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/community/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const { url } = await res.json();
      setUploadedImages(prev => [...prev, url]);
    } catch {
      toast({ title: "Upload failed", description: "Try a smaller image (under 5 MB).", variant: "destructive" });
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Laundromat Jobs Board — WashBizHub",
    "description": "Browse and post laundromat industry jobs. Technicians, attendants, managers, route drivers — nationwide. Free to post, no account required.",
    "url": "https://washbizhub.com/jobs",
    "author": { "@type": "Person", "name": "Nicholas Kremers" },
    "mainEntity": {
      "@type": "FAQPage",
      "mainEntity": FAQS.map(f => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }))
    }
  });

  return (
    <>
      <SEO
        title="Laundromat Jobs — Techs, Attendants & Managers"
        description="Find or post laundromat industry jobs. Service technicians, attendants, store managers, WDF route drivers & more. 80,000+ member community. Free to post."
        canonicalUrl="https://washbizhub.com/jobs"
        keywords={["laundromat jobs", "laundromat technician jobs", "laundry attendant jobs", "laundromat manager jobs", "coin laundry jobs", "laundromat hiring"]}
        ogType="website"
        author={{ name: "Nick Kremers", expertise: "Founder & Laundromat Industry Expert", credentials: "Third-generation laundromat professional, WashBizHub founder, WashBizHub community leader" }}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Community", url: "/community" },
          { name: "Jobs Board", url: "/jobs" }
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="min-h-screen bg-[#09152B]">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroJobsBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
            <nav className="flex mb-5 text-sm text-white/50" aria-label="Breadcrumb">
              <Link href="/"><span className="hover:text-white/70 cursor-pointer">Home</span></Link>
              <ChevronRight className="w-4 h-4 mx-2 mt-0.5" />
              <Link href="/community"><span className="hover:text-white/70 cursor-pointer">Community</span></Link>
              <ChevronRight className="w-4 h-4 mx-2 mt-0.5" />
              <span className="text-white/80">Jobs Board</span>
            </nav>
            <div className="flex items-start justify-between gap-6 flex-wrap">
              <div>
                <Badge className="mb-3 bg-green-500/20 text-green-400 border-green-500/30 text-xs font-bold uppercase tracking-widest no-default-active-elevate">
                  Free to Post · No Account Needed
                </Badge>
                <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight mb-4">
                  Laundromat <span className="text-[#C8A661]">Jobs Board</span>
                </h1>
                <p className="text-xl text-white/70 max-w-2xl leading-relaxed">
                  The laundry industry's hiring resource. Find skilled techs, attendants, managers, and route drivers — or post a job or your availability to 80,000+ professionals nationwide.
                </p>
              </div>
              <Button
                size="lg"
                className="bg-[#C8A661] text-[#09152B] font-bold text-base px-8 shrink-0"
                onClick={() => setShowForm(!showForm)}
                data-testid="button-post-job"
              >
                {showForm ? <><X className="w-4 h-4 mr-2" />Cancel</> : <><Plus className="w-4 h-4 mr-2" />Post a Job</>}
              </Button>
            </div>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20">
          {showForm && (
            <div className="bg-white/[0.04] border border-[#C8A661]/30 rounded-2xl p-6 sm:p-8 mb-8" data-testid="form-post-job">
              <h2 className="text-2xl font-bold text-white mb-6">Post a Listing</h2>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => mutation.mutate(d))} className="space-y-5">
                  <FormField control={form.control} name="direction" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/80">I am…</FormLabel>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => field.onChange("hiring")}
                          data-testid="direction-hiring"
                          className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold border transition-all ${
                            field.value === "hiring"
                              ? "bg-[#C8A661]/20 border-[#C8A661]/40 text-[#C8A661]"
                              : "bg-white/[0.04] border-white/10 text-white/60 hover:text-white/80"
                          }`}
                        >
                          Hiring someone
                        </button>
                        <button
                          type="button"
                          onClick={() => field.onChange("offering")}
                          data-testid="direction-offering"
                          className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold border transition-all ${
                            field.value === "offering"
                              ? "bg-[#C8A661]/20 border-[#C8A661]/40 text-[#C8A661]"
                              : "bg-white/[0.04] border-white/10 text-white/60 hover:text-white/80"
                          }`}
                        >
                          Looking for work
                        </button>
                      </div>
                    </FormItem>
                  )} />
                  <div className="grid sm:grid-cols-2 gap-5">
                    <FormField control={form.control} name="title" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Title *</FormLabel>
                        <FormControl><Input {...field} placeholder={form.watch("direction") === "offering" ? "e.g. Experienced Technician Available" : "e.g. Service Technician Needed"} className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-job-title" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="jobType" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-job-type"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                          <SelectContent>{JOB_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid sm:grid-cols-3 gap-5">
                    <FormField control={form.control} name="storeName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Business Name</FormLabel>
                        <FormControl><Input {...field} placeholder="Optional" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-store-name" /></FormControl>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="city" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">City *</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g. Chicago" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-city" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="state" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">State *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-state"><SelectValue placeholder="State" /></SelectTrigger></FormControl>
                          <SelectContent>{US_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5">
                    <FormField control={form.control} name="compensation" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Compensation</FormLabel>
                        <FormControl><Input {...field} placeholder="e.g. $22-28/hr or $50K-65K/yr" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-compensation" /></FormControl>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="compensationType" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Pay Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-comp-type"><SelectValue placeholder="Select" /></SelectTrigger></FormControl>
                          <SelectContent>{COMP_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                  </div>

                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/80">Job Description *</FormLabel>
                      <FormControl><Textarea {...field} rows={5} placeholder="Describe the role, responsibilities, schedule, and what you're looking for in a candidate..." className="bg-white/5 border-white/20 text-white placeholder:text-white/40 resize-none" data-testid="textarea-description" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="requirements" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-white/80">Requirements (optional)</FormLabel>
                      <FormControl><Textarea {...field} rows={3} placeholder="Experience, certifications, tools, language requirements..." className="bg-white/5 border-white/20 text-white placeholder:text-white/40 resize-none" data-testid="textarea-requirements" /></FormControl>
                    </FormItem>
                  )} />

                  <div className="grid sm:grid-cols-3 gap-5">
                    <FormField control={form.control} name="contactName" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Your Name *</FormLabel>
                        <FormControl><Input {...field} placeholder="Full name" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-contact-name" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactEmail" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Email *</FormLabel>
                        <FormControl><Input {...field} type="email" placeholder="hiring@yourstore.com" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-contact-email" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="contactPhone" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/80">Phone (optional)</FormLabel>
                        <FormControl><Input {...field} placeholder="(555) 000-0000" className="bg-white/5 border-white/20 text-white placeholder:text-white/40" data-testid="input-contact-phone" /></FormControl>
                      </FormItem>
                    )} />
                  </div>

                  {/* Photo upload */}
                  <div>
                    <p className="text-white/80 text-sm font-medium mb-2 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Photos <span className="text-white/40 font-normal">(optional, up to 3)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {uploadedImages.map((url, i) => (
                        <div key={url} className="relative w-20 h-20 rounded-lg overflow-hidden border border-white/20">
                          <img src={url} alt={`upload-${i}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setUploadedImages(prev => prev.filter((_, idx) => idx !== i))}
                            className="absolute top-0.5 right-0.5 bg-black/70 rounded-full p-0.5"
                            data-testid={`button-remove-image-${i}`}
                          >
                            <X className="w-3 h-3 text-white" />
                          </button>
                        </div>
                      ))}
                      {uploadedImages.length < 3 && (
                        <label
                          className="w-20 h-20 flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/30 text-white/40 cursor-pointer hover-elevate"
                          data-testid="label-upload-image"
                        >
                          {uploadingImage ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                          <span className="text-[10px]">{uploadingImage ? "Uploading…" : "Add photo"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={handleImageUpload}
                            disabled={uploadingImage}
                            data-testid="input-upload-image"
                          />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button type="submit" size="lg" className="bg-[#C8A661] text-[#09152B] font-bold px-10" disabled={mutation.isPending || uploadingImage} data-testid="button-submit-job">
                      {mutation.isPending ? "Posting..." : "Post Job — Free"}
                    </Button>
                    <Button type="button" variant="outline" size="lg" className="border-white/20 text-white" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-8">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search listings..."
                className="pl-9 bg-white/5 border-white/20 text-white placeholder:text-white/40"
                data-testid="input-search-jobs"
                aria-label="Search laundromat industry jobs"
              />
            </div>
            <Select value={filterDirection} onValueChange={handleFilterChange(setFilterDirection)}>
              <SelectTrigger className="w-36 bg-white/5 border-white/20 text-white" data-testid="select-filter-direction">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="hiring">Hiring</SelectItem>
                <SelectItem value="offering">For Hire</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={handleFilterChange(setFilterType)}>
              <SelectTrigger className="w-44 bg-white/5 border-white/20 text-white" data-testid="select-filter-type">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {JOB_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterState} onValueChange={handleFilterChange(setFilterState)}>
              <SelectTrigger className="w-36 bg-white/5 border-white/20 text-white" data-testid="select-filter-state">
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                {US_STATES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* State & City pills */
            !isLoading && !isError && (
            <>
              <StateBrowse
                jobs={data?.jobs ?? []}
                activeState={filterState}
                onStateClick={(state) => {
                  setFilterState(state);
                  setFilterCity("all");
                  setPage(1);
                }}
              />
              <CityBrowse
                jobs={data?.jobs ?? []}
                activeState={filterState}
                activeCity={filterCity}
                onCityClick={(city) => {
                  setFilterCity(city);
                  setPage(1);
                }}
              />
            </>
          )}

          {/* Jobs List */}
          {isLoading ? (
            <div className="space-y-4">
              {[1,2,3].map(i => <div key={i} className="h-36 rounded-xl bg-white/[0.04] animate-pulse" />)}
            </div>
          ) : isError ? (
            <div className="text-center py-20 bg-white/[0.03] rounded-2xl border border-white/10" data-testid="jobs-error-state">
              <Briefcase className="w-12 h-12 text-white/20 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">Unable to Load Jobs</h3>
              <p className="text-white/60 mb-6">Check your connection and try again.</p>
              <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-jobs-retry">
                Retry
              </Button>
            </div>
          ) : jobs.length === 0 && !isLoading ? (
            <div className="text-center py-20 bg-white/[0.03] rounded-2xl border border-white/10">
              <Briefcase className="w-12 h-12 text-white/20 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">No Jobs Match Your Search</h3>
              <p className="text-white/60 mb-6">Try adjusting your filters, or post an open position for the 80,000+ community to see.</p>
              <Button className="bg-[#C8A661] text-[#09152B] font-bold" onClick={() => setShowForm(true)} data-testid="button-be-first">
                Post a Job — Free
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-white/50 text-sm">
                  Showing {(currentPage - 1) * JOBS_PER_PAGE + 1}–{Math.min(currentPage * JOBS_PER_PAGE, total)} of <span className="text-white/80 font-semibold">{total}</span> {total === 1 ? "listing" : "listings"}
                </p>
              </div>
              <div className="space-y-4">
                {jobs.map(job => <JobCard key={job.id} job={job} />)}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8" data-testid="pagination-jobs">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-white/20 text-white"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    data-testid="button-prev-page"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        data-testid={`button-page-${p}`}
                        className={`w-8 h-8 rounded-md text-sm font-semibold transition-all ${
                          p === currentPage
                            ? "bg-[#C8A661] text-[#09152B]"
                            : "text-white/60 hover:text-white hover:bg-white/10"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-white/20 text-white"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    data-testid="button-next-page"
                  >
                    Next<ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          )}

          {/* FAQ */}
          <section className="mt-16">
            <h2 className="text-2xl font-extrabold text-white mb-6">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <div key={i} className="bg-white/[0.04] border border-white/10 rounded-xl p-5">
                  <h3 className="font-bold text-white mb-1">{faq.q}</h3>
                  <p className="text-white/70 text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>

      <EcosystemCTA context="jobs" title="More Than a Job Board" subtitle="Diagnose equipment, find parts, score locations, buy or sell stores — the full laundromat ecosystem." />
    </>
  );
}

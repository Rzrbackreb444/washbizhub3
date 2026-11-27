import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Clock,
  DollarSign,
  Mail,
  MapPin,
  Phone,
  User,
  ImageIcon,
} from "lucide-react";
import type { CommunityJob } from "@shared/schema";

interface JobsListResponse { jobs: CommunityJob[]; total: number; page: number; totalPages: number; }

const JOB_TYPE_LABEL: Record<string, string> = {
  technician: "Service Technician",
  attendant: "Laundry Attendant",
  manager: "Store Manager",
  driver: "Route Driver",
  sales: "Sales / Business Dev",
  other: "Other",
};

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function timeAgo(date: string | Date | null | undefined): string {
  if (!date) return "Recently";
  const ms = Date.now() - new Date(date).getTime();
  const days = Math.floor(ms / 86400000);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export default function JobDetailPage() {
  const [, params] = useRoute("/community/jobs/:id");
  const id = params?.id;

  const { data: job, isLoading, isError } = useQuery<CommunityJob>({
    queryKey: ["/api/community/jobs", id],
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-10 space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-16 text-center">
        <SEO title="Job Not Found — WashBizHub" description="This job posting is no longer available." noIndex />
        <h1 className="text-2xl font-semibold mb-2">Job not found</h1>
        <p className="text-muted-foreground mb-6">This job posting may have been removed or expired.</p>
        <Link href="/community/jobs">
          <Button data-testid="link-back-to-jobs">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to all jobs
          </Button>
        </Link>
      </div>
    );
  }

  const jobTypeLabel = JOB_TYPE_LABEL[job.jobType] || job.jobType;
  const descriptionPlain = stripHtml(job.description);
  const metaDescription = descriptionPlain.slice(0, 155);

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <SEO
        title={`${job.title} — ${job.city}, ${job.state} | WashBizHub Jobs`}
        description={metaDescription}
        canonical={`https://washbizhub.com/community/jobs/${job.id}`}
      />

      <Link href="/community/jobs">
        <Button variant="ghost" size="sm" className="mb-4" data-testid="link-back-to-jobs">
          <ArrowLeft className="w-4 h-4 mr-2" /> All jobs
        </Button>
      </Link>

      <div className="space-y-2 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" data-testid="badge-job-type">
            <Briefcase className="w-3 h-3 mr-1" />
            {jobTypeLabel}
          </Badge>
          <Badge className={`text-xs ${
            job.direction === "offering"
              ? "bg-blue-500/20 text-blue-300 border-blue-500/30"
              : "bg-green-500/20 text-green-300 border-green-500/30"
          }`} data-testid="badge-direction">
            {job.direction === "offering" ? "For Hire" : "Hiring"}
          </Badge>
          {job.featured && <Badge data-testid="badge-featured">Featured</Badge>}
          <Badge variant="outline" data-testid="badge-posted">
            <Clock className="w-3 h-3 mr-1" />
            {timeAgo(job.postedAt)}
          </Badge>
        </div>
        <h1 className="text-3xl font-bold leading-tight" data-testid="text-job-title">
          {job.title}
        </h1>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {job.storeName && (
            <span className="flex items-center gap-1" data-testid="text-store-name">
              <Building2 className="w-4 h-4" /> {job.storeName}
            </span>
          )}
          <span className="flex items-center gap-1" data-testid="text-location">
            <MapPin className="w-4 h-4" /> {job.city}, {job.state}
          </span>
          {job.compensation && (
            <span className="flex items-center gap-1" data-testid="text-compensation">
              <DollarSign className="w-4 h-4" /> {job.compensation}
              {job.compensationType ? ` (${job.compensationType})` : ""}
            </span>
          )}
        </div>
      </div>

      {job.images && job.images.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-1.5 mb-3 text-muted-foreground">
            <ImageIcon className="w-4 h-4" />
            <span className="text-sm font-medium">Photos</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {job.images.slice(0, 3).map((url, i) => (
              <div key={`${url}-${i}`} className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-lg overflow-hidden border border-border">
                <img
                  src={url}
                  alt={`${job.title} photo ${i + 1}`}
                  className="w-full h-full object-cover"
                  data-testid={`img-job-detail-${job.id}-${i}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <Card className="mb-6">
        <CardContent className="pt-6 space-y-6">
          <section>
            <h2 className="text-lg font-semibold mb-2">About the role</h2>
            <div
              className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap"
              data-testid="text-job-description"
            >
              {descriptionPlain}
            </div>
          </section>

          {job.requirements && (
            <section>
              <h2 className="text-lg font-semibold mb-2">Requirements</h2>
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap" data-testid="text-requirements">
                {stripHtml(job.requirements)}
              </div>
            </section>
          )}
        </CardContent>
      </Card>

      <MoreJobsInState currentJobId={job.id} state={job.state} />

      <Card>
        <CardContent className="pt-6">
          <h2 className="text-lg font-semibold mb-3">How to apply</h2>
          <div className="space-y-2 text-sm">
            {job.contactName && (
              <div className="flex items-center gap-2" data-testid="text-contact-name">
                <User className="w-4 h-4 text-muted-foreground" />
                <span>{job.contactName}</span>
              </div>
            )}
            {job.contactEmail && (
              <div className="flex items-center gap-2" data-testid="text-contact-email">
                <Mail className="w-4 h-4 text-muted-foreground" />
                <a className="underline" href={`mailto:${job.contactEmail}?subject=${encodeURIComponent(job.title)}`}>
                  {job.contactEmail}
                </a>
              </div>
            )}
            {job.contactPhone && (
              <div className="flex items-center gap-2" data-testid="text-contact-phone">
                <Phone className="w-4 h-4 text-muted-foreground" />
                <a className="underline" href={`tel:${job.contactPhone}`}>
                  {job.contactPhone}
                </a>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MoreJobsInState({ currentJobId, state }: { currentJobId: string; state: string }) {
  const { data } = useQuery<JobsListResponse>({
    queryKey: ["/api/community/jobs", { state, limit: 6 }],
    enabled: !!state,
  });
  const more = (data?.jobs || []).filter((j) => j.id !== currentJobId).slice(0, 4);
  if (more.length === 0) return null;
  return (
    <Card className="mb-6">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold mb-3">More laundromat jobs in {state}</h2>
        <ul className="divide-y">
          {more.map((j) => (
            <li key={j.id} className="py-3">
              <Link
                href={`/community/jobs/${j.id}`}
                className="block hover:underline"
                data-testid={`link-related-job-${j.id}`}
              >
                <span className="font-medium">{j.title}</span>
                <span className="text-sm text-muted-foreground"> — {j.city}, {j.state}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={`/community/jobs?state=${encodeURIComponent(state)}`}
          className="text-sm underline mt-3 inline-block"
          data-testid="link-all-state-jobs"
        >
          View all jobs in {state} →
        </Link>
      </CardContent>
    </Card>
  );
}

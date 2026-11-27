import { Shield, Award, Users, CheckCircle, BookOpen, Star, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const NICK_IMAGE = "/blog-images/nick-kremers-author.jpg";

export interface EEATAuthorData {
  name?: string;
  title?: string;
  image?: string;
  credentials?: string[];
  experience?: string;
  publishedAt?: string | Date | null;
  updatedAt?: string | Date | null;
  sourceCount?: number;
  wordCount?: number;
  reviewedBy?: string;
  showConsultCTA?: boolean;
}

const DEFAULT_NICK: EEATAuthorData = {
  name: "Nick Kremers",
  title: "Founder & Third-Generation Laundromat Professional",
  image: NICK_IMAGE,
  credentials: [
    "Third-generation laundromat professional",
    "CLEANBI™ methodology creator",
    "Hemorrhagic stroke survivor — rebuilt to 90%+ function",
    "Author: The Laundromat Doctrine",
    "Laundromat Business & Marketplace | WashBizHub — group admin",
  ],
  experience:
    "Nick Kremers is a third-generation laundromat professional whose family built a legacy in the industry — grandfather Jerry ran Speed Queen routes through Arkansas, and father Guy operated Kremers Laundry Equipment Company. After a hemorrhagic stroke at age 36 left his left side at zero function, Nick spent 2.5 years in a wheelchair and rebuilt to 90%+ recovery. He channeled that same discipline into founding WashBizHub, creating the CLEANBI™ scoring system, and leading the Facebook group Laundromat Business & Marketplace | WashBizHub (facebook.com/groups/thelaundromat).",
  reviewedBy: "WashBizHub Research Team",
  showConsultCTA: true,
};

function formatDate(d?: string | Date | null): string {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

interface Props {
  author?: EEATAuthorData;
  className?: string;
  compact?: boolean;
}

export function EEATAuthorBlock({ author, className = "", compact = false }: Props) {
  const a = { ...DEFAULT_NICK, ...author };
  const isNick = !author?.name || author.name.toLowerCase().includes("nick");
  const photo = isNick ? NICK_IMAGE : (a.image || NICK_IMAGE);
  const publishedStr = formatDate(a.publishedAt);
  const updatedStr = formatDate(a.updatedAt);

  if (compact) {
    return (
      <div
        className={`flex items-center gap-3 py-3 px-4 bg-white/[0.025] border border-white/5 rounded-xl ${className}`}
        itemScope
        itemType="https://schema.org/Person"
        data-testid="block-eeat-author-compact"
      >
        <img
          src={photo}
          alt={a.name}
          className="w-10 h-10 rounded-lg object-cover object-[center_30%] border border-[#C8A661]/20 flex-shrink-0"
          loading="lazy"
          decoding="async"
          itemProp="image"
        />
        <div className="flex-1 min-w-0">
          <span className="text-white font-semibold text-sm block" itemProp="name">{a.name}</span>
          <span className="text-white/40 text-xs" itemProp="jobTitle">{a.title}</span>
        </div>
        {publishedStr && (
          <time className="text-white/30 text-xs flex-shrink-0" dateTime={String(a.publishedAt)}>
            {publishedStr}
          </time>
        )}
      </div>
    );
  }

  return (
    <div
      className={`bg-gradient-to-br from-white/[0.04] to-white/[0.01] border border-white/8 rounded-2xl p-6 sm:p-8 ${className}`}
      itemScope
      itemType="https://schema.org/Person"
      data-testid="block-eeat-author"
    >
      <div className="flex items-center gap-2 mb-5">
        <Shield className="w-4 h-4 text-[#C8A661]" />
        <span className="text-[#C8A661] text-xs font-black uppercase tracking-widest">About The Author</span>
      </div>

      <div className="flex flex-col sm:flex-row items-start gap-5">
        <div className="flex-shrink-0">
          <img
            src={photo}
            alt={`${a.name} — ${a.title}`}
            className="w-24 h-24 rounded-2xl object-cover object-[center_30%] border-2 border-[#C8A661]/25 shadow-lg"
            loading="lazy"
            decoding="async"
            itemProp="image"
          />
          <div className="flex items-center justify-center gap-1 mt-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-2.5 h-2.5 fill-[#C8A661] text-[#C8A661]" />
            ))}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-white font-black text-xl mb-0.5" itemProp="name">{a.name}</h3>
          <p className="text-[#C8A661] text-xs font-semibold uppercase tracking-wider mb-3" itemProp="jobTitle">
            {a.title}
          </p>

          <p className="text-white/60 text-sm leading-relaxed mb-4" itemProp="description">
            {a.experience}
          </p>

          <div className="flex flex-wrap gap-2 mb-4">
            {(a.credentials || []).map((c, i) => (
              <Badge
                key={i}
                className="bg-[#C8A661]/10 text-[#C8A661] border border-[#C8A661]/20 text-xs font-medium no-default-hover-elevate no-default-active-elevate"
                data-testid={`badge-credential-${i}`}
              >
                <CheckCircle className="w-2.5 h-2.5 mr-1" />
                {c}
              </Badge>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-white/30">
            <span className="flex items-center gap-1.5">
              <Users className="w-3 h-3 text-white/25" />
              80,000+ community members
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3 h-3 text-white/25" />
              {a.wordCount ? `${a.wordCount.toLocaleString()} words` : "Expert analysis"}
            </span>
            {a.sourceCount && a.sourceCount > 0 && (
              <span className="flex items-center gap-1.5">
                <Award className="w-3 h-3 text-white/25" />
                {a.sourceCount} cited sources
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 pt-5 border-t border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-white/30">
          {publishedStr && (
            <span>
              Published:{" "}
              <time dateTime={String(a.publishedAt)} className="text-white/50">
                {publishedStr}
              </time>
            </span>
          )}
          {updatedStr && (
            <span>
              Last reviewed:{" "}
              <time dateTime={String(a.updatedAt)} className="text-white/50">
                {updatedStr}
              </time>
            </span>
          )}
          {a.reviewedBy && (
            <span>
              Reviewed by: <span className="text-white/50">{a.reviewedBy}</span>
            </span>
          )}
        </div>

        {a.showConsultCTA && (
          <a
            href="/consultation"
            target="_blank"
            rel="noopener"
            data-testid="link-author-consult"
          >
            <Button
              size="sm"
              className="bg-[#C8A661] text-[#09152B] font-bold text-xs whitespace-nowrap"
            >
              Book a Consultation
              <ExternalLink className="w-3 h-3 ml-1" />
            </Button>
          </a>
        )}
      </div>
    </div>
  );
}

export default EEATAuthorBlock;

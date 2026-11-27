import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Link } from 'wouter';
import {
  BookOpen, Clock, GraduationCap, Award, Star, CheckCircle, Loader2,
  Search, Lock, Users, ChevronRight, PlayCircle, Zap, Shield,
  ArrowRight, MapPin, DollarSign, Wrench
} from 'lucide-react';
import { SEO } from '@/components/SEO';

interface Course {
  id: string;
  title: string;
  description: string;
  instructorName: string;
  price: string;
  duration: number;
  level: string;
  category: string;
  thumbnailUrl: string | null;
  published: boolean;
  featured: boolean;
  isFree?: boolean;
  tierLevel?: number;
  certificateEnabled?: boolean;
  certificateTitle?: string;
  totalEnrollments?: number;
  averageRating?: string;
}

const NAVY = '#09152B';
const GOLD = '#C8A661';

const LEVEL_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  beginner:     { label: 'Beginner',     color: '#22C55E', bg: 'rgba(34,197,94,0.15)' },
  intermediate: { label: 'Intermediate', color: GOLD,      bg: 'rgba(200,166,97,0.15)' },
  advanced:     { label: 'Advanced',     color: '#F97316', bg: 'rgba(249,115,22,0.15)' },
  expert:       { label: 'Expert',       color: '#EF4444', bg: 'rgba(239,68,68,0.15)' },
};

function levelCfg(level: string) {
  return LEVEL_CONFIG[level?.toLowerCase()] ?? { label: level, color: '#8B5CF6', bg: 'rgba(139,92,246,0.15)' };
}

function getThumbnail(course: Course) {
  if (course.thumbnailUrl) return course.thumbnailUrl;
  const pool = [
    'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600&h=360&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=360&fit=crop',
    'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&h=360&fit=crop',
    'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=360&fit=crop',
  ];
  return pool[Math.abs(course.id.charCodeAt(0)) % pool.length];
}

function CourseCard({ course, compact = false }: { course: Course; compact?: boolean }) {
  const cfg   = levelCfg(course.level);
  const isFree = course.isFree || parseFloat(course.price || '0') === 0;
  const hours  = Math.floor(course.duration / 60);
  const mins   = course.duration % 60;
  const durationStr = hours > 0 ? `${hours}h ${mins > 0 ? `${mins}m` : ''}` : `${mins}m`;
  const rating = parseFloat(course.averageRating || '0');

  return (
    <Link href={`/courses/${course.id}`}>
      <div
        className={`group relative bg-white/[0.04] border border-white/10 rounded-xl overflow-hidden hover-elevate cursor-pointer flex flex-col h-full transition-all ${compact ? 'opacity-80 hover:opacity-100' : ''}`}
        data-testid={`card-course-${course.id}`}
      >
        {!compact && (
          <div className="relative h-44 overflow-hidden">
            <img
              src={getThumbnail(course)}
              alt={course.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}40` }}
              >
                {cfg.label}
              </span>
              {course.certificateEnabled && (
                <div className="flex items-center gap-1 text-xs text-white bg-black/50 px-2 py-0.5 rounded">
                  <Award className="w-3 h-3 text-[#C8A661]" />
                  <span>Certificate</span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="p-5 flex flex-col flex-1">
          {compact && (
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{ color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.color}40` }}
              >
                {cfg.label}
              </span>
              {course.certificateEnabled && (
                <div className="flex items-center gap-1 text-xs text-white/60 bg-black/30 px-2 py-0.5 rounded">
                  <Award className="w-3 h-3 text-[#C8A661]" />
                  <span>Certificate</span>
                </div>
              )}
            </div>
          )}
          <h3 className={`font-bold text-white leading-snug mb-2 line-clamp-2 group-hover:text-[#C8A661] transition-colors ${compact ? 'text-sm' : 'text-base'}`}>
            {course.title}
          </h3>
          {!compact && (
            <p className="text-white/50 text-sm leading-relaxed line-clamp-2 mb-4 flex-1">
              {course.description}
            </p>
          )}

          <div className={`flex flex-wrap items-center gap-3 text-xs text-white/40 ${compact ? 'mb-3' : 'mb-4'}`}>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />{durationStr}
            </span>
            {course.totalEnrollments != null && course.totalEnrollments > 0 && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />{course.totalEnrollments.toLocaleString()} enrolled
              </span>
            )}
            <span className="flex items-center gap-1">
              <GraduationCap className="w-3 h-3" />{course.instructorName}
            </span>
            {rating > 0 && (
              <span className="flex items-center gap-1 text-[#C8A661]">
                <Star className="w-3 h-3 fill-current" />{rating.toFixed(1)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              {isFree ? (
                <span className="text-emerald-400 font-bold text-sm">Free</span>
              ) : (
                <span className="text-white font-bold text-sm">${parseFloat(course.price || '0').toFixed(0)}</span>
              )}
            </div>
            <div
              className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg transition-all"
              style={{ background: `${GOLD}22`, color: GOLD, border: `1px solid ${GOLD}40` }}
            >
              {isFree ? <PlayCircle className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {isFree ? 'Start Free' : 'Enroll'}
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CoursesHub() {
  const [search, setSearch] = useState('');

  const { data: courses = [], isLoading } = useQuery<Course[]>({
    queryKey: ['/api/courses'],
  });

  const published = courses.filter(c => c.published);

  const buyerCourses = published.filter(c =>
    c.category?.toLowerCase() === 'startup' ||
    c.title?.toLowerCase().includes('mastery') ||
    c.title?.toLowerCase().includes('buyer') ||
    c.title?.toLowerCase().includes('acquisition')
  );

  const techCourses = published.filter(c =>
    !buyerCourses.find(b => b.id === c.id)
  );

  const filteredTech = techCourses.filter(c =>
    !search ||
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.description.toLowerCase().includes(search.toLowerCase())
  );

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: 'WashBizHub Academy',
    description: 'Professional laundromat training courses — start with the Buyer\'s Path, then go deep with technical training.',
    url: 'https://washbizhub.com/courses',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Laundromat Training Courses',
      numberOfItems: published.length,
    },
  });

  return (
    <>
      <SEO
        title="Laundromat Courses & Buyer's Path — WashBizHub Academy"
        description="Start with the Laundromat Buyer's Path — then go deep with technical training. Expert-led courses with certificates. Free courses available."
        canonicalUrl="https://washbizhub.com/courses"
        keywords={['laundromat courses', 'how to buy a laundromat', 'laundromat training', 'laundry equipment courses', 'laundromat certificate']}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="min-h-screen" style={{ background: `linear-gradient(180deg, ${NAVY} 0%, #0f1f3d 100%)` }}>

        {/* HERO */}
        <section className="relative overflow-hidden border-b border-white/10">
          <div className="absolute inset-0 opacity-30" style={{ background: `radial-gradient(ellipse at 30% 50%, ${GOLD}20 0%, transparent 60%)` }} />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12 text-center">
            <div className="inline-flex items-center gap-2 bg-[#C8A661]/10 border border-[#C8A661]/30 text-[#C8A661] text-sm font-semibold px-4 py-1.5 rounded-full mb-5">
              <GraduationCap className="w-4 h-4" />
              WashBizHub Academy
            </div>
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-black text-white mb-4 leading-tight"
              data-testid="text-courses-title"
              style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.02em' }}
            >
              Start With The <span style={{ color: GOLD }}>Buyer's Path</span>
            </h1>
            <p className="text-lg sm:text-xl text-white/65 max-w-2xl mx-auto leading-relaxed" data-testid="text-courses-subtitle">
              One structured path from "interested" to "closing." Then go deeper with technical operator training.
            </p>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-20 space-y-16">

          {/* ── BUYER'S PATH ── */}
          <section>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg" style={{ background: `${GOLD}20` }}>
                <MapPin className="w-5 h-5" style={{ color: GOLD }} />
              </div>
              <div>
                <h2 className="text-xl font-black text-white">The Buyer's Path</h2>
                <p className="text-sm text-white/50">Start here if you're looking to buy or invest</p>
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: GOLD }} />
              </div>
            ) : buyerCourses.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {buyerCourses.map(course => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ) : (
              /* Fallback buyer path — links to existing tools */
              <div className="rounded-2xl border border-[#C8A661]/30 overflow-hidden" style={{ background: 'linear-gradient(135deg, #131f36 0%, #0f1d30 100%)' }}>
                <div className="p-8 md:p-10">
                  <div className="flex flex-wrap items-center gap-2 mb-6">
                    <Badge className="bg-[#C8A661] text-[#09152B] font-bold">Start Here</Badge>
                    <span className="text-white/40 text-sm">Free to begin</span>
                  </div>
                  <h3 className="text-2xl font-black text-white mb-3">Complete Laundromat Buyer's System</h3>
                  <p className="text-white/60 max-w-2xl leading-relaxed mb-8">
                    Everything you need to find, score, finance, and close on a laundromat —
                    CLEANBI location analysis, SBA funding matching, due diligence checklists, AI business plan, and deal scoring.
                  </p>

                  <div className="grid sm:grid-cols-3 gap-4 mb-8">
                    {[
                      { icon: MapPin,     label: 'Score Any Location', desc: 'CLEANBI 17-factor analysis', href: '/cleanbi-explorer',           cta: 'Run Free Score' },
                      { icon: DollarSign, label: 'Match Your Funding',  desc: 'SBA, equipment & credit',   href: '/funding',                    cta: 'Find Funding' },
                      { icon: Zap,        label: 'Acquisition Bundle',  desc: 'Full buyer system — $297',  href: '/laundromat-acquisition-system', cta: 'Get Bundle' },
                    ].map((step, i) => (
                      <Link key={i} href={step.href}>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover-elevate cursor-pointer group">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="p-2 rounded-lg bg-white/5">
                              <step.icon className="w-4 h-4" style={{ color: GOLD }} />
                            </div>
                            <span className="text-xs text-white/40 font-semibold uppercase tracking-wide">Step {i + 1}</span>
                          </div>
                          <h4 className="font-bold text-white text-sm mb-1 group-hover:text-[#C8A661] transition-colors">{step.label}</h4>
                          <p className="text-white/40 text-xs mb-3">{step.desc}</p>
                          <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: GOLD }}>
                            {step.cta} <ArrowRight className="w-3 h-3" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>

                  <Link href="/laundromat-acquisition-system">
                    <Button size="lg" className="font-bold px-8" style={{ background: GOLD, color: NAVY }} data-testid="button-acquisition-bundle">
                      View Full Acquisition System
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </section>

          {/* ── TECHNICAL TRAINING ── */}
          <section>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/5">
                  <Wrench className="w-5 h-5 text-white/50" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white/80">Technical Training</h2>
                  <p className="text-sm text-white/40">For owners, operators & service technicians</p>
                </div>
              </div>

              <div className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="pl-9 h-9 w-52 bg-white/5 border-white/10 text-white placeholder:text-white/30 text-sm rounded-lg"
                  data-testid="input-search-courses"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: GOLD }} />
              </div>
            ) : filteredTech.length === 0 ? (
              <div className="text-center py-16 text-white/30">
                <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No courses match your search.</p>
                <button onClick={() => setSearch('')} className="mt-3 text-sm underline" style={{ color: GOLD }}>Clear</button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredTech.map(course => (
                  <CourseCard key={course.id} course={course} compact />
                ))}
              </div>
            )}
          </section>

          {/* Trust footer */}
          <div className="text-center text-white/30 text-sm flex flex-wrap items-center justify-center gap-6 pt-4 border-t border-white/5">
            <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4" style={{ color: GOLD }} /> Quiz-based grading with instant feedback</span>
            <span className="flex items-center gap-1.5"><Award className="w-4 h-4" style={{ color: GOLD }} /> Verifiable certificates on completion</span>
            <span className="flex items-center gap-1.5"><Shield className="w-4 h-4" style={{ color: GOLD }} /> 30-day money-back guarantee</span>
          </div>
        </div>
      </div>
    </>
  );
}

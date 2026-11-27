import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SEO } from "@/components/SEO";
import { Breadcrumb } from "@/components/Breadcrumb";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  BookOpen, Clock, Award, CheckCircle2, Shield, GraduationCap,
  PlayCircle, ArrowLeft, Loader2, Star, Users, Zap, Lock,
  ChevronRight, CheckCircle, TrendingUp, FileText
} from "lucide-react";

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
  certificateEnabled?: boolean;
  certificateTitle?: string;
  totalEnrollments?: number;
  averageRating?: string;
}

interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  order: number;
  duration: number;
  isFree: boolean;
  content?: string;
  quizData?: any;
}

interface Enrollment {
  id: string;
  progress: number;
  completedLessons: string[];
}

const NAVY = "#09152B";
const GOLD = "#C8A661";

const LEVEL_COLOR: Record<string, string> = {
  beginner: "#22C55E",
  intermediate: GOLD,
  advanced: "#F97316",
  expert: "#EF4444",
};

function getLevelColor(level: string) {
  return LEVEL_COLOR[level?.toLowerCase()] || "#8B5CF6";
}

function getThumbnail(course: Course) {
  if (course.thumbnailUrl) return course.thumbnailUrl;
  const pool = [
    "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900&h=500&fit=crop",
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&h=500&fit=crop",
    "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=900&h=500&fit=crop",
  ];
  return pool[Math.abs(course.id.charCodeAt(0)) % pool.length];
}

function lessonHasQuiz(lesson: Lesson): boolean {
  try {
    if (lesson.quizData && (lesson.quizData as any).questions?.length) return true;
    if (lesson.content) {
      const parsed = JSON.parse(lesson.content);
      if (parsed.quiz?.questions?.length) return true;
    }
  } catch {}
  return false;
}

export default function CourseDetail() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: course, isLoading: courseLoading } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !!courseId,
  });

  const { data: lessons = [], isLoading: lessonsLoading } = useQuery<Lesson[]>({
    queryKey: [`/api/courses/${courseId}/lessons`],
    enabled: !!courseId,
  });

  const { data: enrollment } = useQuery<Enrollment | null>({
    queryKey: [`/api/enrollments`, courseId],
    queryFn: () => {
      if (!user?.id) return null;
      return fetch(`/api/enrollments?userId=${user.id}&courseId=${courseId}`)
        .then(r => r.ok ? r.json() : null)
        .catch(() => null);
    },
    enabled: !!courseId,
  });

  const enrollMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/enrollments", { courseId, userId: user?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/enrollments`] });
      toast({ title: "Enrolled!", description: "You're now enrolled. Let's start learning!" });
    },
    onError: () => toast({ title: "Error", description: "Could not enroll. Please try again.", variant: "destructive" }),
  });

  if (courseLoading || lessonsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: NAVY }}>
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin mx-auto mb-4" style={{ color: GOLD }} />
          <p className="text-white/50">Loading course...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: NAVY }}>
        <div className="text-center text-white">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-white/20" />
          <h3 className="text-xl font-semibold mb-2">Course not found</h3>
          <Link href="/courses">
            <Button variant="outline" className="border-white/20 text-white">
              <ArrowLeft className="w-4 h-4 mr-2" />Back to Academy
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isFree = course.isFree || parseFloat(course.price || "0") === 0;
  const totalHours = Math.floor(course.duration / 60);
  const totalMins  = course.duration % 60;
  const durationStr = totalHours > 0
    ? `${totalHours}h ${totalMins > 0 ? `${totalMins}m` : ""}`
    : `${totalMins}m`;
  const levelColor = getLevelColor(course.level);
  const firstLesson = lessons.find(l => l.isFree) || lessons[0];
  const freeLessons = lessons.filter(l => l.isFree);
  const completedSet = new Set((enrollment?.completedLessons as string[]) || []);
  const rating = parseFloat(course.averageRating || "0");
  const quizLessons = lessons.filter(lessonHasQuiz);

  return (
    <>
      <SEO
        title={`${course.title} — WashBizHub Academy`}
        description={course.description}
        canonicalUrl={`https://washbizhub.com/courses/${courseId}`}
      />

      <div className="min-h-screen bg-background">
        {/* Breadcrumb */}
        <div className="border-b border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3">
            <Breadcrumb items={[
              { name: "Academy", url: "/courses" },
              { name: course.title, url: `/courses/${courseId}` },
            ]} />
          </div>
        </div>

        {/* HERO */}
        <div className="relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d1f45 100%)` }}>
          {/* Background thumbnail blur */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-10 blur-sm scale-110"
            style={{ backgroundImage: `url(${getThumbnail(course)})` }}
          />
          <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${NAVY}f0 0%, ${NAVY}d0 100%)` }} />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="grid lg:grid-cols-5 gap-10 lg:gap-14 items-start">

              {/* Left: course info */}
              <div className="lg:col-span-3">
                {/* Badges row */}
                <div className="flex flex-wrap gap-2 mb-5">
                  <span
                    className="text-xs font-bold px-2.5 py-1 rounded-full"
                    style={{ background: `${levelColor}25`, color: levelColor, border: `1px solid ${levelColor}50` }}
                  >
                    {course.level}
                  </span>
                  {course.featured && (
                    <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30">
                      <Star className="w-3 h-3 mr-1 fill-current" />Featured
                    </Badge>
                  )}
                  {isFree && <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Free Course</Badge>}
                  {course.certificateEnabled && (
                    <Badge className="bg-white/10 text-white/80 border-white/20">
                      <Award className="w-3 h-3 mr-1" />Certificate
                    </Badge>
                  )}
                </div>

                <h1
                  className="text-3xl sm:text-4xl lg:text-5xl font-black text-white mb-4 leading-tight"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                  data-testid="text-course-title"
                >
                  {course.title}
                </h1>
                <p className="text-lg text-white/70 mb-6 leading-relaxed">{course.description}</p>

                {/* Stats row */}
                <div className="flex flex-wrap gap-5 text-white/60 text-sm mb-6">
                  <span className="flex items-center gap-2"><Clock className="w-4 h-4" />{durationStr} of content</span>
                  <span className="flex items-center gap-2"><BookOpen className="w-4 h-4" />{lessons.length} lessons</span>
                  {quizLessons.length > 0 && (
                    <span className="flex items-center gap-2"><Zap className="w-4 h-4" style={{ color: GOLD }} />{quizLessons.length} quizzes</span>
                  )}
                  {rating > 0 && (
                    <span className="flex items-center gap-2 text-[#C8A661]">
                      <Star className="w-4 h-4 fill-current" />{rating.toFixed(1)} rating
                    </span>
                  )}
                  <span className="flex items-center gap-2"><GraduationCap className="w-4 h-4" />{course.instructorName}</span>
                </div>

                {/* Enrollment progress if enrolled */}
                {enrollment && (
                  <div className="bg-white/5 border border-[#C8A661]/20 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-white/80">Your Progress</span>
                      <span className="text-sm font-bold" style={{ color: GOLD }}>{enrollment.progress}%</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${enrollment.progress}%`, background: `linear-gradient(90deg, ${GOLD}, #e6c57a)` }}
                      />
                    </div>
                    <p className="text-xs text-white/40 mt-2">
                      {completedSet.size}/{lessons.length} lessons completed
                    </p>
                  </div>
                )}
              </div>

              {/* Right: enrollment card */}
              <div className="lg:col-span-2">
                <div className="bg-white/5 border border-white/15 rounded-2xl overflow-hidden backdrop-blur-sm">
                  {/* Thumbnail */}
                  <div className="relative h-44 overflow-hidden">
                    <img src={getThumbnail(course)} alt={course.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-white/10 border-2 border-white/30 flex items-center justify-center backdrop-blur-sm">
                        <PlayCircle className="w-8 h-8 text-white" />
                      </div>
                    </div>
                  </div>

                  <div className="p-6">
                    {/* Price */}
                    <div className="text-center mb-5">
                      {isFree ? (
                        <div className="text-4xl font-black text-emerald-400">Free</div>
                      ) : (
                        <div className="text-4xl font-black text-white" data-testid="text-course-price">
                          ${parseFloat(course.price || "0").toFixed(0)}
                        </div>
                      )}
                      <p className="text-white/50 text-sm mt-0.5">
                        {isFree ? "Start learning today — no credit card" : "One-time payment • Lifetime access"}
                      </p>
                    </div>

                    {/* CTA button */}
                    {firstLesson ? (
                      enrollment ? (
                        <Link href={`/courses/${courseId}/lessons/${enrollment.currentLessonId || firstLesson.id}`}>
                          <Button
                            className="w-full h-12 text-base font-bold mb-3"
                            style={{ background: `linear-gradient(135deg, ${GOLD}, #b8944d)`, color: NAVY }}
                            data-testid="button-continue-course"
                          >
                            <PlayCircle className="w-5 h-5 mr-2" />
                            Continue Learning
                          </Button>
                        </Link>
                      ) : (
                        <div className="space-y-3 mb-3">
                          <Link href={`/courses/${courseId}/lessons/${firstLesson.id}`}>
                            <Button
                              className="w-full h-12 text-base font-bold"
                              style={{ background: `linear-gradient(135deg, ${GOLD}, #b8944d)`, color: NAVY }}
                              data-testid="button-start-course"
                            >
                              <PlayCircle className="w-5 h-5 mr-2" />
                              {isFree ? "Start Course Free" : "Enroll & Start Learning"}
                            </Button>
                          </Link>
                          {!isFree && user && (
                            <Button
                              variant="outline"
                              className="w-full border-white/20 text-white"
                              onClick={() => enrollMutation.mutate()}
                              disabled={enrollMutation.isPending}
                            >
                              Enroll Only (Pay Later)
                            </Button>
                          )}
                        </div>
                      )
                    ) : (
                      <Button disabled className="w-full h-12 mb-3">Enrollment Opens Soon</Button>
                    )}

                    {freeLessons.length > 0 && !isFree && !enrollment && (
                      <p className="text-center text-xs text-white/50 mb-4">
                        {freeLessons.length} lesson{freeLessons.length > 1 ? "s" : ""} available as free preview
                      </p>
                    )}

                    {/* Includes list */}
                    <div className="space-y-2 pt-4 border-t border-white/10">
                      {[
                        { icon: BookOpen, text: `${lessons.length} lessons${quizLessons.length > 0 ? ` + ${quizLessons.length} quizzes` : ""}` },
                        { icon: Clock, text: `${durationStr} of content` },
                        ...(course.certificateEnabled ? [{ icon: Award, text: course.certificateTitle || "Certificate of Completion" }] : []),
                        ...(!isFree ? [{ icon: Shield, text: "30-day money-back guarantee" }] : []),
                      ].map((item, i) => (
                        <div key={i} className="flex items-center gap-2.5 text-sm text-white/60">
                          <item.icon className="w-4 h-4 flex-shrink-0" style={{ color: GOLD }} />
                          {item.text}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CONTENT AREA */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid lg:grid-cols-3 gap-10">

            {/* Left: Curriculum + What you'll learn */}
            <div className="lg:col-span-2 space-y-10">

              {/* What You'll Learn */}
              {lessons.length > 0 && (
                <section>
                  <h2 className="text-2xl font-bold text-foreground mb-5 flex items-center gap-3">
                    <TrendingUp className="w-6 h-6" style={{ color: GOLD }} />
                    What You'll Learn
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {lessons.slice(0, 8).map((lesson, i) => (
                      <div key={i} className="flex items-start gap-3 text-sm">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `${GOLD}25`, border: `1px solid ${GOLD}50` }}>
                          <CheckCircle2 className="w-3 h-3" style={{ color: GOLD }} />
                        </div>
                        <span className="text-foreground/80 leading-snug">{lesson.title}</span>
                      </div>
                    ))}
                    {lessons.length > 8 && (
                      <p className="text-sm text-muted-foreground col-span-2 pl-8">...and {lessons.length - 8} more lessons</p>
                    )}
                  </div>
                </section>
              )}

              {/* Course Curriculum */}
              <section>
                <h2 className="text-2xl font-bold text-foreground mb-5 flex items-center gap-3">
                  <BookOpen className="w-6 h-6" style={{ color: GOLD }} />
                  Course Curriculum
                </h2>

                {lessons.length === 0 ? (
                  <div className="bg-muted/50 rounded-xl p-8 text-center">
                    <BookOpen className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground">Lessons are being prepared. Check back soon!</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {lessons.map((lesson, idx) => {
                      const isDone = completedSet.has(lesson.id);
                      const hasQuiz = lessonHasQuiz(lesson);
                      const isAccessible = lesson.isFree || isFree || !!enrollment;

                      return (
                        <div
                          key={lesson.id}
                          className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                            isDone
                              ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                              : "bg-muted/30 border-border hover-elevate"
                          }`}
                          data-testid={`lesson-row-${idx}`}
                        >
                          {/* Step number / status */}
                          <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                            isDone ? "bg-green-500 text-white" :
                            !isAccessible ? "bg-muted text-muted-foreground" :
                            "text-white"
                          }`} style={!isDone && isAccessible ? { background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` } : {}}>
                            {isDone ? <CheckCircle className="w-4 h-4" /> :
                             !isAccessible ? <Lock className="w-4 h-4" /> :
                             idx + 1}
                          </div>

                          {/* Lesson info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-semibold text-foreground text-sm truncate">{lesson.title}</h3>
                              {lesson.isFree && !isFree && (
                                <Badge variant="secondary" className="text-xs">Free Preview</Badge>
                              )}
                              {hasQuiz && (
                                <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: GOLD }}>
                                  <Zap className="w-3 h-3" />Quiz
                                </div>
                              )}
                            </div>
                            {lesson.description && (
                              <p className="text-xs text-muted-foreground mt-0.5 truncate">{lesson.description}</p>
                            )}
                          </div>

                          {/* Duration + play */}
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="w-3 h-3" />{lesson.duration}m
                            </span>
                            {isAccessible ? (
                              <Link href={`/courses/${courseId}/lessons/${lesson.id}`}>
                                <Button size="sm" variant="outline" data-testid={`button-lesson-${idx}`}>
                                  <PlayCircle className="w-3.5 h-3.5 mr-1" />
                                  {isDone ? "Review" : "Play"}
                                </Button>
                              </Link>
                            ) : (
                              <Button size="sm" variant="ghost" disabled className="text-muted-foreground" aria-label="Lock">
                                <Lock className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            {/* Right sidebar: instructor + certificate */}
            <div className="space-y-6">

              {/* Instructor Bio */}
              <div className="rounded-xl border border-border p-5">
                <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                  <GraduationCap className="w-5 h-5" style={{ color: GOLD }} />
                  Your Instructor
                </h3>
                <div className="flex items-start gap-4">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-black flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}
                  >
                    N
                  </div>
                  <div>
                    <p className="font-bold text-foreground">{course.instructorName}</p>
                    <p className="text-xs text-muted-foreground mb-2">WashBizHub Founder</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Third-generation laundromat professional, founder of the WashBizHub-member Facebook group: WashBizHub — Laundromat Owners, Techs, Investors & Pros,
                      and recognized industry expert with 15+ years in laundromat operations, equipment, and investment.
                    </p>
                  </div>
                </div>
              </div>

              {/* Certificate Info */}
              {course.certificateEnabled && (
                <div
                  className="rounded-xl border p-5"
                  style={{ background: `${GOLD}08`, borderColor: `${GOLD}40` }}
                >
                  <h3 className="font-bold mb-3 flex items-center gap-2" style={{ color: GOLD }}>
                    <Award className="w-5 h-5" />
                    Earn Your Certificate
                  </h3>
                  <p className="text-sm text-foreground/70 mb-3 leading-relaxed">
                    Complete all lessons and pass the quizzes to earn your{" "}
                    <strong>{course.certificateTitle || "Certificate of Completion"}</strong>.
                    Verifiable and shareable on LinkedIn.
                  </p>
                  <div className="space-y-2">
                    {[
                      "Complete all lessons",
                      "Pass all quizzes (70%+ required)",
                      "Download your certificate instantly",
                    ].map((step, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: GOLD }}>
                          {i + 1}
                        </div>
                        <span className="text-foreground/70">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Course includes summary */}
              <div className="rounded-xl border border-border p-5">
                <h3 className="font-bold text-foreground mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" style={{ color: GOLD }} />
                  This Course Includes
                </h3>
                <ul className="space-y-2.5">
                  {[
                    { icon: BookOpen, text: `${lessons.length} lessons` },
                    { icon: Clock, text: `${durationStr} of content` },
                    { icon: Zap, text: `${quizLessons.length} interactive quizzes with grading` },
                    { icon: CheckCircle2, text: "Instant feedback on every answer" },
                    ...(course.certificateEnabled ? [{ icon: Award, text: "Downloadable certificate" }] : []),
                    ...(!isFree ? [{ icon: Shield, text: "Lifetime access" }] : []),
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm text-foreground/70">
                      <item.icon className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick links to other courses */}
              <div className="rounded-xl border border-border p-5">
                <h3 className="font-bold text-foreground mb-4">More Courses</h3>
                <Link href="/courses">
                  <Button variant="outline" className="w-full" data-testid="button-browse-courses">
                    <GraduationCap className="w-4 h-4 mr-2" />
                    Browse All Courses
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom CTA */}
          <section className="mt-16 rounded-2xl p-8 text-center" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d1f45 100%)` }}>
            <Award className="w-12 h-12 mx-auto mb-4" style={{ color: GOLD }} />
            <h2 className="text-2xl font-bold text-white mb-3">Ready to Start?</h2>
            <p className="text-white/60 mb-6 max-w-lg mx-auto">
              {isFree
                ? "This course is completely free. Start learning professional laundromat skills today."
                : "Invest in your professional development. Get lifetime access and earn your certificate."}
            </p>
            {firstLesson && (
              <Link href={`/courses/${courseId}/lessons/${firstLesson.id}`}>
                <Button
                  size="lg"
                  className="font-bold text-base px-10"
                  style={{ background: `linear-gradient(135deg, ${GOLD}, #b8944d)`, color: NAVY }}
                  data-testid="button-enroll-bottom"
                >
                  <PlayCircle className="w-5 h-5 mr-2" />
                  {isFree ? "Start Learning Free" : "Enroll Now"}
                </Button>
              </Link>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

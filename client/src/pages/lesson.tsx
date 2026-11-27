import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { InteractiveQuiz } from "@/components/InteractiveQuiz";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BookOpen, CheckCircle, ArrowLeft, ArrowRight,
  Clock, Award, PlayCircle, Lock, ChevronLeft,
  GraduationCap, Flame, Zap, Menu, X, TrendingUp
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/hooks/useAuth";

interface Lesson {
  id: string;
  courseId: string;
  title: string;
  content: any;
  order: number;
  duration: number;
  videoUrl: string | null;
  isFree: boolean;
}

interface Course {
  id: string;
  title: string;
  description: string;
  instructorName: string;
}

interface Enrollment {
  id: string;
  progress: number;
  currentLessonId: string | null;
  completedLessons: string[] | null;
}

const NAVY = "#09152B";
const GOLD = "#C8A661";

export default function LessonPage() {
  const { courseId, lessonId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quizComplete, setQuizComplete] = useState(false);
  const userId = user?.id;

  const { data: course } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !!courseId,
  });

  const { data: lessons = [] } = useQuery<Lesson[]>({
    queryKey: [`/api/courses/${courseId}/lessons`],
    enabled: !!courseId,
  });

  const { data: enrollment } = useQuery<Enrollment>({
    queryKey: [`/api/enrollments?userId=${userId}&courseId=${courseId}`],
    enabled: !!userId && !!courseId,
  });

  const currentLesson = lessons.find(l => l.id === lessonId);
  const currentIndex = lessons.findIndex(l => l.id === lessonId);
  const previousLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const completedSet = new Set(enrollment?.completedLessons || []);
  const isCompleted = completedSet.has(lessonId || "");

  const completeLessonMutation = useMutation({
    mutationFn: async ({ score, total }: { score: number; total: number }) => {
      if (!enrollment || !currentLesson) return;
      const completed = [...(enrollment.completedLessons || [])];
      if (!completed.includes(currentLesson.id)) completed.push(currentLesson.id);
      const progress = Math.round((completed.length / lessons.length) * 100);
      await apiRequest("PUT", `/api/enrollments/${enrollment.id}/progress`, {
        progress,
        currentLessonId: nextLesson?.id || currentLesson.id,
        completedLessons: completed,
      });
      return { score, total, passed: (score / total) >= 0.7 };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      if (data?.passed) {
        setQuizComplete(true);
        toast({
          title: "Lesson Complete!",
          description: `You scored ${data.score}/${data.total}. Well done!`,
        });
      }
    },
  });

  if (!currentLesson || !course) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <BookOpen className="w-16 h-16 mx-auto text-muted-foreground" />
          <h3 className="text-xl font-semibold">Lesson not found</h3>
          <Link href={`/courses/${courseId}`}>
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Course
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const lessonContent = currentLesson.content || {};
  const hasQuiz = !!(lessonContent.quiz?.questions?.length);
  const nextLessonUrl = nextLesson ? `/courses/${courseId}/lessons/${nextLesson.id}` : undefined;

  return (
    <>
      <SEO
        title={`${currentLesson.title} — ${course.title}`}
        description={`Learn ${currentLesson.title} — part of the ${course.title} course by Nick Kremers.`}
      />

      <style>{`
        .lesson-prose h2 { font-size:1.375rem; font-weight:700; color:var(--foreground); margin-top:2rem; margin-bottom:0.875rem; padding-bottom:0.5rem; border-bottom:2px solid ${GOLD}40; }
        .lesson-prose h3 { font-size:1.1rem; font-weight:700; color:var(--foreground); margin-top:1.5rem; margin-bottom:0.5rem; }
        .lesson-prose p  { color:var(--muted-foreground); line-height:1.8; margin-bottom:1rem; }
        .lesson-prose ul { padding-left:1.25rem; margin-bottom:1rem; }
        .lesson-prose li { color:var(--muted-foreground); margin-bottom:0.35rem; line-height:1.7; }
        .lesson-prose blockquote { border-left:4px solid ${GOLD}; padding:0.75rem 1.25rem; margin:1.5rem 0; background:${GOLD}08; border-radius:0 8px 8px 0; font-style:italic; }
        .lesson-prose blockquote p { color:var(--foreground); margin:0; font-weight:500; }
        .lesson-prose strong { color:var(--foreground); font-weight:700; }
        .lesson-prose table { width:100%; border-collapse:collapse; margin:1.5rem 0; font-size:0.875rem; }
        .lesson-prose th { background:${NAVY}; color:white; padding:0.75rem 1rem; text-align:left; font-weight:600; }
        .lesson-prose td { padding:0.625rem 1rem; border-bottom:1px solid var(--border); }
        .lesson-prose tr:hover td { background:var(--muted); }
        .lesson-prose hr { border:none; border-top:1px solid var(--border); margin:1.5rem 0; }
      `}</style>

      <div className="min-h-screen bg-background flex flex-col">

        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="flex items-center gap-4 px-4 sm:px-6 h-14">
            {/* Back to course */}
            <Link href={`/courses/${courseId}`}>
              <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-back-to-course">
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">{course.title}</span>
              </button>
            </Link>

            <div className="w-px h-5 bg-border" />

            {/* Lesson title */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{currentLesson.title}</p>
            </div>

            {/* Progress pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted">
              <span className="text-xs font-semibold text-muted-foreground">
                {currentIndex + 1} / {lessons.length}
              </span>
              {enrollment && (
                <div className="flex items-center gap-1.5">
                  <div className="w-16 h-1.5 rounded-full bg-border overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${enrollment.progress}%`, background: GOLD }}
                    />
                  </div>
                  <span className="text-xs font-bold" style={{ color: GOLD }}>{enrollment.progress}%</span>
                </div>
              )}
            </div>

            {/* Sidebar toggle (mobile) */}
            <Button
              size="icon" aria-label="Toggle navigation"
              variant="ghost"
              onClick={() => setSidebarOpen(o => !o)}
              className="sm:hidden"
              data-testid="button-toggle-sidebar"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Lesson Sidebar */}
          <aside
            className={`
              fixed sm:sticky top-14 left-0 h-[calc(100vh-3.5rem)] z-30 bg-background border-r border-border
              transition-transform duration-300 overflow-y-auto flex-shrink-0
              ${sidebarOpen ? "translate-x-0" : "-translate-x-full sm:translate-x-0"}
              w-72
            `}
          >
            {/* Sidebar header */}
            <div className="px-4 py-4 border-b border-border" style={{ background: `${NAVY}08` }}>
              <div className="flex items-center gap-2 mb-2">
                <GraduationCap className="w-4 h-4" style={{ color: GOLD }} />
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Course Content</span>
              </div>
              <p className="text-sm font-semibold text-foreground line-clamp-2">{course.title}</p>
              {enrollment && (
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={enrollment.progress} className="flex-1 h-1.5" />
                  <span className="text-xs font-bold" style={{ color: GOLD }}>{enrollment.progress}%</span>
                </div>
              )}
            </div>

            {/* Lesson list */}
            <div className="p-2">
              {lessons.map((lesson, idx) => {
                const isDone = completedSet.has(lesson.id);
                const isCurrent = lesson.id === lessonId;
                const isAccessible = lesson.isFree || isDone || isCurrent || !!enrollment;

                return (
                  <Link key={lesson.id} href={isAccessible ? `/courses/${courseId}/lessons/${lesson.id}` : "#"}>
                    <div
                      className={`flex items-start gap-3 px-3 py-3 rounded-xl mb-1 cursor-pointer transition-all duration-200 ${
                        isCurrent
                          ? "text-white"
                          : "hover-elevate text-foreground"
                      }`}
                      style={{
                        background: isCurrent ? `linear-gradient(135deg, ${NAVY}, #1e3a6e)` : undefined,
                      }}
                      onClick={() => setSidebarOpen(false)}
                      data-testid={`lesson-link-${idx}`}
                    >
                      {/* Number / status */}
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5 ${
                        isDone ? "bg-green-500 text-white" :
                        isCurrent ? "bg-white/20 text-white" :
                        !isAccessible ? "bg-muted text-muted-foreground" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {isDone ? <CheckCircle className="w-4 h-4" /> :
                         !isAccessible ? <Lock className="w-3 h-3" /> :
                         idx + 1}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-semibold leading-snug line-clamp-2 ${isCurrent ? "text-white" : isDone ? "text-foreground" : !isAccessible ? "text-muted-foreground" : "text-foreground"}`}>
                          {lesson.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs flex items-center gap-1 ${isCurrent ? "text-white/60" : "text-muted-foreground"}`}>
                            <Clock className="w-2.5 h-2.5" />
                            {lesson.duration} min
                          </span>
                          {lesson.isFree && !isDone && (
                            <Badge variant="secondary" className="text-xs py-0 px-1.5 h-4">Free</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </aside>

          {/* Overlay for mobile sidebar */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 bg-black/40 z-20 sm:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 pb-24">

              {/* Lesson Header */}
              <div className="mb-8">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="outline" className="text-xs">
                    Lesson {currentIndex + 1} of {lessons.length}
                  </Badge>
                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {currentLesson.duration} min read
                  </Badge>
                  {isCompleted && (
                    <Badge className="text-xs bg-green-600 text-white flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      Completed
                    </Badge>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-3 leading-tight" style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.02em" }}>
                  {currentLesson.title}
                </h1>
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}>
                      N
                    </div>
                    <span>Nick Kremers</span>
                  </div>
                  <span>·</span>
                  <span>WashBizHub Academy</span>
                </div>
                <div className="mt-4 h-px" style={{ background: `linear-gradient(90deg, ${GOLD}60, transparent)` }} />
              </div>

              {/* Video placeholder */}
              {lessonContent.video && (
                <div className="mb-8 rounded-2xl overflow-hidden border border-border aspect-video bg-slate-900 flex items-center justify-center">
                  <div className="text-center">
                    <PlayCircle className="w-16 h-16 mx-auto mb-3 text-white/40" />
                    <p className="text-white/60 text-sm">Video lesson — {currentLesson.duration} minutes</p>
                  </div>
                </div>
              )}

              {/* Lesson text content */}
              {lessonContent.text && (
                <article className="lesson-prose mb-8">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {lessonContent.text}
                  </ReactMarkdown>
                </article>
              )}

              {/* Key Takeaways (if provided as resources) */}
              {lessonContent.keyTakeaways?.length > 0 && (
                <div className="mb-8 rounded-2xl p-6 border border-[#C8A661]/30 dark:border-[#C8A661]/30" style={{ background: `${GOLD}08` }}>
                  <h3 className="font-bold text-base mb-4 flex items-center gap-2" style={{ color: GOLD }}>
                    <TrendingUp className="w-5 h-5" />
                    Key Takeaways
                  </h3>
                  <ul className="space-y-2">
                    {lessonContent.keyTakeaways.map((t: string, i: number) => (
                      <li key={i} className="flex items-start gap-3 text-sm">
                        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold text-white" style={{ background: GOLD }}>
                          {i + 1}
                        </div>
                        <span className="text-foreground/80">{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Doctrine Quote */}
              {lessonContent.doctrineQuote && (
                <div className="mb-8 rounded-2xl p-6 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d1f45 100%)` }}>
                  <div className="absolute top-4 left-4 text-6xl font-black opacity-10" style={{ color: GOLD, fontFamily: "Georgia, serif" }}>"</div>
                  <blockquote className="relative z-10">
                    <p className="text-lg font-semibold leading-relaxed italic text-white/90 mb-3">
                      "{lessonContent.doctrineQuote}"
                    </p>
                    <footer className="text-sm font-bold" style={{ color: GOLD }}>
                      — Nick Kremers, The Laundromat Bible
                    </footer>
                  </blockquote>
                </div>
              )}

              {/* Quiz Section */}
              {hasQuiz && (
                <div className="mt-10">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex-1 h-px bg-border" />
                    <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-muted">
                      <Zap className="w-4 h-4" style={{ color: GOLD }} />
                      <span className="text-sm font-bold text-foreground">Knowledge Check</span>
                    </div>
                    <div className="flex-1 h-px bg-border" />
                  </div>

                  <p className="text-center text-sm text-muted-foreground mb-6">
                    {lessonContent.quiz.questions.length} questions · Answer each to unlock the next lesson
                  </p>

                  <InteractiveQuiz
                    title={currentLesson.title}
                    questions={lessonContent.quiz.questions}
                    lessonId={currentLesson.id}
                    onComplete={(score, total) => {
                      completeLessonMutation.mutate({ score, total });
                    }}
                    passingScore={lessonContent.quiz.passingScore || 70}
                    nextLessonUrl={nextLessonUrl}
                  />
                </div>
              )}

              {/* No quiz — manual complete */}
              {!hasQuiz && !isCompleted && (
                <div className="mt-8 p-6 rounded-2xl border border-border text-center">
                  <Award className="w-10 h-10 mx-auto mb-3" style={{ color: GOLD }} />
                  <p className="font-semibold text-foreground mb-4">Ready to mark this lesson complete?</p>
                  <Button
                    onClick={() => completeLessonMutation.mutate({ score: 1, total: 1 })}
                    style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}
                    className="text-white font-semibold"
                    data-testid="button-complete-lesson"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark Complete
                  </Button>
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="mt-12 pt-6 border-t border-border flex items-center justify-between gap-4">
                {previousLesson ? (
                  <Link href={`/courses/${courseId}/lessons/${previousLesson.id}`}>
                    <Button variant="outline" data-testid="button-previous">
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      <span className="hidden sm:inline">Previous: </span>{previousLesson.title.substring(0, 25)}{previousLesson.title.length > 25 ? "…" : ""}
                    </Button>
                  </Link>
                ) : (
                  <Link href={`/courses/${courseId}`}>
                    <Button variant="outline" data-testid="button-back-to-course">
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Course Overview
                    </Button>
                  </Link>
                )}

                {nextLesson ? (
                  <Link href={`/courses/${courseId}/lessons/${nextLesson.id}`}>
                    <Button
                      style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}
                      className="text-white font-semibold"
                      data-testid="button-next"
                    >
                      <span className="hidden sm:inline">Next: </span>{nextLesson.title.substring(0, 25)}{nextLesson.title.length > 25 ? "…" : ""}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                ) : (
                  <Link href={`/courses/${courseId}`}>
                    <Button
                      style={{ background: `linear-gradient(135deg, #16a34a, #15803d)` }}
                      className="text-white font-semibold"
                      data-testid="button-finish"
                    >
                      <Award className="w-4 h-4 mr-2" />
                      Finish Course
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
}

import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getChapterById, getNextChapter, getPreviousChapter, DOCTRINE_CHAPTERS } from "@/data/doctrine-content";
import type { DoctrineChapterContent, QuizQuestion } from "@/data/doctrine-content";
import { DoctrinePodcastPlayer } from "@/components/DoctrinePodcastPlayer";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BookOpen, ChevronLeft, ChevronRight, CheckCircle, Lock,
  ArrowLeft, ArrowRight, Clock, Award, FileText, Download,
  Wrench, Lightbulb, ListChecks, Menu, X, GraduationCap,
  Crown, Loader2
} from "lucide-react";

const NAVY = "#09152B";
const GOLD = "#C8A661";
const TEAL = "#2BB5B2";

export default function DoctrineChapterPage() {
  const { chapterId } = useParams<{ chapterId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState<{ score: number; total: number } | null>(null);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());

  const chapter = chapterId ? getChapterById(chapterId) : undefined;
  const nextChapter = chapterId ? getNextChapter(chapterId) : undefined;
  const previousChapter = chapterId ? getPreviousChapter(chapterId) : undefined;

  const { data: progressData } = useQuery<{ completedChapters: string[]; overallProgress: number; isEnrolled: boolean }>({
    queryKey: ["/api/doctrine/progress"],
    enabled: !!user,
  });

  const completedChapters = new Set(progressData?.completedChapters || []);
  const isEnrolled = progressData?.isEnrolled || false;
  const isComplete = chapterId ? completedChapters.has(chapterId) : false;

  const canAccess = chapter ? (chapter.isFree || isEnrolled) : false;

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!chapterId) return;
      await apiRequest("POST", `/api/doctrine/chapters/${chapterId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctrine/progress"] });
      toast({ title: "Chapter completed!", description: "Your progress has been saved." });
    },
  });

  useEffect(() => {
    setQuizStarted(false);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(null);
    setCheckedItems(new Set());
    window.scrollTo(0, 0);
  }, [chapterId]);

  if (!chapter) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-2">Chapter Not Found</h1>
          <Link href="/doctrine">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Doctrine Academy
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!canAccess) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-6 py-16 text-center">
          <div className="h-16 w-16 rounded-2xl flex items-center justify-center mx-auto mb-6" style={{ background: `${GOLD}20` }}>
            <Lock className="w-8 h-8" style={{ color: GOLD }} />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-3">Premium Content</h1>
          <p className="text-muted-foreground mb-2">Chapter {chapter.number}: {chapter.title}</p>
          <p className="text-sm text-muted-foreground mb-8 max-w-lg mx-auto">
            This chapter is part of The Laundromat Doctrine Academy. Enroll for $499 one-time or upgrade to Business tier for full access.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/doctrine#pricing">
              <Button size="lg" className="gap-2 font-bold" style={{ background: GOLD, color: NAVY }} data-testid="button-enroll-locked">
                <Crown className="w-5 h-5" />
                Get Full Access — $499
              </Button>
            </Link>
            <Link href="/doctrine">
              <Button size="lg" variant="outline" className="gap-2" data-testid="button-back-locked">
                <ArrowLeft className="w-5 h-5" />
                Back to Academy
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  function handleQuizSubmit() {
    if (!chapter) return;
    const total = chapter.quizQuestions.length;
    let score = 0;
    chapter.quizQuestions.forEach((q) => {
      if (quizAnswers[q.id] === q.correctIndex) score++;
    });
    setQuizScore({ score, total });
    setQuizSubmitted(true);

    if (score / total >= 0.7 && !isComplete && user) {
      completeMutation.mutate();
    }
  }

  function toggleCheckItem(key: string) {
    setCheckedItems(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const currentIdx = DOCTRINE_CHAPTERS.findIndex(c => c.id === chapterId);

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={`Ch ${chapter.number}: ${chapter.title} — The Laundromat Doctrine`}
        description={chapter.subtitle}
        canonicalUrl={`/doctrine/${chapter.id}`}
      />

      {/* Top Bar */}
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              size="icon" aria-label="Close"
              variant="ghost"
              className="lg:hidden shrink-0"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="button-toggle-sidebar"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
            <Link href="/doctrine">
              <Button variant="ghost" size="sm" className="gap-1 shrink-0" data-testid="link-back-doctrine">
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Academy</span>
              </Button>
            </Link>
            <span className="text-sm text-muted-foreground truncate">
              Ch {chapter.number}: {chapter.title}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {progressData && (
              <div className="hidden sm:flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{progressData.overallProgress}%</span>
                <Progress value={progressData.overallProgress} className="w-20 h-1.5" />
              </div>
            )}
            {isComplete && (
              <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20 text-xs">
                <CheckCircle className="w-3 h-3 mr-1" />
                Done
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? "fixed inset-0 z-40 bg-background" : "hidden"} lg:block lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:w-64 lg:shrink-0 border-r overflow-y-auto`}>
          <div className="p-4">
            <div className="flex items-center justify-between mb-4 lg:hidden">
              <span className="font-semibold text-foreground text-sm">Chapters</span>
              <Button size="icon" aria-label="Close" variant="ghost" onClick={() => setSidebarOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-1">
              {DOCTRINE_CHAPTERS.map((ch) => {
                const isCurrent = ch.id === chapterId;
                const isDone = completedChapters.has(ch.id);
                const isAccessible = ch.isFree || isEnrolled;

                return (
                  <div
                    key={ch.id}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm cursor-pointer transition-colors ${
                      isCurrent
                        ? "bg-muted font-semibold text-foreground"
                        : isAccessible
                          ? "text-muted-foreground hover-elevate"
                          : "text-muted-foreground/50"
                    }`}
                    onClick={() => {
                      if (isAccessible) {
                        setLocation(`/doctrine/${ch.id}`);
                        setSidebarOpen(false);
                      }
                    }}
                    data-testid={`sidebar-chapter-${ch.id}`}
                  >
                    <span className="shrink-0">
                      {isDone ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : !isAccessible ? (
                        <Lock className="w-3.5 h-3.5 text-muted-foreground/40" />
                      ) : isCurrent ? (
                        <BookOpen className="w-4 h-4" style={{ color: GOLD }} />
                      ) : (
                        <span className="w-4 h-4 flex items-center justify-center text-xs font-mono">{ch.number}</span>
                      )}
                    </span>
                    <span className="truncate">{ch.title}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0">
          <div className="max-w-3xl mx-auto px-6 py-8 md:py-12">
            {/* Chapter Header */}
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Badge variant="secondary" className="text-xs bg-muted">Part {chapter.part}</Badge>
                <Badge variant="outline" className="text-xs">Chapter {chapter.number}</Badge>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {chapter.estimatedMinutes} min read
                </div>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2" data-testid="heading-chapter-title">
                {chapter.title}
              </h1>
              <p className="text-lg text-muted-foreground">{chapter.subtitle}</p>

              {chapter.epigraph && (
                <blockquote className="mt-6 border-l-4 pl-4 italic text-muted-foreground" style={{ borderColor: GOLD }}>
                  "{chapter.epigraph}"
                </blockquote>
              )}

              {chapterId && (
                <div className="mt-6">
                  <DoctrinePodcastPlayer
                    chapterId={chapterId}
                    chapterTitle={chapter.title}
                    chapterSubtitle={chapter.subtitle}
                    content={chapter.content}
                    keyTakeaways={chapter.keyTakeaways || []}
                  />
                </div>
              )}
            </div>

            <Separator className="mb-8" />

            {/* Chapter Content */}
            <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none
              prose-headings:text-foreground prose-p:text-foreground/90
              prose-strong:text-foreground prose-a:text-primary
              prose-blockquote:border-l-[#C8A661] prose-blockquote:bg-muted/50 prose-blockquote:px-4 prose-blockquote:py-3 prose-blockquote:rounded-r-md
              prose-table:text-sm prose-th:bg-muted prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-td:border-b
              prose-li:text-foreground/90"
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  li: ({ children, ...props }) => {
                    const text = String(children);
                    if (text.startsWith("[ ] ") || text.startsWith("[x] ")) {
                      const isCheckedMd = text.startsWith("[x] ");
                      const label = text.replace(/^\[[ x]\] /, "");
                      const key = `check-${label.slice(0, 30)}`;
                      const isChecked = checkedItems.has(key) || isCheckedMd;
                      return (
                        <li className="list-none flex items-start gap-2 -ml-6" {...props}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCheckItem(key)}
                            className="mt-1 h-4 w-4 rounded accent-[#C8A661] cursor-pointer shrink-0"
                            data-testid={`checkbox-${key}`}
                          />
                          <span className={isChecked ? "line-through opacity-60" : ""}>{label}</span>
                        </li>
                      );
                    }
                    return <li {...props}>{children}</li>;
                  },
                }}
              />
            </div>

            {/* Key Takeaways */}
            <div className="mt-12 border rounded-xl overflow-hidden">
              <div className="px-6 py-4 flex items-center gap-2" style={{ background: `${GOLD}15` }}>
                <Lightbulb className="w-5 h-5" style={{ color: GOLD }} />
                <h3 className="font-bold text-foreground">Key Takeaways</h3>
              </div>
              <div className="p-6 space-y-3">
                {chapter.keyTakeaways.map((t, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: TEAL }} />
                    <span className="text-sm text-foreground">{t}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Items */}
            {chapter.actionItems.length > 0 && (
              <div className="mt-6 border rounded-xl overflow-hidden">
                <div className="px-6 py-4 flex items-center gap-2" style={{ background: `${TEAL}15` }}>
                  <ListChecks className="w-5 h-5" style={{ color: TEAL }} />
                  <h3 className="font-bold text-foreground">Action Items</h3>
                </div>
                <div className="p-6 space-y-3">
                  {chapter.actionItems.map((a, i) => {
                    const key = `action-${i}`;
                    return (
                      <label key={i} className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checkedItems.has(key)}
                          onChange={() => toggleCheckItem(key)}
                          className="mt-1 h-4 w-4 rounded accent-[#2BB5B2] cursor-pointer shrink-0"
                        />
                        <span className={`text-sm text-foreground ${checkedItems.has(key) ? "line-through opacity-60" : ""}`}>{a}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Related Templates */}
            {chapter.relatedTemplates.length > 0 && (
              <div className="mt-6 border rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Download className="w-5 h-5" style={{ color: GOLD }} />
                  <h3 className="font-bold text-foreground">Templates from This Chapter</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {chapter.relatedTemplates.map(slug => (
                    <Link key={slug} href="/templates">
                      <Badge variant="outline" className="cursor-pointer hover-elevate gap-1.5 py-1.5">
                        <FileText className="w-3 h-3" />
                        {slug.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Knowledge Check */}
            {chapter.quizQuestions.length > 0 && (
              <div className="mt-12 border rounded-xl overflow-hidden">
                <div className="px-6 py-4 flex items-center gap-2" style={{ background: NAVY }}>
                  <GraduationCap className="w-5 h-5" style={{ color: GOLD }} />
                  <h3 className="font-bold text-white">Knowledge Check</h3>
                  {quizScore && (
                    <Badge className="ml-auto" style={{ background: quizScore.score / quizScore.total >= 0.7 ? TEAL : "#ef4444" }}>
                      {quizScore.score}/{quizScore.total}
                    </Badge>
                  )}
                </div>

                {!quizStarted ? (
                  <div className="p-6 text-center">
                    <p className="text-sm text-muted-foreground mb-4">
                      Test your understanding of this chapter with {chapter.quizQuestions.length} questions. Score 70% or higher to mark this chapter as complete.
                    </p>
                    <Button onClick={() => setQuizStarted(true)} className="gap-2" style={{ background: GOLD, color: NAVY }} data-testid="button-start-quiz">
                      <GraduationCap className="w-4 h-4" />
                      Start Knowledge Check
                    </Button>
                  </div>
                ) : (
                  <div className="p-6 space-y-6">
                    {chapter.quizQuestions.map((q, qIdx) => (
                      <div key={q.id} className="space-y-3">
                        <p className="font-medium text-foreground text-sm">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = quizAnswers[q.id] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let borderColor = "border-muted";
                            if (quizSubmitted) {
                              if (isCorrect) borderColor = "border-green-500 bg-green-500/5";
                              else if (isSelected && !isCorrect) borderColor = "border-red-500 bg-red-500/5";
                            } else if (isSelected) {
                              borderColor = "border-[#C8A661]";
                            }

                            return (
                              <button
                                key={oIdx}
                                disabled={quizSubmitted}
                                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${borderColor} ${!quizSubmitted ? "hover-elevate cursor-pointer" : ""}`}
                                onClick={() => {
                                  if (!quizSubmitted) {
                                    setQuizAnswers(prev => ({ ...prev, [q.id]: oIdx }));
                                  }
                                }}
                                data-testid={`quiz-option-${q.id}-${oIdx}`}
                              >
                                <span className={`${isSelected ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                                  {String.fromCharCode(65 + oIdx)}. {opt}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className={`text-xs px-3 py-2 rounded-md ${quizAnswers[q.id] === q.correctIndex ? "bg-green-500/10 text-green-600 dark:text-green-400" : "bg-red-500/10 text-red-600 dark:text-red-400"}`}>
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}

                    {!quizSubmitted ? (
                      <Button
                        onClick={handleQuizSubmit}
                        disabled={Object.keys(quizAnswers).length < chapter.quizQuestions.length}
                        className="w-full gap-2 font-bold"
                        style={{ background: GOLD, color: NAVY }}
                        data-testid="button-submit-quiz"
                      >
                        {completeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        Submit Answers
                      </Button>
                    ) : (
                      <div className="text-center space-y-3">
                        {quizScore && quizScore.score / quizScore.total >= 0.7 ? (
                          <div className="flex items-center justify-center gap-2 text-green-500">
                            <Award className="w-5 h-5" />
                            <span className="font-bold">Passed! Chapter marked as complete.</span>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm text-muted-foreground">You need 70% to pass. Review the content and try again.</p>
                            <Button
                              variant="outline"
                              onClick={() => {
                                setQuizAnswers({});
                                setQuizSubmitted(false);
                                setQuizScore(null);
                              }}
                              data-testid="button-retry-quiz"
                            >
                              Try Again
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="mt-12 flex items-center justify-between gap-4 flex-wrap">
              {previousChapter ? (
                <Link href={`/doctrine/${previousChapter.id}`}>
                  <Button variant="outline" className="gap-2" data-testid="button-prev-chapter">
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Ch {previousChapter.number}: </span>{previousChapter.title}
                  </Button>
                </Link>
              ) : (
                <Link href="/doctrine">
                  <Button variant="outline" className="gap-2">
                    <ChevronLeft className="w-4 h-4" />
                    Academy Home
                  </Button>
                </Link>
              )}

              {nextChapter ? (
                <Link href={nextChapter.isFree || isEnrolled ? `/doctrine/${nextChapter.id}` : "/doctrine#pricing"}>
                  <Button className="gap-2" style={{ background: GOLD, color: NAVY }} data-testid="button-next-chapter">
                    <span className="hidden sm:inline">Ch {nextChapter.number}: </span>{nextChapter.title}
                    {nextChapter.isFree || isEnrolled ? <ChevronRight className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </Button>
                </Link>
              ) : (
                <Link href="/doctrine">
                  <Button className="gap-2" style={{ background: GOLD, color: NAVY }}>
                    Back to Academy
                    <Award className="w-4 h-4" />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

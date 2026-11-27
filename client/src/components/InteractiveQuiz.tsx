import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { apiRequest } from "@/lib/queryClient";
import {
  CheckCircle2, XCircle, Trophy, Zap, Flame, ArrowRight, RotateCcw,
  Lightbulb, Star, Target, Award, BookOpen, Clock, ChevronDown, ChevronUp,
  TrendingUp, Shield
} from "lucide-react";

/* ─── types ──────────────────────────────────────────────────────────────── */
interface QuizQuestion {
  id: string | number;
  question: string;
  type: "multiple_choice" | "true_false" | "scenario";
  options: string[];
  correctAnswer?: number;
  explanation?: string;
  hint?: string;
  points?: number;
  category?: string;
}

interface FeedbackData {
  correct: boolean;
  correctAnswer: number;
  explanation: string | null;
  hint: string | null;
  points: number;
  category: string | null;
}

interface QuestionRecord {
  questionId: string | number;
  selectedAnswer: number;
  correct: boolean;
  correctAnswer: number;
  explanation: string | null;
  question: string;
  options: string[];
  xpEarned: number;
}

interface InteractiveQuizProps {
  title: string;
  description?: string;
  questions: QuizQuestion[];
  lessonId: string;
  onComplete: (score: number, total: number) => void;
  passingScore?: number;
  nextLessonUrl?: string;
}

/* ─── constants ──────────────────────────────────────────────────────────── */
const OPTION_LETTERS = ["A", "B", "C", "D", "E"];
const NAVY = "#09152B";
const GOLD = "#C8A661";
const XP_PER_CORRECT = 10;
const XP_PER_STREAK_BONUS = 5;

function scoreToStars(pct: number) {
  if (pct >= 90) return 3;
  if (pct >= 70) return 2;
  if (pct >= 50) return 1;
  return 0;
}

function getGradeLabel(pct: number) {
  if (pct >= 90) return { label: "Outstanding", color: "#22C55E" };
  if (pct >= 80) return { label: "Excellent", color: "#A3E635" };
  if (pct >= 70) return { label: "Good Work", color: GOLD };
  if (pct >= 60) return { label: "Keep Going", color: "#FB923C" };
  return { label: "Review & Retry", color: "#EF4444" };
}

/* ─── XP Float Animation ─────────────────────────────────────────────────── */
interface XPFloat {
  id: number;
  amount: number;
  correct: boolean;
  x: number;
}

/* ─── main component ─────────────────────────────────────────────────────── */
export function InteractiveQuiz({
  title,
  questions,
  lessonId,
  onComplete,
  passingScore = 70,
  nextLessonUrl,
}: InteractiveQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<FeedbackData | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  const [records, setRecords] = useState<QuestionRecord[]>([]);
  const [totalXP, setTotalXP] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [hintUsed, setHintUsed] = useState(false);
  const [xpFloats, setXpFloats] = useState<XPFloat[]>([]);
  const [floatCounter, setFloatCounter] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [reviewExpanded, setReviewExpanded] = useState<number | null>(null);
  const [animateScore, setAnimateScore] = useState(false);
  const floatRef = useRef(floatCounter);
  floatRef.current = floatCounter;

  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex) / questions.length) * 100;

  /* dot states */
  const getDotState = (idx: number) => {
    const rec = records[idx];
    if (!rec) return idx === currentIndex ? "current" : "pending";
    return rec.correct ? "correct" : "wrong";
  };

  /* spawn XP float */
  const spawnXpFloat = useCallback((amount: number, correct: boolean) => {
    const id = floatRef.current + 1;
    setFloatCounter(id);
    const x = 40 + Math.random() * 20;
    setXpFloats(prev => [...prev, { id, amount, correct, x }]);
    setTimeout(() => setXpFloats(prev => prev.filter(f => f.id !== id)), 1400);
  }, []);

  /* handle answer click */
  const handleSelect = async (answerIdx: number) => {
    if (feedback || isGrading || selectedAnswer !== null) return;
    setSelectedAnswer(answerIdx);
    setIsGrading(true);

    try {
      const res = await apiRequest("POST", `/api/lessons/${lessonId}/grade/question`, {
        questionId: currentQuestion.id,
        answer: answerIdx,
      });
      const data: FeedbackData = await res.json();
      setFeedback(data);

      const newStreak = data.correct ? streak + 1 : 0;
      const streakBonus = data.correct && newStreak > 1 ? XP_PER_STREAK_BONUS : 0;
      const xpEarned = data.correct ? (hintUsed ? Math.floor(data.points * 0.5) : data.points) + streakBonus : 2;

      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
      setTotalXP(prev => prev + xpEarned);
      spawnXpFloat(xpEarned, data.correct);

      setRecords(prev => [...prev, {
        questionId: currentQuestion.id,
        selectedAnswer: answerIdx,
        correct: data.correct,
        correctAnswer: data.correctAnswer,
        explanation: data.explanation,
        question: currentQuestion.question,
        options: currentQuestion.options,
        xpEarned,
      }]);
    } catch {
      /* fallback: allow continuation without grading */
      setFeedback({ correct: false, correctAnswer: 0, explanation: null, hint: null, points: 10, category: null });
    } finally {
      setIsGrading(false);
    }
  };

  /* advance to next question or finish */
  const handleContinue = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(i => i + 1);
      setSelectedAnswer(null);
      setFeedback(null);
      setShowHint(false);
      setHintUsed(false);
    } else {
      setIsComplete(true);
      setTimeout(() => setAnimateScore(true), 300);
      const correctCount = records.filter(r => r.correct).length + (feedback?.correct ? 1 : 0);
      onComplete(correctCount, questions.length);
    }
  };

  /* restart */
  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setFeedback(null);
    setIsGrading(false);
    setRecords([]);
    setTotalXP(0);
    setStreak(0);
    setBestStreak(0);
    setShowHint(false);
    setHintUsed(false);
    setIsComplete(false);
    setAnimateScore(false);
    setReviewExpanded(null);
  };

  /* ── RESULTS SCREEN ─────────────────────────────────────────────────── */
  if (isComplete) {
    const correct = records.filter(r => r.correct).length;
    const pct = Math.round((correct / questions.length) * 100);
    const stars = scoreToStars(pct);
    const grade = getGradeLabel(pct);
    const passed = pct >= passingScore;
    const circumference = 2 * Math.PI * 54;
    const dashOffset = circumference - (animateScore ? (pct / 100) * circumference : circumference);

    return (
      <div className="max-w-2xl mx-auto">
        <style>{`
          @keyframes slideUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
          @keyframes popIn  { 0%{transform:scale(0.6);opacity:0} 70%{transform:scale(1.1)} 100%{transform:scale(1);opacity:1} }
          @keyframes ringFill { from{stroke-dashoffset:${circumference}px} to{stroke-dashoffset:${dashOffset}px} }
          .slide-up { animation: slideUp 0.4s ease both; }
          .pop-in   { animation: popIn 0.5s ease both; }
          .ring-animate { transition: stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1); }
        `}</style>

        {/* Score Card */}
        <div className="rounded-2xl overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d1f45 100%)` }}>
          {/* Stars */}
          <div className="flex justify-center pt-8 pb-4 gap-2">
            {[0,1,2].map(i => (
              <Star
                key={i}
                className="w-9 h-9"
                style={{
                  fill: i < stars ? GOLD : "transparent",
                  stroke: i < stars ? GOLD : "#4B5563",
                  transition: `all 0.3s ease ${i * 0.15}s`,
                  transform: animateScore && i < stars ? "scale(1.2)" : "scale(1)",
                }}
              />
            ))}
          </div>

          {/* Score Ring */}
          <div className="flex justify-center pb-4">
            <div className="relative w-36 h-36">
              <svg width="144" height="144" viewBox="0 0 144 144" className="-rotate-90">
                <circle cx="72" cy="72" r="54" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
                <circle
                  cx="72" cy="72" r="54"
                  fill="none"
                  stroke={grade.color}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${circumference}`}
                  strokeDashoffset={dashOffset}
                  className="ring-animate"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black text-white">{pct}%</span>
                <span className="text-xs font-semibold" style={{ color: grade.color }}>{grade.label}</span>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-px mx-6 mb-6" style={{ background: "rgba(255,255,255,0.1)", borderRadius: 12, overflow: "hidden" }}>
            {[
              { icon: <CheckCircle2 className="w-5 h-5" style={{ color: "#22C55E" }} />, value: `${correct}/${questions.length}`, label: "Correct" },
              { icon: <Zap className="w-5 h-5" style={{ color: GOLD }} />, value: `+${totalXP}`, label: "XP Earned" },
              { icon: <Flame className="w-5 h-5" style={{ color: "#F97316" }} />, value: bestStreak, label: "Best Streak" },
            ].map((s, i) => (
              <div key={i} className="flex flex-col items-center py-4 gap-1" style={{ background: "rgba(9,21,43,0.6)" }}>
                {s.icon}
                <span className="text-2xl font-black text-white">{s.value}</span>
                <span className="text-xs text-white/50 font-medium">{s.label}</span>
              </div>
            ))}
          </div>

          {/* Pass/Fail banner */}
          <div className={`mx-6 mb-6 rounded-xl p-4 text-center flex items-center justify-center gap-3 ${passed ? "bg-green-500/20 border border-green-500/30" : "bg-red-500/20 border border-red-500/30"}`}>
            {passed ? <Award className="w-6 h-6 text-green-400" /> : <Target className="w-6 h-6 text-red-400" />}
            <div>
              <p className="font-bold text-white text-sm">{passed ? "Lesson Passed! Certificate Progress Updated" : `Need ${passingScore}% to Pass`}</p>
              <p className="text-xs text-white/60 mt-0.5">{passed ? "You've demonstrated mastery of this material" : "Review the explanations below and retake when ready"}</p>
            </div>
          </div>
        </div>

        {/* Question Review */}
        <div className="mt-4 rounded-2xl border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center gap-2" style={{ background: "rgba(9,21,43,0.04)" }}>
            <BookOpen className="w-4 h-4 text-muted-foreground" />
            <span className="font-semibold text-sm">Question Review</span>
          </div>
          {records.map((rec, i) => (
            <div key={i} className="border-b border-border last:border-0">
              <button
                onClick={() => setReviewExpanded(reviewExpanded === i ? null : i)}
                className="w-full flex items-center gap-3 px-5 py-4 text-left hover-elevate"
                data-testid={`review-question-${i}`}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${rec.correct ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
                  {rec.correct
                    ? <CheckCircle2 className="w-4 h-4 text-green-600" />
                    : <XCircle className="w-4 h-4 text-red-500" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground line-clamp-1">Q{i + 1}: {rec.question}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                    <Zap className="w-3 h-3" style={{ color: GOLD }} />
                    +{rec.xpEarned} XP
                    {rec.correct ? "" : ` · Your answer: ${OPTION_LETTERS[rec.selectedAnswer]}`}
                  </p>
                </div>
                {reviewExpanded === i ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />}
              </button>

              {reviewExpanded === i && (
                <div className="px-5 pb-5 space-y-3 bg-muted/30">
                  <div className="grid gap-2 pt-1">
                    {rec.options.map((opt, oi) => {
                      const isCorrect = oi === rec.correctAnswer;
                      const isSelected = oi === rec.selectedAnswer;
                      return (
                        <div
                          key={oi}
                          className={`flex items-center gap-3 p-3 rounded-lg text-sm ${
                            isCorrect ? "bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800" :
                            isSelected && !isCorrect ? "bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800" :
                            "bg-background border border-border"
                          }`}
                        >
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                            isCorrect ? "bg-green-500 text-white" :
                            isSelected ? "bg-red-500 text-white" :
                            "bg-muted text-muted-foreground"
                          }`}>{OPTION_LETTERS[oi]}</span>
                          <span className={`flex-1 ${isCorrect ? "font-semibold text-green-700 dark:text-green-400" : isSelected ? "text-red-700 dark:text-red-400" : "text-muted-foreground"}`}>{opt}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />}
                          {isSelected && !isCorrect && <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                  {rec.explanation && (
                    <div className="flex gap-3 p-3 rounded-lg" style={{ background: `${GOLD}15`, border: `1px solid ${GOLD}40` }}>
                      <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: GOLD }} />
                      <p className="text-sm text-foreground/80">{rec.explanation}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CTAs */}
        <div className="flex gap-3 mt-5">
          <Button variant="outline" onClick={handleRestart} className="flex-1" data-testid="button-retake-quiz">
            <RotateCcw className="w-4 h-4 mr-2" />
            Retake Quiz
          </Button>
          {passed && nextLessonUrl && (
            <Button
              className="flex-1 font-semibold text-white"
              style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}
              onClick={() => window.location.href = nextLessonUrl}
              data-testid="button-next-lesson"
            >
              Next Lesson
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
          {passed && !nextLessonUrl && (
            <Button
              className="flex-1 font-semibold text-white"
              style={{ background: `linear-gradient(135deg, #16a34a, #15803d)` }}
              data-testid="button-complete"
            >
              <Award className="w-4 h-4 mr-2" />
              Course Complete!
            </Button>
          )}
        </div>
      </div>
    );
  }

  /* ── QUIZ IN PROGRESS ───────────────────────────────────────────────── */
  const currentHint = currentQuestion?.hint ?? null;
  const optionLetters = OPTION_LETTERS;

  return (
    <div className="max-w-2xl mx-auto relative">
      <style>{`
        @keyframes xpFloat {
          0%   { opacity:1; transform:translateY(0) scale(1); }
          60%  { opacity:1; transform:translateY(-40px) scale(1.1); }
          100% { opacity:0; transform:translateY(-70px) scale(0.9); }
        }
        @keyframes wrongShake {
          0%,100% { transform:translateX(0); }
          20%     { transform:translateX(-8px); }
          40%     { transform:translateX(8px); }
          60%     { transform:translateX(-5px); }
          80%     { transform:translateX(5px); }
        }
        @keyframes correctPop {
          0%   { transform:scale(1); }
          40%  { transform:scale(1.04); }
          70%  { transform:scale(0.98); }
          100% { transform:scale(1); }
        }
        @keyframes explanationSlide {
          from { opacity:0; transform:translateY(-10px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes fadeInQuestion {
          from { opacity:0; transform:translateY(12px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .xp-float { animation: xpFloat 1.4s ease-out forwards; position:absolute; pointer-events:none; font-weight:800; font-size:18px; z-index:50; }
        .wrong-shake { animation: wrongShake 0.4s ease; }
        .correct-pop { animation: correctPop 0.35s ease; }
        .explanation-slide { animation: explanationSlide 0.3s ease both; }
        .fade-in-question { animation: fadeInQuestion 0.3s ease both; }
      `}</style>

      {/* XP Floats */}
      {xpFloats.map(f => (
        <div
          key={f.id}
          className="xp-float"
          style={{
            left: `${f.x}%`,
            top: "40%",
            color: f.correct ? "#22C55E" : "#94A3B8",
          }}
        >
          {f.correct ? `+${f.amount} XP` : `+${f.amount} XP`}
        </div>
      ))}

      {/* Header Bar */}
      <div className="rounded-2xl mb-4 overflow-hidden" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0d1f45 100%)` }}>
        <div className="px-5 py-4">
          {/* Top row: streak + XP */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${streak > 0 ? "bg-[#C8A661]/20 border border-[#C8A661]/30" : "bg-white/5 border border-white/10"}`}>
                <Flame className={`w-4 h-4 ${streak > 0 ? "text-[#C8A661]" : "text-white/30"}`} />
                <span className={`text-sm font-bold ${streak > 0 ? "text-[#C8A661]" : "text-white/30"}`}>{streak}</span>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C8A661]/20 border border-[#C8A661]/30">
                <Zap className="w-4 h-4" style={{ color: GOLD }} />
                <span className="text-sm font-bold" style={{ color: GOLD }}>{totalXP} XP</span>
              </div>
            </div>
            <div className="text-white/50 text-sm font-medium">
              {currentIndex + 1} / {questions.length}
            </div>
          </div>

          {/* Progress dots */}
          <div className="flex items-center gap-1.5 mb-3">
            {questions.map((_, i) => {
              const state = getDotState(i);
              return (
                <div
                  key={i}
                  className="rounded-full transition-all duration-300"
                  style={{
                    width: state === "current" ? 24 : 10,
                    height: 10,
                    background:
                      state === "correct" ? "#22C55E" :
                      state === "wrong" ? "#EF4444" :
                      state === "current" ? GOLD :
                      "rgba(255,255,255,0.15)",
                  }}
                />
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${GOLD}, #e6c57a)` }}
            />
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden" key={currentIndex}>
        <div className="p-6 fade-in-question">
          {/* Type + Points badges */}
          <div className="flex items-center justify-between mb-4">
            <Badge variant="secondary" className="text-xs font-semibold capitalize">
              {currentQuestion.type === "multiple_choice" ? "Multiple Choice" :
               currentQuestion.type === "true_false" ? "True / False" : "Scenario"}
            </Badge>
            <div className="flex items-center gap-1 text-sm font-bold" style={{ color: GOLD }}>
              <Star className="w-3.5 h-3.5 fill-current" />
              {currentQuestion.points || 10} pts
            </div>
          </div>

          {/* Category tag */}
          {currentQuestion.category && (
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              {currentQuestion.category}
            </p>
          )}

          {/* Question text */}
          <h2 className="text-xl font-bold text-foreground leading-snug mb-6">
            {currentQuestion.question}
          </h2>

          {/* Answer Options */}
          <div className="space-y-3">
            {currentQuestion.options.map((option, oi) => {
              const isSelected = selectedAnswer === oi;
              const isCorrectAnswer = feedback && oi === feedback.correctAnswer;
              const isWrong = feedback && isSelected && !feedback.correct;

              let borderColor = "border-border";
              let bg = "bg-background";
              let textColor = "text-foreground";
              let letterBg = "bg-muted text-muted-foreground";

              if (feedback) {
                if (isCorrectAnswer) {
                  borderColor = "border-green-500";
                  bg = "bg-green-50 dark:bg-green-950/40";
                  textColor = "text-green-700 dark:text-green-400";
                  letterBg = "bg-green-500 text-white";
                } else if (isWrong) {
                  borderColor = "border-red-500";
                  bg = "bg-red-50 dark:bg-red-950/40";
                  textColor = "text-red-700 dark:text-red-400";
                  letterBg = "bg-red-500 text-white";
                } else {
                  borderColor = "border-border";
                  bg = "bg-muted/30";
                  textColor = "text-muted-foreground";
                }
              } else if (isSelected) {
                borderColor = "border-2 border-[#C8A661]";
                bg = "bg-[#C8A661]/10 dark:bg-[#C8A661]/10";
                textColor = "text-foreground";
                letterBg = "bg-[#C8A661] text-black";
              }

              return (
                <button
                  key={oi}
                  onClick={() => handleSelect(oi)}
                  disabled={!!feedback || isGrading}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all duration-200 text-left ${borderColor} ${bg} ${!feedback && !isGrading ? "cursor-pointer hover-elevate" : "cursor-default"} ${isWrong ? "wrong-shake" : ""} ${feedback && isCorrectAnswer ? "correct-pop" : ""}`}
                  data-testid={`answer-option-${oi}`}
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-colors ${letterBg}`}>
                    {feedback && isCorrectAnswer
                      ? <CheckCircle2 className="w-4 h-4" />
                      : feedback && isWrong
                      ? <XCircle className="w-4 h-4" />
                      : optionLetters[oi]
                    }
                  </span>
                  <span className={`flex-1 font-medium text-sm leading-snug ${textColor}`}>{option}</span>
                  {feedback && isCorrectAnswer && <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />}
                  {feedback && isWrong && <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Hint */}
          {!feedback && currentHint && (
            <div className="mt-4">
              {!showHint ? (
                <button
                  onClick={() => { setShowHint(true); setHintUsed(true); }}
                  className="text-sm flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-show-hint"
                >
                  <Lightbulb className="w-4 h-4" style={{ color: GOLD }} />
                  Use hint <span className="text-xs opacity-70">(costs 50% XP)</span>
                </button>
              ) : (
                <div className="flex gap-3 p-3 rounded-xl mt-2" style={{ background: `${GOLD}12`, border: `1px solid ${GOLD}30` }}>
                  <Lightbulb className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: GOLD }} />
                  <p className="text-sm text-foreground/80">{currentHint}</p>
                </div>
              )}
            </div>
          )}

          {/* Explanation panel */}
          {feedback && (
            <div
              className={`explanation-slide mt-5 rounded-xl p-5 border ${feedback.correct ? "border-green-500/40 bg-green-50 dark:bg-green-950/30" : "border-red-500/40 bg-red-50 dark:bg-red-950/30"}`}
            >
              <div className="flex items-center gap-3 mb-3">
                {feedback.correct
                  ? <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
                  : <XCircle className="w-6 h-6 text-red-500 flex-shrink-0" />
                }
                <div>
                  <p className={`font-bold text-base ${feedback.correct ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>
                    {feedback.correct ? "Correct!" : "Not quite."}
                  </p>
                  {streak > 1 && feedback.correct && (
                    <p className="text-xs font-semibold text-[#C8A661] flex items-center gap-1 mt-0.5">
                      <Flame className="w-3 h-3" />
                      {streak} in a row — Streak Bonus!
                    </p>
                  )}
                </div>
              </div>
              {feedback.explanation && (
                <div className="flex gap-3 pt-3 border-t border-current/10">
                  <Shield className="w-4 h-4 flex-shrink-0 mt-0.5 text-muted-foreground" />
                  <p className="text-sm text-foreground/80 leading-relaxed">{feedback.explanation}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            {isGrading ? (
              <span className="flex items-center gap-1.5">
                <div className="w-3 h-3 border-2 border-muted-foreground/30 border-t-foreground rounded-full animate-spin" />
                Checking...
              </span>
            ) : !feedback ? (
              <span>Select an answer above</span>
            ) : (
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {records.filter(r => r.correct).length + (feedback.correct ? 1 : 0)} correct so far
              </span>
            )}
          </div>
          {feedback && (
            <Button
              onClick={handleContinue}
              className="font-semibold text-white px-6"
              style={{ background: `linear-gradient(135deg, ${NAVY}, #1e3a6e)` }}
              data-testid="button-continue"
            >
              {currentIndex < questions.length - 1 ? (
                <>Continue <ArrowRight className="w-4 h-4 ml-1.5" /></>
              ) : (
                <>See Results <Trophy className="w-4 h-4 ml-1.5" /></>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Mini progress label */}
      <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Clock className="w-3 h-3" />
        ~{Math.max(1, Math.ceil((questions.length - currentIndex) * 0.5))} min remaining
      </div>
    </div>
  );
}

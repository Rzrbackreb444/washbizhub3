import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  StatCard, MetricCard, Gauge, ProgressBar, DonutChart, MiniBarChart,
  DashboardGrid, SectionHeader
} from "@/components/dashboard/DashboardComponents";
import {
  BookOpen, Clock, CheckCircle, PlayCircle, GraduationCap, Users,
  Award, TrendingUp, Star, Trophy, Target, Zap, Video, FileText,
  BarChart3, Filter, ArrowRight, Lock, Eye, Check
} from "lucide-react";
import { SEO } from "@/components/SEO";
import { FAQSection } from "@/components/SuperSEOWrapper";
import { Breadcrumb } from "@/components/Breadcrumb";
import { useSubscription } from "@/hooks/useSubscription";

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
  stripePriceId: string | null;
  syllabus?: string[];
}

interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  progress: number;
  completedLessons: string[];
}

const COURSE_LEVELS = [
  { id: 'all', name: 'All Levels', color: '#8b5cf6' },
  { id: 'beginner', name: 'Beginner', color: '#10b981' },
  { id: 'intermediate', name: 'Intermediate', color: '#f59e0b' },
  { id: 'advanced', name: 'Advanced', color: '#ef4444' },
];

const COURSE_CATEGORIES = [
  { id: 'operations', name: 'Operations', icon: Zap, color: '#3b82f6' },
  { id: 'finance', name: 'Finance', icon: TrendingUp, color: '#10b981' },
  { id: 'marketing', name: 'Marketing', icon: Target, color: '#ec4899' },
  { id: 'management', name: 'Management', icon: Users, color: '#8b5cf6' },
];

const coursesFaqs = [
  {
    question: "What courses are available for laundromat owners?",
    answer: "WashBizHub Academy offers courses in Operations (day-to-day management), Finance (profitability, pricing, bookkeeping), Marketing (customer acquisition, retention), and Management (hiring, training, multi-location expansion). Courses range from beginner fundamentals to advanced strategies."
  },
  {
    question: "Are the laundromat courses self-paced?",
    answer: "Yes, all WashBizHub Academy courses are 100% self-paced. Learn on your schedule from any device. Video lessons, downloadable resources, and quizzes are available 24/7. Most courses include lifetime access after purchase."
  },
  {
    question: "Do I get a certificate after completing a course?",
    answer: "Yes, upon successful completion of any course, you receive a WashBizHub Academy Certificate of Completion. This certificate demonstrates your expertise to lenders, partners, and customers."
  },
  {
    question: "How long does it take to complete a laundromat course?",
    answer: "Course length varies: Beginner courses take 4-6 hours, Intermediate courses 6-8 hours, and Advanced courses 8-12 hours. Most students complete courses within 1-2 weeks studying 30-60 minutes daily."
  },
  {
    question: "Are these courses good for first-time laundromat buyers?",
    answer: "Absolutely! Our Beginner courses cover laundromat fundamentals from scratch: industry overview, location analysis, equipment selection, financing, and operations setup. Perfect preparation before buying your first laundromat."
  }
];

export default function Courses() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  
  const selectedLevel = searchParams.get('level') || 'all';
  const selectedCategory = searchParams.get('category') || 'all';
  
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);
  const { hasFeatureAccess } = useSubscription();

  const updateFilters = (level: string, category: string) => {
    const params = new URLSearchParams();
    if (level && level !== 'all') params.set('level', level);
    if (category && category !== 'all') params.set('category', category);
    const queryString = params.toString();
    setLocation(queryString ? `/courses?${queryString}` : '/courses');
  };

  const { data: courses = [], isLoading: coursesLoading, isError: coursesError } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: authUser } = useQuery<any>({ queryKey: ["/api/auth/user"] });
  const userId = authUser?.id;
  const { data: enrollments = [] } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments", userId],
    enabled: !!userId,
  });

  const hasMembershipAccess = hasFeatureAccess("courses-access").hasAccess;
  const isEnrolled = (courseId: string) => enrollments.some(e => e.courseId === courseId);
  const getEnrollmentProgress = (courseId: string) => {
    const enrollment = enrollments.find(e => e.courseId === courseId);
    return enrollment?.progress || 0;
  };

  const publishedCourses = courses.filter(c => c.published);
  const featuredCourses = publishedCourses.filter(c => c.featured);
  const enrolledCourses = publishedCourses.filter(c => isEnrolled(c.id));
  
  const filteredCourses = publishedCourses.filter(c => {
    const matchesLevel = selectedLevel === 'all' || c.level.toLowerCase() === selectedLevel;
    const matchesCategory = selectedCategory === 'all' || c.category.toLowerCase() === selectedCategory;
    return matchesLevel && matchesCategory;
  });

  const sortedCourses = [...filteredCourses].sort((a, b) => {
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return 0;
  });

  const levelData = COURSE_LEVELS.slice(1).map(level => ({
    label: level.name,
    value: publishedCourses.filter(c => c.level.toLowerCase() === level.id).length,
    color: level.color,
  }));

  const getLevelColor = (level: string) => {
    const found = COURSE_LEVELS.find(l => l.id === level.toLowerCase());
    return found?.color || '#8b5cf6';
  };

  const totalHours = Math.round(publishedCourses.reduce((acc, c) => acc + c.duration, 0) / 60);

  if (coursesError) {
    return (
      <>
        <SEO title="WashBizHub Academy — Laundromat Courses" description="Master laundromat operations with expert-led courses." canonicalUrl="/courses" />
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center max-w-md px-6" data-testid="courses-error-state">
            <GraduationCap className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Unable to load courses</h2>
            <p className="text-muted-foreground mb-6">Check your connection and try refreshing.</p>
            <Button variant="outline" onClick={() => window.location.reload()} data-testid="button-courses-retry">Retry</Button>
          </div>
        </div>
      </>
    );
  }

  if (coursesLoading) {
    return (
      <>
        <SEO title="WashBizHub Academy — Laundromat Courses" description="Master laundromat operations with expert-led courses. Business management, equipment training, and profit optimization. Free and premium courses available." canonicalUrl="/courses" />
        <div className="min-h-screen bg-background p-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="animate-pulse">
                  <div className="h-48 bg-muted" />
                  <CardHeader className="space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO 
        title="Laundromat Business Courses — Learn to Run a Laundromat" 
        description="Master laundromat operations with expert-led courses. Business management, maximizing profits, and growing your laundry business." 
        canonicalUrl="/courses"
        ogType="website"
        keywords={[
          "laundromat business course",
          "how to run a laundromat",
          "laundromat training program",
          "laundry business management",
          "laundromat owner education",
          "coin laundry business course",
          "laundromat profit training",
          "laundry industry certification",
          "laundromat operations course",
          "how to start a laundromat",
          "laundromat management training",
          "commercial laundry education",
          "laundromat business plan course",
          "laundry business success training",
          "self-service laundry course"
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Academy", url: "/courses" }
        ]}
      />

      <div className="min-h-screen bg-background">
        <div className="bg-muted/30 border-b">
          <div className="mx-auto max-w-7xl px-6 py-3">
            <Breadcrumb items={[{ name: "Academy", url: "/courses" }]} />
          </div>
        </div>

        <section className="bg-primary/5 border-b">
          <div className="mx-auto max-w-7xl px-6 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-xl">
                <GraduationCap className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">WashBizHub Academy</h1>
                <p className="text-muted-foreground">Master laundromat operations with expert-led courses</p>
              </div>
            </div>

            <DashboardGrid cols={4}>
              <StatCard title="Total Courses" value={coursesLoading ? "..." : publishedCourses.length} subtitle="Expert-led programs" icon={BookOpen} variant="blue" />
              <StatCard title="Learning Hours" value={coursesLoading ? "..." : totalHours} subtitle="Of video content" icon={Clock} variant="purple" />
              <StatCard title="Students Enrolled" value="2.4K+" subtitle="Active learners" icon={Users} variant="pink" />
              <StatCard title="Completion Rate" value="89%" subtitle="Industry leading" icon={Trophy} variant="green" />
            </DashboardGrid>
          </div>
        </section>

        {enrolledCourses.length > 0 && (
          <section className="py-8 border-b bg-muted/30">
            <div className="mx-auto max-w-7xl px-6">
              <SectionHeader title="My Learning" subtitle="Continue where you left off" icon={PlayCircle} color="#10b981" />
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {enrolledCourses.slice(0, 3).map(course => {
                  const progress = getEnrollmentProgress(course.id);
                  return (
                    <Card key={course.id} className="hover-elevate">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center flex-shrink-0">
                            <Video className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">{course.title}</h3>
                            <p className="text-sm text-muted-foreground">{Math.floor(course.duration / 60)}h total</p>
                            <div className="mt-2">
                              <ProgressBar value={progress} label="" showValue={true} color="green" size="sm" />
                            </div>
                          </div>
                        </div>
                        <Button size="sm" className="w-full mt-4">
                          <PlayCircle className="w-4 h-4 mr-2" /> Continue
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <section className="py-8">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid lg:grid-cols-4 gap-8">
              <div className="lg:col-span-1">
                <Card className="sticky top-4">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Filter className="w-5 h-5 text-blue-500" /> Filters
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Difficulty Level</h4>
                      <div className="space-y-2">
                        {COURSE_LEVELS.map(level => (
                          <button
                            key={level.id}
                            onClick={() => updateFilters(level.id, selectedCategory)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-lg transition-all text-sm ${
                              selectedLevel === level.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                            }`}
                            data-testid={`filter-level-${level.id}`}
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: level.color }} />
                              <span>{level.name}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-semibold mb-3">Category</h4>
                      <div className="space-y-2">
                        <button
                          onClick={() => updateFilters(selectedLevel, 'all')}
                          className={`w-full flex items-center gap-2 p-2.5 rounded-lg transition-all text-sm ${
                            selectedCategory === 'all' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                          }`}
                        >
                          <BarChart3 className="w-4 h-4" />
                          <span>All Categories</span>
                        </button>
                        {COURSE_CATEGORIES.map(cat => (
                          <button
                            key={cat.id}
                            onClick={() => updateFilters(selectedLevel, cat.id)}
                            className={`w-full flex items-center gap-2 p-2.5 rounded-lg transition-all text-sm ${
                              selectedCategory === cat.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                            }`}
                          >
                            <cat.icon className="w-4 h-4" style={{ color: selectedCategory === cat.id ? 'currentColor' : cat.color }} />
                            <span>{cat.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-3">
                {featuredCourses.length > 0 && selectedLevel === 'all' && selectedCategory === 'all' && (
                  <div className="mb-8">
                    <SectionHeader title="Featured Courses" subtitle="Our most popular programs" icon={Star} color="#f59e0b" />
                    <div className="grid md:grid-cols-2 gap-4">
                      {featuredCourses.slice(0, 2).map((course) => (
                        <Card key={course.id} className="hover-elevate border-2 border-[#C8A661]/30 bg-gradient-to-br from-[#C8A661]/5 to-transparent">
                          <CardContent className="p-6">
                            <div className="flex items-start gap-4">
                              <div className="w-20 h-20 rounded-xl bg-[#C8A661] flex items-center justify-center flex-shrink-0">
                                <Trophy className="w-10 h-10 text-white" />
                              </div>
                              <div className="flex-1">
                                <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 mb-2">
                                  <Star className="w-3 h-3 mr-1" /> Featured
                                </Badge>
                                <h3 className="font-bold text-lg mb-1">{course.title}</h3>
                                <p className="text-sm text-muted-foreground line-clamp-2">{course.description}</p>
                                <div className="flex items-center gap-4 mt-3">
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {Math.floor(course.duration / 60)}h
                                  </span>
                                  <Badge variant="outline" style={{ borderColor: getLevelColor(course.level), color: getLevelColor(course.level) }}>
                                    {course.level}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between mt-4 pt-4 border-t gap-2">
                              <span className="text-2xl font-black text-primary">${parseFloat(course.price).toFixed(0)}</span>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => setPreviewCourse(course)}>
                                  <Eye className="w-4 h-4 mr-1" /> Quick Preview
                                </Button>
                                <Link href={`/courses/${course.id}`}>
                                  <Button size="sm">
                                    View <ArrowRight className="w-4 h-4 ml-1" />
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold">{sortedCourses.length}</span>
                    <span className="text-muted-foreground">course{sortedCourses.length !== 1 ? 's' : ''} available</span>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedCourses.map((course) => {
                    const enrolled = isEnrolled(course.id);
                    const progress = getEnrollmentProgress(course.id);
                    const levelColor = getLevelColor(course.level);

                    return (
                      <Card key={course.id} className="hover-elevate group overflow-hidden flex flex-col justify-between" data-testid={`card-course-${course.id}`}>
                        <div>
                          {course.thumbnailUrl ? (
                            <div className="h-32 overflow-hidden">
                              <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="h-32 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                              <BookOpen className="w-12 h-12 text-white/80" />
                            </div>
                          )}

                          <CardContent className="p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge style={{ backgroundColor: `${levelColor}20`, color: levelColor, borderColor: `${levelColor}30` }}>
                                {course.level}
                              </Badge>
                              {enrolled && (
                                <Badge variant="default">
                                  <CheckCircle className="w-3 h-3 mr-1" /> Enrolled
                                </Badge>
                              )}
                            </div>

                            <h3 className="font-bold mb-1 group-hover:text-primary transition-colors line-clamp-1">{course.title}</h3>
                            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{course.description}</p>

                            <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {Math.floor(course.duration / 60)}h</span>
                              <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {course.instructorName}</span>
                            </div>

                            {enrolled && progress > 0 && (
                              <ProgressBar value={progress} color="green" size="sm" />
                            )}
                          </CardContent>
                        </div>

                        <CardFooter className="p-4 pt-0 flex items-center justify-between gap-2">
                          {enrolled ? (
                            <Button className="w-full">
                              <PlayCircle className="w-4 h-4 mr-2" /> Continue
                            </Button>
                          ) : hasMembershipAccess ? (
                            <>
                              <span className="text-xl font-black text-primary">${parseFloat(course.price).toFixed(0)}</span>
                              <div className="flex gap-1.5">
                                <Button variant="outline" size="sm" onClick={() => setPreviewCourse(course)}>
                                  <Eye className="w-4 h-4" />
                                </Button>
                                <Link href={`/courses/${course.id}`}>
                                  <Button size="sm" data-testid={`button-view-course-${course.id}`}>
                                    <BookOpen className="w-4 h-4 mr-1" /> View
                                  </Button>
                                </Link>
                              </div>
                            </>
                          ) : (
                            <div className="w-full">
                              <Link href="/pricing">
                                <Button variant="outline" className="w-full border-[#C8A661]/30 text-[#C8A661] hover:bg-[#C8A661]/10" data-testid={`button-unlock-course-${course.id}`}>
                                  <Lock className="w-4 h-4 mr-2" /> Pro Plan ($149/mo)
                                </Button>
                              </Link>
                            </div>
                          )}
                        </CardFooter>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Preview Slide-Over Sheet */}
        <Sheet open={!!previewCourse} onOpenChange={(open) => !open && setPreviewCourse(null)}>
          <SheetContent className="bg-[#001F3F] text-white border-l border-[#39CCCC]/30 sm:max-w-md">
            {previewCourse && (
              <>
                <SheetHeader>
                  <Badge className="w-fit mb-2 bg-[#39CCCC]/20 text-[#39CCCC]">{previewCourse.level} Level</Badge>
                  <SheetTitle className="text-xl font-bold text-white">{previewCourse.title}</SheetTitle>
                  <SheetDescription className="text-white/70">{previewCourse.description}</SheetDescription>
                </SheetHeader>
                <div className="space-y-6 mt-6">
                  <div className="bg-white/5 p-4 rounded-xl border border-white/10 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Instructor:</span>
                      <span className="font-medium text-white">{previewCourse.instructorName}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Duration:</span>
                      <span className="font-medium text-white">{Math.floor(previewCourse.duration / 60)} Hours</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Category:</span>
                      <span className="font-medium text-white capitalize">{previewCourse.category}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-[#39CCCC] mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" /> Curriculum Syllabus Preview
                    </h4>
                    <div className="space-y-2">
                      {(previewCourse.syllabus || [
                        "1. Industry Overview & Feasibility",
                        "2. Equipment Selection & Layout Design",
                        "3. Financing, Leasing & SBA Loans",
                        "4. Daily Operations & Staff Management",
                        "5. Marketing, Pricing & Revenue Optimization"
                      ]).map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 text-xs text-white/80">
                          <Check className="w-3.5 h-3.5 text-[#39CCCC]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex gap-2">
                    <Button variant="outline" onClick={() => setPreviewCourse(null)} className="flex-1 border-white/20 text-white hover:bg-white/10">
                      Close
                    </Button>
                    <Link href={`/courses/${previewCourse.id}`} className="flex-1">
                      <Button className="w-full bg-[#39CCCC] text-[#001F3F] hover:bg-[#39CCCC]/90 font-bold">
                        Full Course <ArrowRight className="w-4 h-4 ml-1" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        <section className="py-16 bg-background">
          <div className="max-w-4xl mx-auto px-6">
            <FAQSection faqs={coursesFaqs} className="bg-card border border-border rounded-xl p-6" />
          </div>
        </section>

        <section className="bg-muted/50 py-16 border-t">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <Award className="w-16 h-16 mx-auto mb-4 text-[#C8A661]" />
            <h2 className="text-3xl font-bold text-foreground mb-4">Become a Certified Laundromat Professional</h2>
            <p className="text-lg text-muted-foreground mb-8">Complete our flagship program and earn your industry certification.</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button size="lg" className="bg-[#C8A661]">
                <GraduationCap className="w-4 h-4 mr-2" /> View Certification Program
              </Button>
              <Button size="lg" variant="outline">
                <FileText className="w-4 h-4 mr-2" /> Download Catalog
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
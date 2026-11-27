import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format, formatDistanceToNow } from "date-fns";
import ContentEditable, { ContentEditableEvent } from "react-contenteditable";
import DOMPurify from "dompurify";
import { 
  MessageSquare, 
  Plus, 
  Pin, 
  PinOff, 
  Trash2, 
  Send, 
  Loader2,
  FileText,
  BookOpen,
  Mail,
  Code,
  FolderOpen,
  ChevronRight,
  Sparkles,
  User,
  Bot,
  MoreVertical,
  Search,
  Settings,
  Zap,
  Copy,
  Check,
  RefreshCw,
  Download,
  Bold,
  Italic,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Save,
  Edit,
  Clock,
  FileDown,
  AlertCircle,
  Users,
  Upload,
  Filter,
  Eye,
  X,
  UserPlus,
  Tag,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Image,
  Palette,
  Type,
  Maximize2,
  FileImage,
  Printer,
  Undo,
  Redo,
  Quote,
  Minus,
  PenTool,
  Wand2,
  BarChart3,
  PieChart,
  Table2,
  ImagePlus,
  FileUp,
  Brain,
  Lightbulb,
  MessageCircle,
  Shrink,
  Expand,
  ChevronDown,
  Crown
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SEO } from "@/components/SEO";
import { AuthGuard } from "@/components/AuthGuard";
import { useSubscription } from "@/hooks/use-subscription";
import { useUser } from "@/hooks/use-user";
import { Link } from "wouter";
import type { AiConversation, ContentProject, EmailContact } from "@shared/schema";

// Admin emails that bypass tier checks (must match server/middleware/tier-enforcement.ts)
const ADMIN_BYPASS_EMAILS = [
  "nick@washbizhub.com",
  "thelaundromatfb@gmail.com",
  "rzrbackreb444@gmail.com"
];

type ConversationType = "general" | "blog" | "book" | "newsletter" | "code";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  metadata?: Record<string, any>;
  error?: boolean;
  attachments?: FileAttachment[];
}

interface FileAttachment {
  name: string;
  type: string;
  size: number;
  content?: string;
}

interface Conversation extends AiConversation {
  messages: Message[];
}

const conversationTypeConfig: Record<ConversationType, { icon: typeof MessageSquare; label: string; color: string }> = {
  general: { icon: MessageSquare, label: "General", color: "text-blue-500" },
  blog: { icon: FileText, label: "Blog", color: "text-green-500" },
  book: { icon: BookOpen, label: "Book", color: "text-purple-500" },
  newsletter: { icon: Mail, label: "Newsletter", color: "text-[#C8A661]" },
  code: { icon: Code, label: "Code", color: "text-cyan-500" },
};

const blogTopicSuggestions = [
  "How to Start a Laundromat Business in 2025",
  "Essential Equipment Maintenance Tips",
  "Marketing Strategies for Laundromats",
  "Customer Retention Best Practices",
  "Energy Efficiency Cost Savings",
  "Location Analysis Guide",
];

const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      resolve(base64.split(',')[1] || base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'text/plain',
  'text/csv',
  'text/markdown',
  'application/json',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export default function AIContentStudio() {
  const { toast } = useToast();
  const [activeMode, setActiveMode] = useState<"chat" | "blog" | "book" | "newsletter" | "projects" | "workspace">("chat");
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [newConversationType, setNewConversationType] = useState<ConversationType>("general");
  const [isNewConversationOpen, setIsNewConversationOpen] = useState(false);
  const [newConversationTitle, setNewConversationTitle] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [failedMessageContent, setFailedMessageContent] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isUploadingFiles, setIsUploadingFiles] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectDescription, setNewProjectDescription] = useState("");
  const [newProjectType, setNewProjectType] = useState<string>("book");
  
  const [editingProject, setEditingProject] = useState<ContentProject | null>(null);
  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [editProjectTitle, setEditProjectTitle] = useState("");
  const [editProjectDescription, setEditProjectDescription] = useState("");
  
  const [deletingProject, setDeletingProject] = useState<ContentProject | null>(null);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  
  const [selectedProject, setSelectedProject] = useState<ContentProject | null>(null);
  const [bookContent, setBookContent] = useState("");
  const [isBookDirty, setIsBookDirty] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const bookEditorRef = useRef<HTMLDivElement>(null);
  
  const [newsletterTab, setNewsletterTab] = useState<"contacts" | "generator">("contacts");
  const [contactSearch, setContactSearch] = useState("");
  const [contactStatusFilter, setContactStatusFilter] = useState<string>("all");
  const [contactSegmentFilter, setContactSegmentFilter] = useState<string>("all");
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactFirstName, setNewContactFirstName] = useState("");
  const [newContactLastName, setNewContactLastName] = useState("");
  const [newContactSource, setNewContactSource] = useState("manual");
  const [newContactTags, setNewContactTags] = useState("");
  const [newContactSegment, setNewContactSegment] = useState<string>("subscribers");
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [csvImportData, setCsvImportData] = useState("");
  const [selectedContact, setSelectedContact] = useState<EmailContact | null>(null);
  const [isViewContactOpen, setIsViewContactOpen] = useState(false);
  const [deletingContact, setDeletingContact] = useState<EmailContact | null>(null);
  const [isDeleteContactOpen, setIsDeleteContactOpen] = useState(false);
  
  const [newsletterTopic, setNewsletterTopic] = useState("");
  const [newsletterStyle, setNewsletterStyle] = useState<string>("educational");
  const [newsletterBrandName, setNewsletterBrandName] = useState("WashBizHub");
  const [generatedNewsletter, setGeneratedNewsletter] = useState<{ subject: string; html: string; text: string } | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  
  // Workspace editor state
  const [workspaceContent, setWorkspaceContent] = useState("");
  const [workspaceTitle, setWorkspaceTitle] = useState("Untitled Document");
  const [workspaceFormat, setWorkspaceFormat] = useState<"standard" | "kdp-6x9" | "kdp-5x8" | "kdp-8.5x11" | "a4">("standard");
  const [workspaceFontSize, setWorkspaceFontSize] = useState("16");
  const [workspaceFontFamily, setWorkspaceFontFamily] = useState("Georgia");
  const [workspaceLineHeight, setWorkspaceLineHeight] = useState("1.6");
  const [workspaceImages, setWorkspaceImages] = useState<Array<{ id: string; url: string; name: string; position?: number }>>([]);
  const [isWorkspaceDirty, setIsWorkspaceDirty] = useState(false);
  const [showWorkspacePreview, setShowWorkspacePreview] = useState(false);
  const workspaceEditorRef = useRef<HTMLDivElement>(null);
  const workspaceImageInputRef = useRef<HTMLInputElement>(null);
  
  // AI Assistant state for workspace
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiModel, setAiModel] = useState<"openai" | "anthropic" | "gemini">("openai");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiGeneratedContent, setAiGeneratedContent] = useState("");
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiAction, setAiAction] = useState<"generate" | "polish" | "expand" | "summarize" | "image-prompt">("generate");
  const [selectedText, setSelectedText] = useState("");
  const [imageGenerationPrompt, setImageGenerationPrompt] = useState("");
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<Array<{ id: string; url: string; prompt: string }>>([]);
  const [chartType, setChartType] = useState<"bar" | "line" | "pie" | "table">("bar");
  const [chartData, setChartData] = useState("");
  const [savedDocuments, setSavedDocuments] = useState<Array<{ id: string; title: string; content: string; savedAt: Date }>>([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Image upload with AI analysis state
  const [uploadedImage, setUploadedImage] = useState<{ file: File; preview: string } | null>(null);
  const [imageAnalysis, setImageAnalysis] = useState<{ description: string; caption: string; placement: string; altText: string; imageUrl?: string } | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const imageUploadRef = useRef<HTMLInputElement>(null);
  
  // AI Image generation state
  const [imageGenerationProvider, setImageGenerationProvider] = useState<"dalle" | "vertex" | "gemini">("gemini");
  const [imageStyle, setImageStyle] = useState("photorealistic");
  const [imageDimensions, setImageDimensions] = useState("1024x1024");

  // Collaboration state
  const [showCollabPanel, setShowCollabPanel] = useState(false);
  const [collaborators, setCollaborators] = useState<Array<{ userId: string; userName: string }>>([]);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; userId: string; userName: string; content: string; createdAt: string }>>([]);
  const [chatInput, setChatInput] = useState("");
  const [wsConnection, setWsConnection] = useState<WebSocket | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Get subscription status and user info for access control
  const { isLoading: isSubscriptionLoading, tier } = useSubscription();
  const { user, isLoading: isUserLoading } = useUser();
  
  // Check if user is admin (bypasses all tier checks)
  const isAdmin = user?.email && ADMIN_BYPASS_EMAILS.includes(user.email.toLowerCase());
  
  // Access requires any paid tier (level >= 1) OR admin bypass - aligns with backend requireTier("starter")
  const hasProAccess = isAdmin || tier.level >= 1; // admin OR starter, professional, enterprise, distributor

  // Check usage/subscription from server for authenticated Pro users
  const { data: usageData, isLoading: isUsageLoading } = useQuery<{ 
    tier: string; 
    isPro: boolean; 
    hasAccess: boolean; 
    limits: any;
    monthlyUsage?: { totalRequests: number; estimatedCostCents: number; byFeature: Record<string, number> };
  }>({
    queryKey: ["/api/ai-studio/usage"],
    enabled: hasProAccess, // Only fetch if Pro access confirmed
  });

  // Fetch user's documents for collaboration (auth-gated, not tier-gated)
  const { data: userDocuments } = useQuery<Array<{ id: string; title: string; content: any; createdAt: string; updatedAt: string }>>({
    queryKey: ["/api/ai-studio/documents"],
    enabled: !!user, // Fetch documents as long as user is authenticated
  });
  
  // Update savedDocuments when userDocuments changes
  useEffect(() => {
    if (userDocuments && userDocuments.length > 0) {
      setSavedDocuments(userDocuments.map(doc => ({
        id: doc.id,
        title: doc.title,
        content: typeof doc.content === 'string' ? doc.content : JSON.stringify(doc.content),
        savedAt: new Date(doc.updatedAt || doc.createdAt),
      })));
      // Auto-select the most recent document if none selected
      if (!selectedDocumentId) {
        setSelectedDocumentId(userDocuments[0].id);
      }
    }
  }, [userDocuments, selectedDocumentId]);

  // Show loading state until subscription status AND user info are resolved
  const isAccessLoading = isSubscriptionLoading || isUserLoading;

  const { data: conversations = [], isLoading: isLoadingConversations, error: conversationsError } = useQuery<Conversation[]>({
    queryKey: ["/api/ai-studio/conversations"],
  });

  const { data: projects = [], isLoading: isLoadingProjects, error: projectsError } = useQuery<ContentProject[]>({
    queryKey: ["/api/ai-studio/projects"],
  });

  const { data: emailContacts = [], isLoading: isLoadingContacts, error: contactsError } = useQuery<EmailContact[]>({
    queryKey: ["/api/ai-studio/email-contacts"],
  });

  const addContactMutation = useMutation({
    mutationFn: async (data: { email: string; firstName?: string; lastName?: string; source?: string; tags?: string[]; segment?: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/email-contacts", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/email-contacts"] });
      setIsAddContactOpen(false);
      setNewContactEmail("");
      setNewContactFirstName("");
      setNewContactLastName("");
      setNewContactSource("manual");
      setNewContactTags("");
      setNewContactSegment("subscribers");
      toast({
        title: "Contact added",
        description: "Email contact has been added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error adding contact",
        description: error.message || "Failed to add contact",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/ai-studio/email-contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/email-contacts"] });
      setIsDeleteContactOpen(false);
      setDeletingContact(null);
      toast({
        title: "Contact deleted",
        description: "Email contact has been removed",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting contact",
        description: error.message || "Failed to delete contact",
        variant: "destructive",
      });
    },
  });

  const bulkImportContactsMutation = useMutation({
    mutationFn: async (contacts: Array<{ email: string; firstName?: string; lastName?: string; source?: string; segment?: string }>) => {
      const results = [];
      for (const contact of contacts) {
        try {
          const response = await apiRequest("POST", "/api/ai-studio/email-contacts", contact);
          results.push({ success: true, email: contact.email });
        } catch (error: any) {
          results.push({ success: false, email: contact.email, error: error.message });
        }
      }
      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/email-contacts"] });
      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;
      setIsCsvImportOpen(false);
      setCsvImportData("");
      toast({
        title: "Import complete",
        description: `Successfully imported ${successCount} contacts${failCount > 0 ? `, ${failCount} failed` : ""}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Import failed",
        description: error.message || "Failed to import contacts",
        variant: "destructive",
      });
    },
  });

  const generateNewsletterMutation = useMutation({
    mutationFn: async (data: { topic: string; style: string; brandName?: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/newsletter", data);
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedNewsletter({
        subject: data.subject || `Newsletter: ${newsletterTopic}`,
        html: data.content || data.html || "",
        text: data.text || data.content || "",
      });
      toast({
        title: "Newsletter generated",
        description: "Your newsletter content is ready for review",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error generating newsletter",
        description: error.message || "Failed to generate newsletter",
        variant: "destructive",
      });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, message, type, files }: { conversationId: string; message: string; type: ConversationType; files?: File[] }) => {
      let fileContents: Array<{ name: string; type: string; content: string }> = [];
      
      if (files && files.length > 0) {
        for (const file of files) {
          const content = await readFileAsBase64(file);
          fileContents.push({
            name: file.name,
            type: file.type,
            content,
          });
        }
      }
      
      const response = await apiRequest("POST", `/api/ai-studio/chat`, {
        conversationId,
        message,
        type,
        attachments: fileContents.length > 0 ? fileContents : undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/conversations"] });
      setFailedMessageContent(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error sending message",
        description: error.message || "Failed to send message. Click retry to try again.",
        variant: "destructive",
      });
    },
  });

  const createConversationMutation = useMutation({
    mutationFn: async ({ title, type }: { title: string; type: ConversationType }) => {
      const response = await apiRequest("POST", "/api/ai-studio/conversations", { title, type });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/conversations"] });
      setIsNewConversationOpen(false);
      setNewConversationTitle("");
      setSelectedConversation(data.id);
      toast({
        title: "Conversation created",
        description: "Your new conversation is ready",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating conversation",
        description: error.message || "Failed to create conversation",
        variant: "destructive",
      });
    },
  });

  const updateConversationMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; isPinned?: boolean; title?: string }) => {
      const response = await apiRequest("PATCH", `/api/ai-studio/conversations/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/conversations"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating conversation",
        description: error.message || "Failed to update conversation",
        variant: "destructive",
      });
    },
  });

  const deleteConversationMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/ai-studio/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/conversations"] });
      if (selectedConversation) {
        setSelectedConversation(null);
      }
      toast({
        title: "Conversation deleted",
        description: "The conversation has been removed",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting conversation",
        description: error.message || "Failed to delete conversation",
        variant: "destructive",
      });
    },
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string; type: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/projects", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/projects"] });
      setIsNewProjectOpen(false);
      setNewProjectTitle("");
      setNewProjectDescription("");
      toast({
        title: "Project created",
        description: "Your new project is ready",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating project",
        description: error.message || "Failed to create project",
        variant: "destructive",
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; title?: string; description?: string; content?: any }) => {
      const response = await apiRequest("PATCH", `/api/ai-studio/projects/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/projects"] });
      setIsEditProjectOpen(false);
      setEditingProject(null);
      setLastSaved(new Date());
      setIsBookDirty(false);
      toast({
        title: "Project updated",
        description: "Your changes have been saved",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating project",
        description: error.message || "Failed to update project",
        variant: "destructive",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/ai-studio/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/projects"] });
      setIsDeleteProjectOpen(false);
      setDeletingProject(null);
      if (selectedProject?.id === deletingProject?.id) {
        setSelectedProject(null);
      }
      toast({
        title: "Project deleted",
        description: "The project has been removed",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting project",
        description: error.message || "Failed to delete project",
        variant: "destructive",
      });
    },
  });

  const exportPdfMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const response = await fetch("/api/ai-studio/export/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to export PDF");
      }
      const blob = await response.blob();
      const filename = response.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") || "export.pdf";
      return { blob, filename };
    },
    onSuccess: ({ blob, filename }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({
        title: "PDF exported",
        description: "Your PDF has been downloaded",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Export failed",
        description: error.message || "Failed to export PDF",
        variant: "destructive",
      });
    },
  });

  const exportDocxMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const response = await fetch("/api/ai-studio/export/docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to export DOCX");
      }
      const blob = await response.blob();
      const filename = response.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") || "export.docx";
      return { blob, filename };
    },
    onSuccess: ({ blob, filename }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({
        title: "DOCX exported",
        description: "Your document has been downloaded",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Export failed",
        description: error.message || "Failed to export DOCX",
        variant: "destructive",
      });
    },
  });

  // Invite collaborator mutation
  const inviteCollaboratorMutation = useMutation({
    mutationFn: async ({ documentId, email, role = 'editor' }: { documentId: string; email: string; role?: string }) => {
      const response = await apiRequest("POST", `/api/ai-studio/documents/${documentId}/invite`, { email, role });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Invitation sent",
        description: `Invitation sent to ${data.inviteeEmail}`,
      });
      setInviteEmail("");
    },
    onError: (error: any) => {
      toast({
        title: "Error sending invite",
        description: error.message || "Failed to send invitation",
        variant: "destructive",
      });
    },
  });

  // Track active document ID for collaboration (explicit selection or most recent)
  const activeDocumentId = selectedDocumentId || savedDocuments[0]?.id;

  // Connect to WebSocket when opening collaboration panel
  const connectToCollaboration = useCallback((documentId: string) => {
    if (wsConnection?.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/collaboration`);

    ws.onopen = () => {
      // Join the document
      ws.send(JSON.stringify({
        type: 'join',
        documentId: documentId,
      }));
      // Request chat history after a short delay to ensure join completes
      setTimeout(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'chat_history',
            documentId: documentId,
          }));
        }
      }, 500);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
          case 'sync':
            // Initial sync with presence info
            if (data.data?.presence) {
              setCollaborators(data.data.presence.filter((c: any) => c.userId !== user?.id));
            }
            break;
          case 'presence':
            // Update collaborators list from presence data
            if (data.data?.presence) {
              setCollaborators(data.data.presence.filter((c: any) => c.userId !== user?.id));
            }
            break;
          case 'chat':
            // New chat message
            if (data.data) {
              setChatMessages(prev => [...prev, {
                id: data.data.id || Date.now().toString(),
                userId: data.data.userId,
                userName: data.data.userName,
                content: data.data.content,
                createdAt: data.data.createdAt || new Date().toISOString()
              }]);
            }
            break;
          case 'chat_history':
            // Load chat history
            if (data.data?.messages) {
              setChatMessages(data.data.messages);
            }
            break;
          case 'update':
            // Document content update from another collaborator
            break;
          case 'cursor':
            // Cursor position update from another collaborator
            break;
          case 'error':
            console.error('[Collaboration] Error:', data.message);
            toast({
              title: "Collaboration Error",
              description: data.message,
              variant: "destructive",
            });
            break;
        }
      } catch (error) {
        console.error('[Collaboration] Error parsing message:', error);
      }
    };

    ws.onclose = () => {
      setWsConnection(null);
      setCollaborators([]);
    };

    ws.onerror = (error) => {
      console.error('[Collaboration] WebSocket error:', error);
    };

    setWsConnection(ws);
  }, [user?.id, toast, wsConnection]);

  // WebSocket connection for real-time collaboration - connect when panel opens
  useEffect(() => {
    if (!showCollabPanel || !hasProAccess) return;
    
    // Need a saved document to collaborate
    if (!activeDocumentId) return;
    
    // Connect to WebSocket when panel opens
    if (!wsConnection || wsConnection.readyState !== WebSocket.OPEN) {
      connectToCollaboration(activeDocumentId);
    }
    
    return () => {
      // Cleanup on panel close
      if (wsConnection) {
        wsConnection.close();
        setWsConnection(null);
        setCollaborators([]);
        setChatMessages([]);
      }
    };
  }, [showCollabPanel, hasProAccess, activeDocumentId, wsConnection, connectToCollaboration]);

  // Disconnect WebSocket when closing collaboration panel or unmounting
  useEffect(() => {
    return () => {
      if (wsConnection) {
        wsConnection.close();
        setWsConnection(null);
      }
    };
  }, [wsConnection]);

  // Send chat message via WebSocket
  const sendChatMessage = useCallback((message: string, documentId: string) => {
    if (!wsConnection || wsConnection.readyState !== WebSocket.OPEN) {
      // Fallback to local-only if not connected
      setChatMessages(prev => [...prev, {
        id: Date.now().toString(),
        userId: user?.id || 'local',
        userName: user?.firstName || user?.email || 'You',
        content: message,
        createdAt: new Date().toISOString()
      }]);
      return;
    }

    wsConnection.send(JSON.stringify({
      type: 'chat',
      documentId: documentId,
      data: {
        content: message,
      }
    }));
  }, [wsConnection, user]);

  const scrollToBottom = useCallback(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timer);
  }, [selectedConversation, conversations, scrollToBottom]);

  useEffect(() => {
    if (sendMessageMutation.isPending) {
      scrollToBottom();
    }
  }, [sendMessageMutation.isPending, scrollToBottom]);

  useEffect(() => {
    if (!isBookDirty || !selectedProject) return;
    
    const timer = setTimeout(() => {
      updateProjectMutation.mutate({
        id: selectedProject.id,
        content: { text: bookContent },
      });
    }, 30000);

    return () => clearTimeout(timer);
  }, [bookContent, isBookDirty, selectedProject]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles: File[] = [];
    
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB limit`,
          variant: "destructive",
        });
        continue;
      }
      validFiles.push(file);
    }
    
    setAttachedFiles(prev => [...prev, ...validFiles]);
    if (e.target) e.target.value = '';
  }, [toast]);
  
  const removeAttachedFile = useCallback((index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  }, []);
  
  const handleSendMessage = useCallback(() => {
    if ((!messageInput.trim() && attachedFiles.length === 0) || !selectedConversation) return;

    const currentConv = conversations.find(c => c.id === selectedConversation);
    if (!currentConv) return;

    const messageToSend = attachedFiles.length > 0 && !messageInput.trim()
      ? `Please analyze the attached file(s): ${attachedFiles.map(f => f.name).join(', ')}`
      : messageInput.trim();

    setFailedMessageContent(messageToSend);
    sendMessageMutation.mutate({
      conversationId: selectedConversation,
      message: messageToSend,
      type: (currentConv.type as ConversationType) || "general",
      files: attachedFiles.length > 0 ? attachedFiles : undefined,
    });
    setMessageInput("");
    setAttachedFiles([]);
  }, [messageInput, selectedConversation, conversations, sendMessageMutation, attachedFiles]);

  const handleRetryMessage = useCallback(() => {
    if (!failedMessageContent || !selectedConversation) return;
    
    const currentConv = conversations.find(c => c.id === selectedConversation);
    if (!currentConv) return;

    sendMessageMutation.mutate({
      conversationId: selectedConversation,
      message: failedMessageContent,
      type: (currentConv.type as ConversationType) || "general",
    });
  }, [failedMessageContent, selectedConversation, conversations, sendMessageMutation]);

  const handleCopyMessage = useCallback(async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
      toast({
        title: "Copied to clipboard",
        description: "Message content has been copied",
      });
    } catch {
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleCreateConversation = useCallback(() => {
    createConversationMutation.mutate({
      title: newConversationTitle || `New ${conversationTypeConfig[newConversationType].label} Conversation`,
      type: newConversationType,
    });
  }, [newConversationTitle, newConversationType, createConversationMutation]);

  const handleTogglePin = useCallback((id: string, currentPinned: boolean) => {
    updateConversationMutation.mutate({ id, isPinned: !currentPinned });
  }, [updateConversationMutation]);

  const handleDeleteConversation = useCallback((id: string) => {
    deleteConversationMutation.mutate(id);
  }, [deleteConversationMutation]);

  const handleCreateProject = useCallback(() => {
    if (!newProjectTitle.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a project title",
        variant: "destructive",
      });
      return;
    }
    createProjectMutation.mutate({
      title: newProjectTitle.trim(),
      description: newProjectDescription.trim() || undefined,
      type: newProjectType,
    });
  }, [newProjectTitle, newProjectDescription, newProjectType, createProjectMutation, toast]);

  const handleUpdateProject = useCallback(() => {
    if (!editingProject || !editProjectTitle.trim()) return;
    updateProjectMutation.mutate({
      id: editingProject.id,
      title: editProjectTitle.trim(),
      description: editProjectDescription.trim() || undefined,
    });
  }, [editingProject, editProjectTitle, editProjectDescription, updateProjectMutation]);

  const handleDeleteProject = useCallback(() => {
    if (!deletingProject) return;
    deleteProjectMutation.mutate(deletingProject.id);
  }, [deletingProject, deleteProjectMutation]);

  const handleAddContact = useCallback(() => {
    if (!newContactEmail.trim()) {
      toast({
        title: "Email required",
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }
    const tagsArray = newContactTags.trim() ? newContactTags.split(",").map(t => t.trim()).filter(Boolean) : undefined;
    addContactMutation.mutate({
      email: newContactEmail.trim(),
      firstName: newContactFirstName.trim() || undefined,
      lastName: newContactLastName.trim() || undefined,
      source: newContactSource,
      tags: tagsArray,
      segment: newContactSegment,
    });
  }, [newContactEmail, newContactFirstName, newContactLastName, newContactSource, newContactTags, newContactSegment, addContactMutation, toast]);

  const handleDeleteContact = useCallback(() => {
    if (!deletingContact) return;
    deleteContactMutation.mutate(deletingContact.id);
  }, [deletingContact, deleteContactMutation]);

  const handleCsvImport = useCallback(() => {
    if (!csvImportData.trim()) {
      toast({
        title: "No data provided",
        description: "Please enter comma-separated email data",
        variant: "destructive",
      });
      return;
    }
    const lines = csvImportData.trim().split("\n");
    const contacts: Array<{ email: string; firstName?: string; lastName?: string; source: string; segment: string }> = [];
    for (const line of lines) {
      const parts = line.split(",").map(p => p.trim());
      if (parts[0] && parts[0].includes("@")) {
        contacts.push({
          email: parts[0],
          firstName: parts[1] || undefined,
          lastName: parts[2] || undefined,
          source: "import",
          segment: "subscribers",
        });
      }
    }
    if (contacts.length === 0) {
      toast({
        title: "No valid emails",
        description: "Please check your data format",
        variant: "destructive",
      });
      return;
    }
    bulkImportContactsMutation.mutate(contacts);
  }, [csvImportData, bulkImportContactsMutation, toast]);

  const handleGenerateNewsletter = useCallback(() => {
    if (!newsletterTopic.trim()) {
      toast({
        title: "Topic required",
        description: "Please enter a newsletter topic",
        variant: "destructive",
      });
      return;
    }
    generateNewsletterMutation.mutate({
      topic: newsletterTopic.trim(),
      style: newsletterStyle,
      brandName: newsletterBrandName.trim() || undefined,
    });
  }, [newsletterTopic, newsletterStyle, newsletterBrandName, generateNewsletterMutation, toast]);

  const filteredEmailContacts = emailContacts.filter((contact) => {
    const matchesSearch = contactSearch
      ? contact.email.toLowerCase().includes(contactSearch.toLowerCase()) ||
        (contact.firstName?.toLowerCase() || "").includes(contactSearch.toLowerCase()) ||
        (contact.lastName?.toLowerCase() || "").includes(contactSearch.toLowerCase())
      : true;
    const matchesStatus = contactStatusFilter === "all" || contact.status === contactStatusFilter;
    const matchesSegment = contactSegmentFilter === "all" || contact.segment === contactSegmentFilter;
    return matchesSearch && matchesStatus && matchesSegment;
  });

  const handleSaveBook = useCallback(() => {
    if (!selectedProject) return;
    updateProjectMutation.mutate({
      id: selectedProject.id,
      content: { text: bookContent },
    });
  }, [selectedProject, bookContent, updateProjectMutation]);

  const execCommand = useCallback((command: string, value?: string) => {
    document.execCommand(command, false, value);
    bookEditorRef.current?.focus();
    setIsBookDirty(true);
  }, []);

  const handleBookContentChange = useCallback((evt: ContentEditableEvent) => {
    setBookContent(evt.target.value);
    setIsBookDirty(true);
  }, []);

  const getWordCount = useCallback((text: string) => {
    const plainText = text.replace(/<[^>]*>/g, " ").trim();
    if (!plainText) return 0;
    return plainText.split(/\s+/).filter(Boolean).length;
  }, []);

  const getCharacterCount = useCallback((text: string) => {
    return text.replace(/<[^>]*>/g, "").length;
  }, []);

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.type?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedConversations = filteredConversations.filter((conv) => conv.isPinned);
  const unpinnedConversations = filteredConversations.filter((conv) => !conv.isPinned);

  const currentConversation = conversations.find((conv) => conv.id === selectedConversation);

  const renderConversationItem = (conv: Conversation) => {
    const TypeIcon = conversationTypeConfig[(conv.type as ConversationType) || "general"]?.icon || MessageSquare;
    const isSelected = selectedConversation === conv.id;
    const typeColor = conversationTypeConfig[(conv.type as ConversationType) || "general"]?.color || "text-blue-500";

    return (
      <div
        key={conv.id}
        className={`group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
          isSelected ? "bg-primary/10 border border-primary/20" : "hover-elevate"
        }`}
        onClick={() => setSelectedConversation(conv.id)}
        data-testid={`conversation-item-${conv.id}`}
      >
        <div className={`p-2 rounded-md bg-muted ${typeColor}`}>
          <TypeIcon className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" data-testid={`conversation-title-${conv.id}`}>
            {conv.title || "Untitled"}
          </p>
          <p className="text-xs text-muted-foreground">
            {conv.updatedAt ? format(new Date(conv.updatedAt), "MMM d, h:mm a") : "Just now"}
          </p>
        </div>
        <div className="flex items-center gap-1 invisible group-hover:visible">
          <Button
            variant="ghost"
            size="icon" aria-label={conv.isPinned ? "Unpin conversation" : "Pin conversation"}
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePin(conv.id, conv.isPinned || false);
            }}
            data-testid={`button-pin-${conv.id}`}
          >
            {conv.isPinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon" aria-label="More options"
                className="h-7 w-7"
                onClick={(e) => e.stopPropagation()}
                data-testid={`button-menu-${conv.id}`}
              >
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePin(conv.id, conv.isPinned || false);
                }}
                data-testid={`menu-pin-${conv.id}`}
              >
                {conv.isPinned ? <PinOff className="h-4 w-4 mr-2" /> : <Pin className="h-4 w-4 mr-2" />}
                {conv.isPinned ? "Unpin" : "Pin"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteConversation(conv.id);
                }}
                data-testid={`menu-delete-${conv.id}`}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  };

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === "user";
    const isSystem = message.role === "system";
    const messageId = `${message.timestamp}-${index}`;
    const isCopied = copiedMessageId === messageId;

    return (
      <div
        key={messageId}
        className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}
        data-testid={`message-${messageId}`}
      >
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarFallback className={isUser ? "bg-primary text-primary-foreground" : isSystem ? "bg-muted" : "bg-accent"}>
            {isUser ? <User className="h-4 w-4" /> : isSystem ? <Sparkles className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
          </AvatarFallback>
        </Avatar>
        <div className={`flex flex-col max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
          <div
            className={`rounded-2xl px-4 py-2 group relative ${
              isUser
                ? "bg-primary text-primary-foreground"
                : isSystem
                ? "bg-muted text-muted-foreground italic"
                : message.error
                ? "bg-destructive/10 border border-destructive"
                : "bg-card border"
            }`}
          >
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>
            {!isUser && !isSystem && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon" aria-label="Confirm"
                    className="h-6 w-6 absolute -right-8 top-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleCopyMessage(message.content, messageId)}
                    data-testid={`button-copy-${messageId}`}
                  >
                    {isCopied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isCopied ? "Copied!" : "Copy message"}</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
          <span className="text-xs text-muted-foreground mt-1" data-testid={`message-time-${messageId}`}>
            {message.timestamp ? format(new Date(message.timestamp), "h:mm a") : "Just now"}
          </span>
        </div>
      </div>
    );
  };

  const renderTypingIndicator = () => (
    <div className="flex gap-3" data-testid="typing-indicator">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-accent">
          <Bot className="h-4 w-4" />
        </AvatarFallback>
      </Avatar>
      <div className="flex items-center gap-2 bg-card border rounded-2xl px-4 py-3">
        <div className="flex gap-1">
          <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
        <span className="text-sm text-muted-foreground ml-2">AI is thinking...</span>
      </div>
    </div>
  );

  const renderChatInterface = () => (
    <div className="flex flex-col h-full">
      {currentConversation ? (
        <>
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-3">
              {(() => {
                const TypeIcon = conversationTypeConfig[(currentConversation.type as ConversationType) || "general"]?.icon || MessageSquare;
                const typeColor = conversationTypeConfig[(currentConversation.type as ConversationType) || "general"]?.color || "text-blue-500";
                return (
                  <div className={`p-2 rounded-md bg-muted ${typeColor}`}>
                    <TypeIcon className="h-5 w-5" />
                  </div>
                );
              })()}
              <div>
                <h2 className="font-semibold" data-testid="current-conversation-title">
                  {currentConversation.title || "Untitled"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {conversationTypeConfig[(currentConversation.type as ConversationType) || "general"]?.label || "General"} Conversation
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {currentConversation.updatedAt && (
                <span className="text-xs text-muted-foreground flex items-center gap-1" data-testid="last-edited-time">
                  <Clock className="h-3 w-3" />
                  {formatDistanceToNow(new Date(currentConversation.updatedAt), { addSuffix: true })}
                </span>
              )}
              <Button variant="ghost" size="icon" data-testid="button-conversation-settings" aria-label="Settings">
                <Settings className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {currentConversation.messages?.map((msg, idx) => renderMessage(msg, idx))}
              {sendMessageMutation.isPending && renderTypingIndicator()}
              {sendMessageMutation.isError && failedMessageContent && (
                <div className="flex items-center justify-center gap-2 py-2" data-testid="retry-section">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                  <span className="text-sm text-destructive">Failed to send message</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRetryMessage}
                    disabled={sendMessageMutation.isPending}
                    data-testid="button-retry-message"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Retry
                  </Button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="p-4 border-t space-y-2">
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachedFiles.map((file, index) => (
                  <Badge key={index} variant="secondary" className="gap-1 pr-1">
                    <FileText className="h-3 w-3" />
                    <span className="max-w-[150px] truncate">{file.name}</span>
                    <Button
                      variant="ghost"
                      size="icon" aria-label="Close"
                      className="h-4 w-4 ml-1"
                      onClick={() => removeAttachedFile(index)}
                      data-testid={`button-remove-file-${index}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                multiple
                accept=".pdf,.txt,.csv,.md,.json,.docx,.xlsx,.png,.jpg,.jpeg,.gif,.webp"
                className="hidden"
                data-testid="input-file-upload"
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon" aria-label="Upload"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={sendMessageMutation.isPending}
                    data-testid="button-attach-file"
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  Attach files (PDF, images, documents)
                </TooltipContent>
              </Tooltip>
              <Input
                placeholder="Type your message or attach files..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={sendMessageMutation.isPending}
                className="flex-1"
                data-testid="input-message"
              />
              <Button
                onClick={handleSendMessage}
                disabled={(!messageInput.trim() && attachedFiles.length === 0) || sendMessageMutation.isPending}
                data-testid="button-send-message"
              >
                {sendMessageMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
          <div className="p-4 rounded-full bg-muted mb-4">
            <Sparkles className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">Welcome to AI Content Studio</h3>
          <p className="text-muted-foreground mb-6 max-w-md">
            Select a conversation from the sidebar or create a new one to start generating content with AI assistance.
          </p>
          <Button onClick={() => setIsNewConversationOpen(true)} data-testid="button-new-conversation-empty">
            <Plus className="h-4 w-4 mr-2" />
            New Conversation
          </Button>
        </div>
      )}
    </div>
  );

  const renderBlogMode = () => (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4">Blog Content Generator</h2>
        <p className="text-muted-foreground mb-6">
          Get topic suggestions and generate blog posts with AI assistance.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Topic Suggestions</CardTitle>
          <CardDescription>Click a topic to start generating content</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {blogTopicSuggestions.map((topic, index) => (
              <Button
                key={index}
                variant="outline"
                className="justify-start h-auto py-3 px-4 text-left"
                onClick={() => {
                  createConversationMutation.mutate({
                    title: topic,
                    type: "blog",
                  });
                  setActiveMode("chat");
                }}
                disabled={createConversationMutation.isPending}
                data-testid={`button-topic-${index}`}
              >
                <FileText className="h-4 w-4 mr-3 text-green-500 flex-shrink-0" />
                <span className="truncate">{topic}</span>
                <ChevronRight className="h-4 w-4 ml-auto flex-shrink-0" />
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Custom Topic</CardTitle>
          <CardDescription>Enter your own blog topic idea</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="Enter your blog topic..."
              value={newConversationTitle}
              onChange={(e) => setNewConversationTitle(e.target.value)}
              data-testid="input-custom-topic"
            />
            <Button 
              onClick={() => {
                if (newConversationTitle.trim()) {
                  createConversationMutation.mutate({
                    title: newConversationTitle.trim(),
                    type: "blog",
                  });
                  setNewConversationTitle("");
                  setActiveMode("chat");
                }
              }}
              disabled={!newConversationTitle.trim() || createConversationMutation.isPending}
              data-testid="button-generate-blog"
            >
              {createConversationMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Zap className="h-4 w-4 mr-2" />
              )}
              Generate
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderBookMode = () => (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold mb-2">Book Writing Assistant</h2>
          <p className="text-muted-foreground">
            Write your book with AI guidance and rich text editing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setIsNewProjectOpen(true)} data-testid="button-new-book-project">
            <Plus className="h-4 w-4 mr-2" />
            New Book
          </Button>
        </div>
      </div>

      {isLoadingProjects ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : selectedProject ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <CardTitle className="text-lg" data-testid="book-project-title">{selectedProject.title}</CardTitle>
                {selectedProject.description && (
                  <CardDescription>{selectedProject.description}</CardDescription>
                )}
              </div>
              <div className="flex items-center gap-2">
                {lastSaved && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1" data-testid="book-last-saved">
                    <Clock className="h-3 w-3" />
                    Saved {formatDistanceToNow(lastSaved, { addSuffix: true })}
                  </span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveBook}
                  disabled={!isBookDirty || updateProjectMutation.isPending}
                  data-testid="button-save-book"
                >
                  {updateProjectMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-1" />
                  )}
                  Save
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" data-testid="button-export-book">
                      <Download className="h-4 w-4 mr-1" />
                      Export
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem
                      onClick={() => exportPdfMutation.mutate(selectedProject.id)}
                      disabled={exportPdfMutation.isPending}
                      data-testid="button-export-pdf"
                    >
                      {exportPdfMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <FileDown className="h-4 w-4 mr-2" />
                      )}
                      Export as PDF
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => exportDocxMutation.mutate(selectedProject.id)}
                      disabled={exportDocxMutation.isPending}
                      data-testid="button-export-docx"
                    >
                      {exportDocxMutation.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <FileDown className="h-4 w-4 mr-2" />
                      )}
                      Export as DOCX
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="ghost"
                  size="icon" aria-label="Next"
                  onClick={() => setSelectedProject(null)}
                  data-testid="button-close-book"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-1 p-2 border rounded-lg bg-muted/50">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Bold" className="h-8 w-8" onClick={() => execCommand("bold")} data-testid="button-bold">
                    <Bold className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Bold (Ctrl+B)</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Italic" className="h-8 w-8" onClick={() => execCommand("italic")} data-testid="button-italic">
                    <Italic className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Italic (Ctrl+I)</TooltipContent>
              </Tooltip>
              <Separator orientation="vertical" className="h-6 mx-1" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Heading 1" className="h-8 w-8" onClick={() => execCommand("formatBlock", "h1")} data-testid="button-h1">
                    <Heading1 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Heading 1</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Heading 2" className="h-8 w-8" onClick={() => execCommand("formatBlock", "h2")} data-testid="button-h2">
                    <Heading2 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Heading 2</TooltipContent>
              </Tooltip>
              <Separator orientation="vertical" className="h-6 mx-1" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="List" className="h-8 w-8" onClick={() => execCommand("insertUnorderedList")} data-testid="button-ul">
                    <List className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Bullet List</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label="Ordered list" className="h-8 w-8" onClick={() => execCommand("insertOrderedList")} data-testid="button-ol">
                    <ListOrdered className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Numbered List</TooltipContent>
              </Tooltip>
            </div>

            <div 
              className="min-h-[400px] p-4 border rounded-lg bg-background focus-within:ring-2 focus-within:ring-ring"
              ref={bookEditorRef}
            >
              <ContentEditable
                html={bookContent}
                onChange={handleBookContentChange}
                className="prose prose-sm dark:prose-invert max-w-none min-h-[350px] focus:outline-none"
                data-testid="book-editor"
              />
            </div>

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <div className="flex items-center gap-4">
                <span data-testid="word-count">Words: {getWordCount(bookContent)}</span>
                <span data-testid="char-count">Characters: {getCharacterCount(bookContent)}</span>
              </div>
              {isBookDirty && (
                <span className="text-[#C8A661] flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Unsaved changes
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects
            .filter((p) => p.type === "book" || p.type === "ebook")
            .map((project) => (
              <Card 
                key={project.id} 
                className="hover-elevate cursor-pointer" 
                onClick={() => {
                  setSelectedProject(project);
                  setBookContent((project.content as any)?.text || "");
                  setIsBookDirty(false);
                  setLastSaved(project.updatedAt ? new Date(project.updatedAt) : null);
                }}
                data-testid={`book-project-${project.id}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2 rounded-md bg-muted text-purple-500">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="More options" className="h-7 w-7" onClick={(e) => e.stopPropagation()} data-testid={`button-project-menu-${project.id}`}>
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingProject(project);
                            setEditProjectTitle(project.title);
                            setEditProjectDescription(project.description || "");
                            setIsEditProjectOpen(true);
                          }}
                          data-testid={`menu-edit-project-${project.id}`}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingProject(project);
                            setIsDeleteProjectOpen(true);
                          }}
                          data-testid={`menu-delete-project-${project.id}`}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardTitle className="text-base mt-2">{project.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {project.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">{project.description}</p>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span data-testid={`project-updated-${project.id}`}>
                      {project.updatedAt ? formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true }) : "Recently"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          {projects.filter((p) => p.type === "book" || p.type === "ebook").length === 0 && (
            <Card className="col-span-full">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No book projects yet</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Create your first book project to start writing
                </p>
                <Button onClick={() => setIsNewProjectOpen(true)} data-testid="button-create-first-book">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Book Project
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );

  const renderNewsletterMode = () => (
    <div className="p-6 space-y-6" data-testid="newsletter-mode">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold mb-2">Newsletter Campaign Manager</h2>
          <p className="text-muted-foreground">
            Manage your email contacts and create engaging newsletters.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1" data-testid="badge-contact-count">
            <Users className="h-3 w-3" />
            {filteredEmailContacts.length} contacts
          </Badge>
        </div>
      </div>

      <Tabs value={newsletterTab} onValueChange={(v) => setNewsletterTab(v as "contacts" | "generator")} data-testid="newsletter-tabs">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="contacts" data-testid="tab-contacts">
            <Users className="h-4 w-4 mr-2" />
            Contacts
          </TabsTrigger>
          <TabsTrigger value="generator" data-testid="tab-generator">
            <Mail className="h-4 w-4 mr-2" />
            Generate Newsletter
          </TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search contacts..."
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
                className="pl-9"
                data-testid="input-contact-search"
              />
            </div>
            <Select value={contactStatusFilter} onValueChange={setContactStatusFilter}>
              <SelectTrigger className="w-[140px]" data-testid="select-status-filter">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="subscribed">Subscribed</SelectItem>
                <SelectItem value="unsubscribed">Unsubscribed</SelectItem>
                <SelectItem value="bounced">Bounced</SelectItem>
              </SelectContent>
            </Select>
            <Select value={contactSegmentFilter} onValueChange={setContactSegmentFilter}>
              <SelectTrigger className="w-[140px]" data-testid="select-segment-filter">
                <SelectValue placeholder="Segment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Segments</SelectItem>
                <SelectItem value="subscribers">Subscribers</SelectItem>
                <SelectItem value="leads">Leads</SelectItem>
                <SelectItem value="customers">Customers</SelectItem>
                <SelectItem value="investor">Investors</SelectItem>
                <SelectItem value="owner">Owners</SelectItem>
                <SelectItem value="operator">Operators</SelectItem>
                <SelectItem value="vendor">Vendors</SelectItem>
              </SelectContent>
            </Select>
            <Dialog open={isCsvImportOpen} onOpenChange={setIsCsvImportOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="button-csv-import">
                  <Upload className="h-4 w-4 mr-2" />
                  Import
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Import Contacts from CSV</DialogTitle>
                  <DialogDescription>
                    Paste comma-separated data. Format: email, first_name, last_name (one contact per line)
                  </DialogDescription>
                </DialogHeader>
                <Textarea
                  placeholder="john@example.com, John, Doe&#10;jane@example.com, Jane, Smith"
                  value={csvImportData}
                  onChange={(e) => setCsvImportData(e.target.value)}
                  rows={8}
                  data-testid="textarea-csv-import"
                />
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCsvImportOpen(false)} data-testid="button-cancel-import">
                    Cancel
                  </Button>
                  <Button onClick={handleCsvImport} disabled={bulkImportContactsMutation.isPending} data-testid="button-confirm-import">
                    {bulkImportContactsMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    Import Contacts
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={isAddContactOpen} onOpenChange={setIsAddContactOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-contact">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Contact
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Contact</DialogTitle>
                  <DialogDescription>
                    Add a new email contact to your list.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="contact-email">Email *</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="john@example.com"
                      value={newContactEmail}
                      onChange={(e) => setNewContactEmail(e.target.value)}
                      data-testid="input-contact-email"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="contact-first-name">First Name</Label>
                      <Input
                        id="contact-first-name"
                        placeholder="John"
                        value={newContactFirstName}
                        onChange={(e) => setNewContactFirstName(e.target.value)}
                        data-testid="input-contact-first-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contact-last-name">Last Name</Label>
                      <Input
                        id="contact-last-name"
                        placeholder="Doe"
                        value={newContactLastName}
                        onChange={(e) => setNewContactLastName(e.target.value)}
                        data-testid="input-contact-last-name"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-source">Source</Label>
                    <Select value={newContactSource} onValueChange={setNewContactSource}>
                      <SelectTrigger data-testid="select-contact-source">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="manual">Manual Entry</SelectItem>
                        <SelectItem value="website">Website</SelectItem>
                        <SelectItem value="lead_magnet">Lead Magnet</SelectItem>
                        <SelectItem value="import">Import</SelectItem>
                        <SelectItem value="referral">Referral</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-segment">Segment</Label>
                    <Select value={newContactSegment} onValueChange={setNewContactSegment}>
                      <SelectTrigger data-testid="select-contact-segment">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="subscribers">Subscribers</SelectItem>
                        <SelectItem value="leads">Leads</SelectItem>
                        <SelectItem value="customers">Customers</SelectItem>
                        <SelectItem value="investor">Investors</SelectItem>
                        <SelectItem value="owner">Owners</SelectItem>
                        <SelectItem value="operator">Operators</SelectItem>
                        <SelectItem value="vendor">Vendors</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-tags">Tags (comma-separated)</Label>
                    <Input
                      id="contact-tags"
                      placeholder="newsletter, premium, active"
                      value={newContactTags}
                      onChange={(e) => setNewContactTags(e.target.value)}
                      data-testid="input-contact-tags"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddContactOpen(false)} data-testid="button-cancel-add-contact">
                    Cancel
                  </Button>
                  <Button onClick={handleAddContact} disabled={addContactMutation.isPending} data-testid="button-confirm-add-contact">
                    {addContactMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4 mr-2" />
                    )}
                    Add Contact
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {isLoadingContacts ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : contactsError ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h3 className="text-lg font-medium mb-2">Error loading contacts</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {(contactsError as Error).message || "Failed to load contacts"}
                </p>
                <Button onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/email-contacts"] })} data-testid="button-retry-contacts">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : filteredEmailContacts.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">
                  {emailContacts.length === 0 ? "No contacts yet" : "No matching contacts"}
                </h3>
                <p className="text-muted-foreground text-center mb-4">
                  {emailContacts.length === 0 
                    ? "Add your first email contact to get started" 
                    : "Try adjusting your search or filters"}
                </p>
                {emailContacts.length === 0 && (
                  <Button onClick={() => setIsAddContactOpen(true)} data-testid="button-add-first-contact">
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add First Contact
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {filteredEmailContacts.map((contact) => (
                <Card key={contact.id} className="hover-elevate" data-testid={`contact-card-${contact.id}`}>
                  <CardContent className="flex items-center justify-between p-4 gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-10 w-10 flex-shrink-0">
                        <AvatarFallback className="bg-muted text-muted-foreground">
                          {(contact.firstName?.[0] || contact.email[0]).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium truncate" data-testid={`contact-email-${contact.id}`}>
                            {contact.email}
                          </p>
                          <Badge 
                            variant={contact.status === "subscribed" ? "default" : "secondary"}
                            className="text-xs"
                            data-testid={`contact-status-${contact.id}`}
                          >
                            {contact.status || "subscribed"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                          {(contact.firstName || contact.lastName) && (
                            <span data-testid={`contact-name-${contact.id}`}>
                              {[contact.firstName, contact.lastName].filter(Boolean).join(" ")}
                            </span>
                          )}
                          {contact.segment && (
                            <>
                              <span className="text-muted-foreground/50">|</span>
                              <Badge variant="outline" className="text-xs" data-testid={`contact-segment-${contact.id}`}>
                                {contact.segment}
                              </Badge>
                            </>
                          )}
                          {contact.tags && contact.tags.length > 0 && (
                            <>
                              <span className="text-muted-foreground/50">|</span>
                              <div className="flex items-center gap-1">
                                <Tag className="h-3 w-3" />
                                <span className="text-xs" data-testid={`contact-tags-${contact.id}`}>
                                  {contact.tags.slice(0, 2).join(", ")}{contact.tags.length > 2 ? ` +${contact.tags.length - 2}` : ""}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="icon" aria-label="View contact"
                        onClick={() => {
                          setSelectedContact(contact);
                          setIsViewContactOpen(true);
                        }}
                        data-testid={`button-view-contact-${contact.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon" aria-label="Delete contact"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setDeletingContact(contact);
                          setIsDeleteContactOpen(true);
                        }}
                        data-testid={`button-delete-contact-${contact.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="generator" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Newsletter Generator</CardTitle>
              <CardDescription>
                Create engaging email newsletters with AI assistance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newsletter-topic">Topic *</Label>
                <Input
                  id="newsletter-topic"
                  placeholder="e.g., Monthly Industry Updates, New Feature Announcement"
                  value={newsletterTopic}
                  onChange={(e) => setNewsletterTopic(e.target.value)}
                  data-testid="input-newsletter-topic"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="newsletter-style">Style</Label>
                  <Select value={newsletterStyle} onValueChange={setNewsletterStyle}>
                    <SelectTrigger data-testid="select-newsletter-style">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="educational">Educational</SelectItem>
                      <SelectItem value="promotional">Promotional</SelectItem>
                      <SelectItem value="announcement">Announcement</SelectItem>
                      <SelectItem value="update">Update</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newsletter-brand">Brand Name</Label>
                  <Input
                    id="newsletter-brand"
                    placeholder="Your Brand"
                    value={newsletterBrandName}
                    onChange={(e) => setNewsletterBrandName(e.target.value)}
                    data-testid="input-newsletter-brand"
                  />
                </div>
              </div>
              <Button 
                onClick={handleGenerateNewsletter} 
                disabled={generateNewsletterMutation.isPending || !newsletterTopic.trim()}
                className="w-full"
                data-testid="button-generate-newsletter"
              >
                {generateNewsletterMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Newsletter
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {generatedNewsletter && (
            <Card data-testid="newsletter-preview-card">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">Generated Newsletter</CardTitle>
                  <CardDescription data-testid="newsletter-subject">
                    Subject: {generatedNewsletter.subject}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" data-testid="button-preview-newsletter">
                        <Eye className="h-4 w-4 mr-2" />
                        Full Preview
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
                      <DialogHeader>
                        <DialogTitle>Newsletter Preview</DialogTitle>
                        <DialogDescription>
                          Subject: {generatedNewsletter.subject}
                        </DialogDescription>
                      </DialogHeader>
                      <div 
                        className="prose prose-sm dark:prose-invert max-w-none mt-4 p-4 border rounded-lg bg-background"
                        dangerouslySetInnerHTML={{ __html: generatedNewsletter.html }}
                        data-testid="newsletter-html-preview"
                      />
                    </DialogContent>
                  </Dialog>
                  <Button variant="outline" size="sm" onClick={() => {
                    navigator.clipboard.writeText(generatedNewsletter.html);
                    toast({ title: "Copied", description: "HTML copied to clipboard" });
                  }} data-testid="button-copy-newsletter">
                    <Copy className="h-4 w-4 mr-2" />
                    Copy HTML
                  </Button>
                  <Button size="sm" disabled data-testid="button-send-newsletter">
                    <Send className="h-4 w-4 mr-2" />
                    Send via Email
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none p-4 border rounded-lg bg-muted/30 max-h-[400px] overflow-auto"
                  dangerouslySetInnerHTML={{ __html: generatedNewsletter.html }}
                  data-testid="newsletter-content-preview"
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Templates</CardTitle>
              <CardDescription>Start with a pre-built template</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  { title: "Weekly Update", desc: "Regular updates for subscribers", style: "update" },
                  { title: "Product Announcement", desc: "New feature or product launch", style: "announcement" },
                  { title: "Educational Content", desc: "Tips and industry insights", style: "educational" },
                  { title: "Promotional", desc: "Special offers and deals", style: "promotional" },
                ].map((template, index) => (
                  <Card
                    key={index}
                    className="cursor-pointer hover-elevate"
                    onClick={() => {
                      setNewsletterTopic(template.title);
                      setNewsletterStyle(template.style);
                    }}
                    data-testid={`newsletter-template-${index}`}
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#C8A661]" />
                        {template.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{template.desc}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isViewContactOpen} onOpenChange={setIsViewContactOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contact Details</DialogTitle>
          </DialogHeader>
          {selectedContact && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-muted text-muted-foreground text-lg">
                    {(selectedContact.firstName?.[0] || selectedContact.email[0]).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold" data-testid="view-contact-name">
                    {[selectedContact.firstName, selectedContact.lastName].filter(Boolean).join(" ") || "No name"}
                  </h3>
                  <p className="text-muted-foreground" data-testid="view-contact-email">{selectedContact.email}</p>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <Badge variant={selectedContact.status === "subscribed" ? "default" : "secondary"} data-testid="view-contact-status">
                    {selectedContact.status || "subscribed"}
                  </Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Segment</p>
                  <Badge variant="outline" data-testid="view-contact-segment">{selectedContact.segment || "None"}</Badge>
                </div>
                <div>
                  <p className="text-muted-foreground">Source</p>
                  <p data-testid="view-contact-source">{selectedContact.source || "Unknown"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Lead Score</p>
                  <p data-testid="view-contact-score">{selectedContact.leadScore || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Opens</p>
                  <p data-testid="view-contact-opens">{selectedContact.openCount || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Clicks</p>
                  <p data-testid="view-contact-clicks">{selectedContact.clickCount || 0}</p>
                </div>
              </div>
              {selectedContact.tags && selectedContact.tags.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-muted-foreground text-sm mb-2">Tags</p>
                    <div className="flex flex-wrap gap-1" data-testid="view-contact-tags">
                      {selectedContact.tags.map((tag, i) => (
                        <Badge key={i} variant="secondary">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <Separator />
              <div className="text-sm text-muted-foreground">
                <p data-testid="view-contact-created">
                  Added: {selectedContact.createdAt ? format(new Date(selectedContact.createdAt), "MMM d, yyyy h:mm a") : "Unknown"}
                </p>
                {selectedContact.subscribedAt && (
                  <p data-testid="view-contact-subscribed">
                    Subscribed: {format(new Date(selectedContact.subscribedAt), "MMM d, yyyy h:mm a")}
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewContactOpen(false)} data-testid="button-close-view-contact">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteContactOpen} onOpenChange={setIsDeleteContactOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Contact</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {deletingContact?.email}? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-contact">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteContact}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-contact"
            >
              {deleteContactMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  const renderProjectsMode = () => (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold mb-2">Your Projects</h2>
          <p className="text-muted-foreground">
            View and manage your saved content projects.
          </p>
        </div>
        <Button onClick={() => setIsNewProjectOpen(true)} data-testid="button-new-project">
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>

      {isLoadingProjects ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-10 w-10 rounded-md" />
                <Skeleton className="h-5 w-3/4 mt-2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : projectsError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <h3 className="text-lg font-medium mb-2">Error loading projects</h3>
            <p className="text-muted-foreground text-center mb-4">
              {(projectsError as Error).message || "Failed to load projects"}
            </p>
            <Button onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/projects"] })} data-testid="button-retry-projects">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No projects yet</h3>
            <p className="text-muted-foreground text-center mb-4">
              Start creating content and save it as a project for later.
            </p>
            <Button onClick={() => setIsNewProjectOpen(true)} data-testid="button-start-project">
              Get Started
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const TypeIcon = conversationTypeConfig[(project.type as ConversationType)]?.icon || FolderOpen;
            const typeColor = conversationTypeConfig[(project.type as ConversationType)]?.color || "text-gray-500";
            return (
              <Card key={project.id} className="hover-elevate" data-testid={`project-${project.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`p-2 rounded-md bg-muted ${typeColor}`}>
                      <TypeIcon className="h-4 w-4" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline">{conversationTypeConfig[(project.type as ConversationType)]?.label || project.type}</Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7" data-testid={`button-project-actions-${project.id}`} aria-label="More options">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingProject(project);
                              setEditProjectTitle(project.title);
                              setEditProjectDescription(project.description || "");
                              setIsEditProjectOpen(true);
                            }}
                            data-testid={`menu-edit-${project.id}`}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => exportPdfMutation.mutate(project.id)}
                            disabled={exportPdfMutation.isPending}
                            data-testid={`menu-export-pdf-${project.id}`}
                          >
                            <FileDown className="h-4 w-4 mr-2" />
                            Export PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => exportDocxMutation.mutate(project.id)}
                            disabled={exportDocxMutation.isPending}
                            data-testid={`menu-export-docx-${project.id}`}
                          >
                            <FileDown className="h-4 w-4 mr-2" />
                            Export DOCX
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => {
                              setDeletingProject(project);
                              setIsDeleteProjectOpen(true);
                            }}
                            data-testid={`menu-delete-${project.id}`}
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                  <CardTitle className="text-base mt-2" data-testid={`project-title-${project.id}`}>{project.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  {project.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`project-description-${project.id}`}>{project.description}</p>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-3">
                    <Clock className="h-3 w-3" />
                    <span data-testid={`project-timestamp-${project.id}`}>
                      Updated {project.updatedAt ? formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true }) : "recently"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  // Workspace editor formatting functions
  const workspaceExec = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    workspaceEditorRef.current?.focus();
    setIsWorkspaceDirty(true);
  };

  const handleInsertLink = () => {
    const url = prompt("Enter URL:");
    if (url) {
      workspaceExec("createLink", url);
    }
  };

  const handleTextColor = () => {
    const color = prompt("Enter color (e.g., #ff0000 or red):", "#000000");
    if (color) {
      workspaceExec("foreColor", color);
    }
  };

  const handleBackgroundColor = () => {
    const color = prompt("Enter highlight color (e.g., #ffff00 or yellow):", "#ffff00");
    if (color) {
      workspaceExec("hiliteColor", color);
    }
  };

  const handleWorkspaceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const url = event.target?.result as string;
          const id = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          setWorkspaceImages(prev => [...prev, { id, url, name: file.name }]);
          
          // Insert image at cursor position
          const img = `<img src="${url}" alt="${file.name}" style="max-width: 100%; height: auto; margin: 1rem 0;" data-image-id="${id}" />`;
          workspaceExec("insertHTML", img);
        };
        reader.readAsDataURL(file);
      }
    });
    
    e.target.value = '';
  };

  const getKdpStyles = () => {
    const formatStyles: Record<string, { width: string; padding: string; fontSize: string }> = {
      "standard": { width: "100%", padding: "2rem", fontSize: workspaceFontSize + "px" },
      "kdp-6x9": { width: "6in", padding: "0.75in", fontSize: "12pt" },
      "kdp-5x8": { width: "5in", padding: "0.5in", fontSize: "11pt" },
      "kdp-8.5x11": { width: "8.5in", padding: "1in", fontSize: "12pt" },
      "a4": { width: "210mm", padding: "25mm", fontSize: "12pt" },
    };
    return formatStyles[workspaceFormat] || formatStyles.standard;
  };

  const handleExportWorkspace = (format: 'html' | 'txt') => {
    const content = workspaceEditorRef.current?.innerHTML || workspaceContent;
    const title = workspaceTitle || 'document';
    
    if (format === 'html') {
      const styles = getKdpStyles();
      const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body {
      font-family: ${workspaceFontFamily}, serif;
      font-size: ${styles.fontSize};
      line-height: ${workspaceLineHeight};
      max-width: ${styles.width};
      margin: 0 auto;
      padding: ${styles.padding};
    }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${content}
</body>
</html>`;
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const textContent = workspaceEditorRef.current?.innerText || workspaceContent;
      const blob = new Blob([textContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
    
    toast({ title: "Document exported", description: `Saved as ${title}.${format}` });
  };

  const handlePrintWorkspace = () => {
    const content = DOMPurify.sanitize(workspaceEditorRef.current?.innerHTML || workspaceContent);
    const styles = getKdpStyles();
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>${workspaceTitle}</title>
  <style>
    @page { size: ${workspaceFormat === 'kdp-6x9' ? '6in 9in' : workspaceFormat === 'kdp-5x8' ? '5in 8in' : 'letter'}; margin: 0.5in; }
    body {
      font-family: ${workspaceFontFamily}, serif;
      font-size: ${styles.fontSize};
      line-height: ${workspaceLineHeight};
    }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>${content}</body>
</html>`);
      printWindow.document.close();
      printWindow.print();
    }
  };

  // AI workspace content generation mutation
  const workspaceAiMutation = useMutation({
    mutationFn: async (data: { prompt: string; action: string; model: string; selectedText?: string; context?: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/workspace/generate", data);
      return response.json();
    },
    onSuccess: (data) => {
      setAiGeneratedContent(data.content);
      setIsAiGenerating(false);
      toast({ title: "Content generated", description: `Generated using ${data.model}` });
    },
    onError: (error: any) => {
      setIsAiGenerating(false);
      toast({ title: "Generation failed", description: error.message, variant: "destructive" });
    },
  });

  // Save workspace document mutation
  const saveWorkspaceMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; format: string; fontFamily: string; fontSize: string; lineHeight: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/workspace/save", data);
      return response.json();
    },
    onSuccess: (data) => {
      setIsWorkspaceDirty(false);
      setIsSaving(false);
      // Set the selected document ID for collaboration
      if (data.documentId) {
        setSelectedDocumentId(data.documentId);
      }
      toast({ title: "Document saved", description: data.message });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/documents"] });
    },
    onError: (error: any) => {
      setIsSaving(false);
      toast({ title: "Save failed", description: error.message, variant: "destructive" });
    },
  });

  // Image analysis mutation - analyzes uploaded images for smart placement
  const imageAnalysisMutation = useMutation({
    mutationFn: async (data: { imageBase64: string; documentContent: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/workspace/analyze-image", data);
      return response.json();
    },
    onSuccess: (data) => {
      setImageAnalysis(data);
      setIsAnalyzingImage(false);
      toast({ title: "Image analyzed", description: "AI has suggested optimal placement" });
    },
    onError: (error: any) => {
      setIsAnalyzingImage(false);
      toast({ title: "Analysis failed", description: error.message, variant: "destructive" });
    },
  });

  // Handle image upload for AI analysis
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "Invalid file type", description: "Please upload JPEG, PNG, GIF, or WebP images", variant: "destructive" });
      return;
    }
    
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast({ title: "File too large", description: "Maximum image size is 10MB", variant: "destructive" });
      return;
    }

    // Create preview URL
    const preview = URL.createObjectURL(file);
    setUploadedImage({ file, preview });
    setImageAnalysis(null);

    // Convert file to base64 for API
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      // Analyze image with AI
      setIsAnalyzingImage(true);
      imageAnalysisMutation.mutate({
        imageBase64: base64,
        documentContent: workspaceEditorRef.current?.innerText || "",
      });
    };
    reader.readAsDataURL(file);
  };

  // Insert image into editor with suggested placement
  const insertImageIntoEditor = () => {
    // Require permanent URL from server - don't use preview fallback
    if (!imageAnalysis?.imageUrl) {
      toast({ title: "Image not ready", description: "Please wait for image analysis to complete", variant: "destructive" });
      return;
    }
    
    const imgHtml = `<figure style="text-align: center; margin: 1.5rem 0;">
      <img src="${imageAnalysis.imageUrl}" alt="${imageAnalysis.altText || 'Uploaded image'}" style="max-width: 100%; height: auto; border-radius: 4px;" />
      ${imageAnalysis.caption ? `<figcaption style="color: #666; font-size: 0.9em; margin-top: 0.5rem;">${DOMPurify.sanitize(imageAnalysis.caption)}</figcaption>` : ''}
    </figure>`;
    
    workspaceExec("insertHTML", DOMPurify.sanitize(imgHtml));
    setIsWorkspaceDirty(true);
    
    // Revoke object URL to prevent memory leak
    if (uploadedImage?.preview) {
      URL.revokeObjectURL(uploadedImage.preview);
    }
    
    // Clear upload state
    setUploadedImage(null);
    setImageAnalysis(null);
    toast({ title: "Image inserted", description: "Image added to your document" });
  };

  // AI Image generation mutation
  const imageGenerationMutation = useMutation({
    mutationFn: async (data: { prompt: string; provider: string; style: string; dimensions: string }) => {
      const response = await apiRequest("POST", "/api/ai-studio/generate-image", {
        prompt: `${data.prompt}. Style: ${data.style}`,
        type: "custom",
        dimensions: {
          width: parseInt(data.dimensions.split('x')[0]),
          height: parseInt(data.dimensions.split('x')[1]),
        },
        provider: data.provider,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedImages(prev => [...prev, { id: Date.now().toString(), url: data.url, prompt: imageGenerationPrompt }]);
      setIsGeneratingImage(false);
      toast({ title: "Image generated", description: "Your AI image is ready" });
    },
    onError: (error: any) => {
      setIsGeneratingImage(false);
      toast({ title: "Generation failed", description: error.message, variant: "destructive" });
    },
  });

  // Handle AI image generation
  const handleGenerateImage = () => {
    if (!imageGenerationPrompt.trim()) {
      toast({ title: "Please enter a prompt", variant: "destructive" });
      return;
    }
    setIsGeneratingImage(true);
    imageGenerationMutation.mutate({
      prompt: imageGenerationPrompt,
      provider: imageGenerationProvider,
      style: imageStyle,
      dimensions: imageDimensions,
    });
  };

  // Insert a generated image into the editor
  const insertGeneratedImage = (url: string, prompt: string) => {
    const imgHtml = `<figure style="text-align: center; margin: 1.5rem 0;">
      <img src="${url}" alt="${DOMPurify.sanitize(prompt)}" style="max-width: 100%; height: auto; border-radius: 4px;" />
      <figcaption style="color: #666; font-size: 0.9em; margin-top: 0.5rem;">AI Generated</figcaption>
    </figure>`;
    
    workspaceExec("insertHTML", DOMPurify.sanitize(imgHtml));
    setIsWorkspaceDirty(true);
    toast({ title: "Image inserted", description: "AI image added to your document" });
  };

  // Handle AI content generation
  const handleAiGenerate = () => {
    if (!aiPrompt.trim() && aiAction === "generate") {
      toast({ title: "Please enter a prompt", variant: "destructive" });
      return;
    }
    
    const selection = window.getSelection()?.toString() || selectedText;
    const editorContent = workspaceEditorRef.current?.innerText || "";
    
    if (["polish", "expand", "summarize"].includes(aiAction) && !selection) {
      toast({ title: "Please select text first", description: "Select text in the editor to " + aiAction, variant: "destructive" });
      return;
    }

    setIsAiGenerating(true);
    workspaceAiMutation.mutate({
      prompt: aiPrompt,
      action: aiAction,
      model: aiModel,
      selectedText: selection,
      context: editorContent.slice(0, 2000), // Send context for better generation
    });
  };

  // Insert AI generated content into editor
  const insertAiContent = (mode: "replace" | "append" | "insert") => {
    if (!aiGeneratedContent) return;
    
    // Convert markdown-like formatting to HTML and sanitize
    let html = aiGeneratedContent
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/^### (.*$)/gim, "<h3>$1</h3>")
      .replace(/^## (.*$)/gim, "<h2>$1</h2>")
      .replace(/^# (.*$)/gim, "<h1>$1</h1>")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br>");
    
    if (!html.startsWith("<")) {
      html = `<p>${html}</p>`;
    }
    
    const sanitizedHtml = DOMPurify.sanitize(html);
    
    if (mode === "replace") {
      if (workspaceEditorRef.current) {
        workspaceEditorRef.current.innerHTML = sanitizedHtml;
        setWorkspaceContent(sanitizedHtml);
      }
    } else if (mode === "append") {
      workspaceExec("insertHTML", sanitizedHtml);
    } else if (mode === "insert") {
      workspaceExec("insertHTML", sanitizedHtml);
    }
    
    setIsWorkspaceDirty(true);
    setAiGeneratedContent("");
    setAiPrompt("");
  };

  // Handle save workspace
  const handleSaveWorkspace = () => {
    if (!workspaceTitle.trim()) {
      toast({ title: "Please enter a title", variant: "destructive" });
      return;
    }
    
    const content = DOMPurify.sanitize(workspaceEditorRef.current?.innerHTML || workspaceContent);
    if (!content.trim() || content === '<p class="text-muted-foreground">Start writing your document here...</p>') {
      toast({ title: "Please add content before saving", variant: "destructive" });
      return;
    }
    
    setIsSaving(true);
    saveWorkspaceMutation.mutate({
      title: workspaceTitle,
      content,
      format: workspaceFormat,
      fontFamily: workspaceFontFamily,
      fontSize: workspaceFontSize,
      lineHeight: workspaceLineHeight,
    });
  };

  // Track text selection in editor
  const handleEditorSelection = () => {
    const selection = window.getSelection()?.toString() || "";
    setSelectedText(selection);
  };

  const renderWorkspaceMode = () => (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div className="border-b bg-muted/30 p-2">
        {/* Top row - Document settings */}
        <div className="flex flex-wrap items-center gap-2 mb-2 pb-2 border-b">
          <Input
            value={workspaceTitle}
            onChange={(e) => { setWorkspaceTitle(e.target.value); setIsWorkspaceDirty(true); }}
            className="w-48 h-8 text-sm font-medium"
            placeholder="Document title..."
            data-testid="input-workspace-title"
          />
          <Separator orientation="vertical" className="h-6" />
          <Select value={workspaceFormat} onValueChange={(v) => setWorkspaceFormat(v as typeof workspaceFormat)}>
            <SelectTrigger className="w-32 h-8" data-testid="select-format">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="kdp-6x9">KDP 6x9"</SelectItem>
              <SelectItem value="kdp-5x8">KDP 5x8"</SelectItem>
              <SelectItem value="kdp-8.5x11">KDP 8.5x11"</SelectItem>
              <SelectItem value="a4">A4</SelectItem>
            </SelectContent>
          </Select>
          <Select value={workspaceFontFamily} onValueChange={setWorkspaceFontFamily}>
            <SelectTrigger className="w-28 h-8" data-testid="select-font">
              <SelectValue placeholder="Font" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Georgia">Georgia</SelectItem>
              <SelectItem value="Times New Roman">Times</SelectItem>
              <SelectItem value="Garamond">Garamond</SelectItem>
              <SelectItem value="Arial">Arial</SelectItem>
              <SelectItem value="Helvetica">Helvetica</SelectItem>
              <SelectItem value="Verdana">Verdana</SelectItem>
              <SelectItem value="Courier New">Courier</SelectItem>
            </SelectContent>
          </Select>
          <Select value={workspaceFontSize} onValueChange={setWorkspaceFontSize}>
            <SelectTrigger className="w-20 h-8" data-testid="select-size">
              <SelectValue placeholder="Size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10px</SelectItem>
              <SelectItem value="12">12px</SelectItem>
              <SelectItem value="14">14px</SelectItem>
              <SelectItem value="16">16px</SelectItem>
              <SelectItem value="18">18px</SelectItem>
              <SelectItem value="20">20px</SelectItem>
              <SelectItem value="24">24px</SelectItem>
              <SelectItem value="28">28px</SelectItem>
              <SelectItem value="32">32px</SelectItem>
            </SelectContent>
          </Select>
          <Select value={workspaceLineHeight} onValueChange={setWorkspaceLineHeight}>
            <SelectTrigger className="w-20 h-8" data-testid="select-line-height">
              <SelectValue placeholder="Line" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1.0</SelectItem>
              <SelectItem value="1.15">1.15</SelectItem>
              <SelectItem value="1.5">1.5</SelectItem>
              <SelectItem value="1.6">1.6</SelectItem>
              <SelectItem value="2">2.0</SelectItem>
            </SelectContent>
          </Select>
          <div className="ml-auto flex items-center gap-1">
            {isWorkspaceDirty && (
              <Badge variant="secondary" className="text-xs">Unsaved</Badge>
            )}
            <Button 
              variant="default" 
              size="sm" 
              onClick={handleSaveWorkspace}
              disabled={isSaving || saveWorkspaceMutation.isPending}
              data-testid="button-save"
            >
              {isSaving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              Save
            </Button>
            <Button
              variant={showAiPanel ? "default" : "outline"}
              size="sm"
              onClick={() => setShowAiPanel(!showAiPanel)}
              data-testid="button-ai-assistant"
            >
              <Brain className="h-4 w-4 mr-1" />
              AI Assistant
            </Button>
            {/* Collaboration Button with Presence Indicators */}
            <Button
              variant={showCollabPanel ? "default" : "outline"}
              size="sm"
              onClick={() => setShowCollabPanel(!showCollabPanel)}
              className="relative"
              data-testid="button-collaboration"
            >
              <Users className="h-4 w-4 mr-1" />
              Collaborate
              {collaborators.length > 0 && (
                <Badge variant="secondary" className="ml-1 h-5 min-w-5 p-0 flex items-center justify-center text-xs">
                  {collaborators.length}
                </Badge>
              )}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-export">
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleExportWorkspace('html')} data-testid="export-html">
                  <FileText className="h-4 w-4 mr-2" />
                  Export as HTML
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExportWorkspace('txt')} data-testid="export-txt">
                  <FileText className="h-4 w-4 mr-2" />
                  Export as Text
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handlePrintWorkspace} data-testid="print-doc">
                  <Printer className="h-4 w-4 mr-2" />
                  Print / Save PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={showWorkspacePreview ? "default" : "outline"}
                  size="icon" aria-label="View"
                  onClick={() => setShowWorkspacePreview(!showWorkspacePreview)}
                  data-testid="button-preview"
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Toggle Preview</TooltipContent>
            </Tooltip>
          </div>
        </div>
        
        {/* Formatting toolbar */}
        <div className="flex flex-wrap items-center gap-1">
          {/* Text formatting */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Bold" onClick={() => workspaceExec("bold")} data-testid="btn-bold">
                <Bold className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Bold (Ctrl+B)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Italic" onClick={() => workspaceExec("italic")} data-testid="btn-italic">
                <Italic className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Italic (Ctrl+I)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Underline" onClick={() => workspaceExec("underline")} data-testid="btn-underline">
                <Underline className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Underline (Ctrl+U)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Strikethrough" onClick={() => workspaceExec("strikeThrough")} data-testid="btn-strike">
                <Strikethrough className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Strikethrough</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Headings */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Heading 1" onClick={() => workspaceExec("formatBlock", "h1")} data-testid="btn-h1">
                <Heading1 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Heading 1</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Heading 2" onClick={() => workspaceExec("formatBlock", "h2")} data-testid="btn-h2">
                <Heading2 className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Heading 2</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Text" onClick={() => workspaceExec("formatBlock", "p")} data-testid="btn-paragraph">
                <Type className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Paragraph</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Blockquote" onClick={() => workspaceExec("formatBlock", "blockquote")} data-testid="btn-quote">
                <Quote className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Blockquote</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Alignment */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Align left" onClick={() => workspaceExec("justifyLeft")} data-testid="btn-align-left">
                <AlignLeft className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Align Left</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Align center" onClick={() => workspaceExec("justifyCenter")} data-testid="btn-align-center">
                <AlignCenter className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Align Center</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Align right" onClick={() => workspaceExec("justifyRight")} data-testid="btn-align-right">
                <AlignRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Align Right</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Justify text" onClick={() => workspaceExec("justifyFull")} data-testid="btn-align-justify">
                <AlignJustify className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Justify</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Lists */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="List" onClick={() => workspaceExec("insertUnorderedList")} data-testid="btn-ul">
                <List className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Bullet List</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Ordered list" onClick={() => workspaceExec("insertOrderedList")} data-testid="btn-ol">
                <ListOrdered className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Numbered List</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Colors and Links */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={handleTextColor} data-testid="btn-text-color" aria-label="Color">
                <Palette className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Text Color</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={handleBackgroundColor} data-testid="btn-bg-color" aria-label="Text">
                <Type className="h-4 w-4 p-0.5 bg-accent rounded" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Highlight</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={handleInsertLink} data-testid="btn-link" aria-label="Link Icon">
                <LinkIcon className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Insert Link</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Insert elements */}
          <input
            type="file"
            ref={workspaceImageInputRef}
            onChange={handleWorkspaceImageUpload}
            accept="image/*"
            multiple
            className="hidden"
            data-testid="input-workspace-image"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Image" onClick={() => workspaceImageInputRef.current?.click()} data-testid="btn-insert-image">
                <Image className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Insert Image</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => workspaceExec("insertHorizontalRule")} data-testid="btn-hr">
                <Minus className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Horizontal Rule</TooltipContent>
          </Tooltip>
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Undo/Redo */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Undo" onClick={() => workspaceExec("undo")} data-testid="btn-undo">
                <Undo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Redo" onClick={() => workspaceExec("redo")} data-testid="btn-redo">
                <Redo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* AI Assistant Panel */}
      {showAiPanel && (
        <div className="border-b bg-card p-4" data-testid="ai-panel">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">AI Assistant</h3>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setShowAiPanel(false)} data-testid="btn-close-ai">
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Action & Model Selection */}
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">AI Model</label>
                  <Select value={aiModel} onValueChange={(v) => setAiModel(v as typeof aiModel)}>
                    <SelectTrigger data-testid="select-ai-model">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="openai">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          GPT-4o (OpenAI)
                        </div>
                      </SelectItem>
                      <SelectItem value="anthropic">
                        <div className="flex items-center gap-2">
                          <MessageCircle className="h-4 w-4" />
                          Claude (Anthropic)
                        </div>
                      </SelectItem>
                      <SelectItem value="gemini">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="h-4 w-4" />
                          Gemini (Google)
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <label className="text-sm font-medium mb-1 block">Action</label>
                  <Select value={aiAction} onValueChange={(v) => setAiAction(v as typeof aiAction)}>
                    <SelectTrigger data-testid="select-ai-action">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="generate">
                        <div className="flex items-center gap-2">
                          <Wand2 className="h-4 w-4" />
                          Generate Content
                        </div>
                      </SelectItem>
                      <SelectItem value="polish">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          Polish & Refine
                        </div>
                      </SelectItem>
                      <SelectItem value="expand">
                        <div className="flex items-center gap-2">
                          <Expand className="h-4 w-4" />
                          Expand Content
                        </div>
                      </SelectItem>
                      <SelectItem value="summarize">
                        <div className="flex items-center gap-2">
                          <Shrink className="h-4 w-4" />
                          Summarize
                        </div>
                      </SelectItem>
                      <SelectItem value="image-prompt">
                        <div className="flex items-center gap-2">
                          <ImagePlus className="h-4 w-4" />
                          Generate Image Prompt
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {selectedText && (
                  <div className="p-2 bg-muted rounded text-xs">
                    <span className="font-medium">Selected:</span> {selectedText.slice(0, 100)}{selectedText.length > 100 ? "..." : ""}
                  </div>
                )}
              </div>
              
              {/* Prompt Input */}
              <div className="md:col-span-2 space-y-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    {aiAction === "generate" ? "What would you like to create?" : "Additional instructions (optional)"}
                  </label>
                  <Textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={
                      aiAction === "generate" 
                        ? "Write a compelling introduction about laundromat investments..." 
                        : aiAction === "polish"
                        ? "Make it more professional and concise..."
                        : aiAction === "expand"
                        ? "Add more examples and details..."
                        : aiAction === "summarize"
                        ? "Focus on key takeaways..."
                        : "Describe the style of image you want..."
                    }
                    className="min-h-[80px]"
                    data-testid="input-ai-prompt"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <Button 
                    onClick={handleAiGenerate}
                    disabled={isAiGenerating || workspaceAiMutation.isPending}
                    data-testid="btn-generate"
                  >
                    {isAiGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4 mr-2" />
                        Generate
                      </>
                    )}
                  </Button>
                  {aiAction !== "generate" && (
                    <p className="text-xs text-muted-foreground">
                      Select text in the editor first, then click Generate
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Generated Content Preview */}
            {aiGeneratedContent && (
              <div className="border rounded-lg p-4 bg-muted/50">
                <div className="flex items-center justify-between mb-3 gap-2">
                  <h4 className="font-medium">Generated Content</h4>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => insertAiContent("insert")} data-testid="btn-insert-at-cursor">
                      Insert at Cursor
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => insertAiContent("append")} data-testid="btn-append">
                      Append
                    </Button>
                    <Button size="sm" onClick={() => insertAiContent("replace")} data-testid="btn-replace-all">
                      Replace All
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAiGeneratedContent("")} data-testid="btn-discard">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="prose prose-sm max-w-none max-h-48 overflow-auto p-3 bg-background rounded border">
                  <pre className="whitespace-pre-wrap text-sm">{aiGeneratedContent}</pre>
                </div>
              </div>
            )}
            
            {/* Image Upload & AI Analysis Section */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <ImagePlus className="h-5 w-5 text-primary" />
                <h4 className="font-semibold">Smart Image Upload</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload Area */}
                <div>
                  <input
                    ref={imageUploadRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    data-testid="input-image-upload"
                  />
                  <div
                    onClick={() => imageUploadRef.current?.click()}
                    className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover-elevate transition-colors"
                  >
                    {uploadedImage ? (
                      <div className="space-y-2">
                        <img 
                          src={uploadedImage.preview} 
                          alt="Preview" 
                          className="max-h-32 mx-auto rounded"
                        />
                        <p className="text-sm text-muted-foreground">{uploadedImage.file.name}</p>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-sm font-medium">Click to upload image</p>
                        <p className="text-xs text-muted-foreground">AI will analyze and suggest placement</p>
                      </>
                    )}
                  </div>
                </div>
                
                {/* AI Analysis Results */}
                <div>
                  {isAnalyzingImage ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="ml-2 text-sm">Analyzing image with AI...</span>
                    </div>
                  ) : imageAnalysis ? (
                    <div className="space-y-3 text-sm">
                      <div>
                        <span className="font-medium text-muted-foreground">Description:</span>
                        <p>{imageAnalysis.description}</p>
                      </div>
                      <div>
                        <span className="font-medium text-muted-foreground">Suggested Caption:</span>
                        <p className="italic">{imageAnalysis.caption || "No caption suggested"}</p>
                      </div>
                      <div>
                        <span className="font-medium text-muted-foreground">Recommended Placement:</span>
                        <p className="text-primary">{imageAnalysis.placement}</p>
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <Button size="sm" onClick={insertImageIntoEditor} data-testid="btn-insert-image">
                          <ImagePlus className="h-4 w-4 mr-1" />
                          Insert Image
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => { setUploadedImage(null); setImageAnalysis(null); }} data-testid="btn-clear-image">
                          Clear
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                      Upload an image to see AI analysis
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* AI Image Generation Section */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-primary" />
                <h4 className="font-semibold">AI Image Generation</h4>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Image Provider</label>
                  <Select value={imageGenerationProvider} onValueChange={(v) => setImageGenerationProvider(v as typeof imageGenerationProvider)}>
                    <SelectTrigger data-testid="select-image-provider">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gemini">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="h-4 w-4" />
                          Gemini Image (Google)
                        </div>
                      </SelectItem>
                      <SelectItem value="dalle">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" />
                          DALL-E 3 (OpenAI)
                        </div>
                      </SelectItem>
                      <SelectItem value="vertex">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="h-4 w-4" />
                          Imagen (Beta - uses Gemini)
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Image Style</label>
                  <Select value={imageStyle} onValueChange={setImageStyle}>
                    <SelectTrigger data-testid="select-image-style">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="photorealistic">Photorealistic</SelectItem>
                      <SelectItem value="illustration">Illustration</SelectItem>
                      <SelectItem value="digital-art">Digital Art</SelectItem>
                      <SelectItem value="watercolor">Watercolor</SelectItem>
                      <SelectItem value="sketch">Sketch</SelectItem>
                      <SelectItem value="3d-render">3D Render</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Dimensions</label>
                  <Select value={imageDimensions} onValueChange={setImageDimensions}>
                    <SelectTrigger data-testid="select-image-dimensions">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1024x1024">Square (1024x1024)</SelectItem>
                      <SelectItem value="1792x1024">Landscape (1792x1024)</SelectItem>
                      <SelectItem value="1024x1792">Portrait (1024x1792)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="mt-3 space-y-2">
                <label className="text-sm font-medium">Image Prompt</label>
                <div className="flex gap-2">
                  <Textarea
                    value={imageGenerationPrompt}
                    onChange={(e) => setImageGenerationPrompt(e.target.value)}
                    placeholder="Describe the image you want to generate... (e.g., 'Modern laundromat interior with sleek washing machines, bright lighting, and minimalist design')"
                    className="min-h-[60px]"
                    data-testid="input-image-prompt"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleGenerateImage}
                    disabled={isGeneratingImage || !imageGenerationPrompt.trim()}
                    data-testid="btn-generate-image"
                  >
                    {isGeneratingImage ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4 mr-2" />
                        Generate Image
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Using {imageGenerationProvider === 'dalle' ? 'DALL-E 3' : imageGenerationProvider === 'gemini' ? 'Gemini Image' : 'Vertex AI Imagen'}
                  </p>
                </div>
              </div>
              
              {/* Generated Images Gallery */}
              {generatedImages.length > 0 && (
                <div className="mt-4 border rounded-lg p-3 bg-muted/30">
                  <h5 className="text-sm font-medium mb-2">Generated Images</h5>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {generatedImages.map((img) => (
                      <div key={img.id} className="flex-shrink-0 relative group">
                        <img src={img.url} alt={img.prompt} className="h-24 w-24 object-cover rounded" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded flex items-center justify-center">
                          <Button size="sm" variant="ghost" className="text-white" onClick={() => insertGeneratedImage(img.url, img.prompt)} data-testid={`btn-insert-generated-${img.id}`}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Collaboration Panel */}
      {showCollabPanel && (
        <div className="border-b bg-card p-4" data-testid="collab-panel">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Real-time Collaboration</h3>
                <Badge variant="secondary" className="text-xs">Beta</Badge>
              </div>
              <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setShowCollabPanel(false)} data-testid="btn-close-collab">
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Active Collaborators */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Active Now</label>
                  <Badge variant="outline" className="text-xs">{collaborators.length + 1}</Badge>
                </div>
                <div className="space-y-2">
                  {/* Current user (always shown) */}
                  <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                        {user?.firstName?.[0] || user?.email?.[0] || 'Y'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm truncate flex-1">{user?.firstName || user?.email || 'You'}</span>
                    <Badge variant="secondary" className="text-xs">You</Badge>
                  </div>
                  {/* Other collaborators */}
                  {collaborators.map((collab) => (
                    <div key={collab.userId} className="flex items-center gap-2 p-2 bg-muted/50 rounded-md" data-testid={`collaborator-${collab.userId}`}>
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {collab.userName?.[0] || '?'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm truncate flex-1">{collab.userName}</span>
                      <span className="w-2 h-2 rounded-full bg-green-500" title="Online" />
                    </div>
                  ))}
                  {collaborators.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-2">
                      No other collaborators yet. Invite someone to collaborate!
                    </p>
                  )}
                </div>
                
                {/* Invite Collaborator */}
                <div className="border-t pt-3">
                  <label className="text-sm font-medium mb-2 block">Invite Collaborator</label>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter email..."
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="flex-1"
                      data-testid="input-invite-email"
                    />
                    <Button
                      size="sm"
                      disabled={!inviteEmail.includes('@') || inviteCollaboratorMutation.isPending}
                      onClick={() => {
                        if (activeDocumentId) {
                          inviteCollaboratorMutation.mutate({ documentId: activeDocumentId, email: inviteEmail });
                        } else {
                          toast({
                            title: "Save document first",
                            description: "Please save your document before inviting collaborators.",
                          });
                        }
                      }}
                      data-testid="btn-send-invite"
                    >
                      {inviteCollaboratorMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
              
              {/* Collaboration Chat */}
              <div className="md:col-span-2 space-y-3">
                <label className="text-sm font-medium">Team Chat</label>
                <div className="border rounded-lg">
                  <ScrollArea className="h-40 p-3">
                    {chatMessages.length === 0 ? (
                      <div className="text-center text-sm text-muted-foreground py-8">
                        <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>No messages yet. Start the conversation!</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {chatMessages.map((msg) => (
                          <div key={msg.id} className="flex gap-2" data-testid={`chat-msg-${msg.id}`}>
                            <Avatar className="h-6 w-6 flex-shrink-0">
                              <AvatarFallback className="text-xs">{msg.userName?.[0] || '?'}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-2">
                                <span className="text-sm font-medium">{msg.userName}</span>
                                <span className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground">{msg.content}</p>
                            </div>
                          </div>
                        ))}
                        <div ref={chatEndRef} />
                      </div>
                    )}
                  </ScrollArea>
                  <div className="border-t p-2 flex gap-2">
                    <Input
                      placeholder="Type a message..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && chatInput.trim() && activeDocumentId) {
                          sendChatMessage(chatInput, activeDocumentId);
                          setChatInput("");
                        }
                      }}
                      className="flex-1"
                      data-testid="input-chat"
                    />
                    <Button 
                      size="sm"
                      disabled={!chatInput.trim() || !activeDocumentId}
                      onClick={() => {
                        if (chatInput.trim() && activeDocumentId) {
                          sendChatMessage(chatInput, activeDocumentId);
                          setChatInput("");
                        }
                      }}
                      data-testid="btn-send-chat"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Editor Area */}
      <div className="flex-1 overflow-auto p-4 bg-muted/20">
        <div 
          className={`mx-auto bg-background shadow-lg ${showWorkspacePreview ? 'pointer-events-none' : ''}`}
          style={{
            maxWidth: getKdpStyles().width,
            minHeight: workspaceFormat.startsWith('kdp') ? '11in' : '100%',
          }}
        >
          <div
            ref={workspaceEditorRef}
            contentEditable={!showWorkspacePreview}
            suppressContentEditableWarning
            className="outline-none min-h-[600px]"
            style={{
              padding: getKdpStyles().padding,
              fontFamily: workspaceFontFamily,
              fontSize: getKdpStyles().fontSize,
              lineHeight: workspaceLineHeight,
            }}
            onInput={(e) => {
              setWorkspaceContent((e.target as HTMLDivElement).innerHTML);
              setIsWorkspaceDirty(true);
            }}
            onMouseUp={handleEditorSelection}
            onKeyUp={handleEditorSelection}
            data-testid="workspace-editor"
          >
            {workspaceContent ? null : (
              <p className="text-muted-foreground">Start writing your document here...</p>
            )}
          </div>
        </div>
      </div>

      {/* Image gallery sidebar */}
      {workspaceImages.length > 0 && (
        <div className="border-t p-2 bg-muted/30">
          <div className="flex items-center gap-2 mb-2">
            <FileImage className="h-4 w-4" />
            <span className="text-sm font-medium">Uploaded Images ({workspaceImages.length})</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {workspaceImages.map((img) => (
              <div key={img.id} className="relative flex-shrink-0">
                <img src={img.url} alt={img.name} className="h-16 w-16 object-cover rounded border" />
                <Button
                  variant="destructive"
                  size="icon" aria-label="Close"
                  className="absolute -top-1 -right-1 h-5 w-5"
                  onClick={() => setWorkspaceImages(prev => prev.filter(i => i.id !== img.id))}
                  data-testid={`btn-remove-image-${img.id}`}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Loading state while checking subscription
  const renderLoadingState = () => (
    <div className="min-h-screen bg-background flex items-center justify-center p-8" data-testid="loading-screen">
      <div className="text-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
        <p className="text-muted-foreground">Loading AI Content Studio...</p>
      </div>
    </div>
  );

  // Paywall for free/starter users - uses navy/gold brand colors per design guidelines
  const renderPaywall = () => (
    <div className="min-h-screen bg-background flex items-center justify-center p-8" data-testid="paywall-screen">
      <Card className="max-w-lg w-full border-2" style={{ borderColor: 'hsl(var(--accent))' }}>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-16 w-16 rounded-full flex items-center justify-center" style={{ backgroundColor: 'hsl(var(--accent) / 0.15)' }}>
            <Crown className="h-8 w-8" style={{ color: 'hsl(var(--accent))' }} />
          </div>
          <CardTitle className="text-2xl">WashBizHub Pro Required</CardTitle>
          <CardDescription className="text-base mt-2">
            AI Content Studio is an exclusive feature for WashBizHub Pro members.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: 'hsl(var(--accent))' }} />
              <div>
                <p className="font-medium">Multi-AI Content Generation</p>
                <p className="text-muted-foreground">GPT-4o, Claude, Gemini for articles, books, newsletters</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileImage className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: 'hsl(var(--accent))' }} />
              <div>
                <p className="font-medium">AI Image Generation</p>
                <p className="text-muted-foreground">DALL-E 3, Gemini Imagen for book covers and graphics</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: 'hsl(var(--accent))' }} />
              <div>
                <p className="font-medium">Real-Time Collaboration</p>
                <p className="text-muted-foreground">Invite team members with live chat and co-editing</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BookOpen className="h-5 w-5 flex-shrink-0 mt-0.5" style={{ color: 'hsl(var(--accent))' }} />
              <div>
                <p className="font-medium">KDP-Ready Book Export</p>
                <p className="text-muted-foreground">Professional formatting for Amazon publishing</p>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t">
            <div className="text-center mb-4">
              <span className="text-3xl font-bold">$149</span>
              <span className="text-muted-foreground">/month</span>
              <p className="text-xs text-muted-foreground mt-1">or $124/mo billed annually</p>
            </div>
            <Link href="/pricing">
              <Button className="w-full" size="lg" style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }} data-testid="button-upgrade-pro">
                <Crown className="h-4 w-4 mr-2" />
                View Pro Plans
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <AuthGuard title="Sign In to Access AI Content Studio" description="Sign in to access this tool.">
      <SEO
        title="AI Content Studio — WashBizHub"
        description="Create blog posts, books, newsletters, and more with AI-powered content generation tools."
        canonicalUrl="/ai-content-studio"
      />

      {/* Show loading state, paywall, or main content */}
      {isAccessLoading ? renderLoadingState() : !hasProAccess ? renderPaywall() : (
      <>
      <div className="min-h-screen bg-background" data-testid="ai-content-studio-page">
        <div className="flex h-[calc(100vh-4rem)]">
          <aside
            className={`border-r bg-muted/30 transition-all duration-300 ${
              isSidebarCollapsed ? "w-16" : "w-80"
            } flex flex-col`}
            data-testid="sidebar"
          >
            <div className="p-4 border-b">
              <div className="flex items-center justify-between mb-4 gap-2">
                {!isSidebarCollapsed && (
                  <h1 className="font-bold text-lg">Content Studio</h1>
                )}
                <Button
                  variant="ghost"
                  size="icon" aria-label="Toggle sidebar"
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  data-testid="button-toggle-sidebar"
                >
                  <ChevronRight
                    className={`h-4 w-4 transition-transform ${isSidebarCollapsed ? "" : "rotate-180"}`}
                  />
                </Button>
              </div>

              {/* Usage Stats Display */}
              {!isSidebarCollapsed && usageData && (
                <div className="mb-3 p-3 rounded-md bg-muted/50 border" data-testid="usage-stats">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-muted-foreground">Monthly Usage</span>
                    <Badge variant="secondary" className="text-xs">
                      {usageData.tier?.toUpperCase() || 'PRO'}
                    </Badge>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">AI Requests</span>
                      <span className="font-medium">{usageData.monthlyUsage?.totalRequests || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Image Gen</span>
                      <span className="font-medium">
                        {usageData.monthlyUsage?.byFeature?.image_generation || 0}
                        {usageData.limits?.imageGeneration !== 'unlimited' && 
                          <span className="text-muted-foreground">/{usageData.limits?.imageGeneration || 100}</span>
                        }
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {!isSidebarCollapsed && (
                <>
                  <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search conversations..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                      data-testid="input-search-conversations"
                    />
                  </div>

                  <Dialog open={isNewConversationOpen} onOpenChange={setIsNewConversationOpen}>
                    <DialogTrigger asChild>
                      <Button className="w-full" data-testid="button-new-conversation">
                        <Plus className="h-4 w-4 mr-2" />
                        New Conversation
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create New Conversation</DialogTitle>
                        <DialogDescription>
                          Start a new conversation with AI assistance for your content.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Title (optional)</Label>
                          <Input
                            placeholder="Enter conversation title..."
                            value={newConversationTitle}
                            onChange={(e) => setNewConversationTitle(e.target.value)}
                            data-testid="input-conversation-title"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Type</Label>
                          <Select
                            value={newConversationType}
                            onValueChange={(value) => setNewConversationType(value as ConversationType)}
                          >
                            <SelectTrigger data-testid="select-conversation-type">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(conversationTypeConfig).map(([type, config]) => (
                                <SelectItem key={type} value={type} data-testid={`option-type-${type}`}>
                                  <div className="flex items-center gap-2">
                                    <config.icon className={`h-4 w-4 ${config.color}`} />
                                    {config.label}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsNewConversationOpen(false)} data-testid="button-cancel-new">
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleCreateConversation} 
                          disabled={createConversationMutation.isPending}
                          data-testid="button-create-conversation"
                        >
                          {createConversationMutation.isPending ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          ) : null}
                          Create
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </div>

            {!isSidebarCollapsed && (
              <ScrollArea className="flex-1">
                <div className="p-3 space-y-4">
                  {isLoadingConversations ? (
                    <div className="space-y-2">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="flex items-center gap-3 p-3">
                          <Skeleton className="h-10 w-10 rounded-md" />
                          <div className="flex-1">
                            <Skeleton className="h-4 w-3/4 mb-2" />
                            <Skeleton className="h-3 w-1/2" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : conversationsError ? (
                    <div className="text-center py-8">
                      <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-2" />
                      <p className="text-sm text-destructive">Failed to load conversations</p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-2"
                        onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/ai-studio/conversations"] })}
                        data-testid="button-retry-conversations"
                      >
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <>
                      {pinnedConversations.length > 0 && (
                        <div>
                          <div className="flex items-center gap-2 px-2 mb-2">
                            <Pin className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                              Pinned
                            </span>
                          </div>
                          <div className="space-y-1">
                            {pinnedConversations.map(renderConversationItem)}
                          </div>
                        </div>
                      )}

                      {unpinnedConversations.length > 0 && (
                        <div>
                          {pinnedConversations.length > 0 && <Separator className="my-3" />}
                          <div className="flex items-center gap-2 px-2 mb-2">
                            <MessageSquare className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                              Recent
                            </span>
                          </div>
                          <div className="space-y-1">
                            {unpinnedConversations.map(renderConversationItem)}
                          </div>
                        </div>
                      )}

                      {filteredConversations.length === 0 && (
                        <div className="text-center py-8">
                          <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">No conversations found</p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </ScrollArea>
            )}

            {isSidebarCollapsed && (
              <div className="flex flex-col items-center gap-2 p-2">
                <Button
                  variant="ghost"
                  size="icon" aria-label="Add"
                  onClick={() => setIsNewConversationOpen(true)}
                  data-testid="button-new-collapsed"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            )}
          </aside>

          <main className="flex-1 flex flex-col overflow-hidden">
            <div className="border-b">
              <Tabs value={activeMode} onValueChange={(v) => setActiveMode(v as typeof activeMode)}>
                <div className="px-4">
                  <TabsList className="h-12">
                    <TabsTrigger value="chat" className="gap-2" data-testid="tab-chat">
                      <MessageSquare className="h-4 w-4" />
                      <span className="hidden sm:inline">Chat</span>
                    </TabsTrigger>
                    <TabsTrigger value="blog" className="gap-2" data-testid="tab-blog">
                      <FileText className="h-4 w-4" />
                      <span className="hidden sm:inline">Blog</span>
                    </TabsTrigger>
                    <TabsTrigger value="book" className="gap-2" data-testid="tab-book">
                      <BookOpen className="h-4 w-4" />
                      <span className="hidden sm:inline">Book</span>
                    </TabsTrigger>
                    <TabsTrigger value="newsletter" className="gap-2" data-testid="tab-newsletter">
                      <Mail className="h-4 w-4" />
                      <span className="hidden sm:inline">Newsletter</span>
                    </TabsTrigger>
                    <TabsTrigger value="projects" className="gap-2" data-testid="tab-projects">
                      <FolderOpen className="h-4 w-4" />
                      <span className="hidden sm:inline">Projects</span>
                    </TabsTrigger>
                    <TabsTrigger value="workspace" className="gap-2" data-testid="tab-workspace">
                      <PenTool className="h-4 w-4" />
                      <span className="hidden sm:inline">Workspace</span>
                    </TabsTrigger>
                  </TabsList>
                </div>
              </Tabs>
            </div>

            <div className="flex-1 overflow-hidden">
              {activeMode === "chat" && renderChatInterface()}
              {activeMode === "blog" && (
                <ScrollArea className="h-full">{renderBlogMode()}</ScrollArea>
              )}
              {activeMode === "book" && (
                <ScrollArea className="h-full">{renderBookMode()}</ScrollArea>
              )}
              {activeMode === "newsletter" && (
                <ScrollArea className="h-full">{renderNewsletterMode()}</ScrollArea>
              )}
              {activeMode === "projects" && (
                <ScrollArea className="h-full">{renderProjectsMode()}</ScrollArea>
              )}
              {activeMode === "workspace" && (
                <div className="h-full">{renderWorkspaceMode()}</div>
              )}
            </div>
          </main>
        </div>
      </div>

      <Dialog open={isNewProjectOpen} onOpenChange={setIsNewProjectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Start a new content project to organize your writing.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Enter project title..."
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                data-testid="input-project-title"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                placeholder="Enter project description..."
                value={newProjectDescription}
                onChange={(e) => setNewProjectDescription(e.target.value)}
                data-testid="input-project-description"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={newProjectType} onValueChange={setNewProjectType}>
                <SelectTrigger data-testid="select-project-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="book">Book</SelectItem>
                  <SelectItem value="ebook">eBook</SelectItem>
                  <SelectItem value="blog_series">Blog Series</SelectItem>
                  <SelectItem value="newsletter">Newsletter</SelectItem>
                  <SelectItem value="course">Course</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewProjectOpen(false)} data-testid="button-cancel-project">
              Cancel
            </Button>
            <Button 
              onClick={handleCreateProject} 
              disabled={!newProjectTitle.trim() || createProjectMutation.isPending}
              data-testid="button-create-project"
            >
              {createProjectMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Create Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditProjectOpen} onOpenChange={setIsEditProjectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update your project details.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                placeholder="Enter project title..."
                value={editProjectTitle}
                onChange={(e) => setEditProjectTitle(e.target.value)}
                data-testid="input-edit-project-title"
              />
            </div>
            <div className="space-y-2">
              <Label>Description (optional)</Label>
              <Textarea
                placeholder="Enter project description..."
                value={editProjectDescription}
                onChange={(e) => setEditProjectDescription(e.target.value)}
                data-testid="input-edit-project-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditProjectOpen(false)} data-testid="button-cancel-edit-project">
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateProject} 
              disabled={!editProjectTitle.trim() || updateProjectMutation.isPending}
              data-testid="button-save-project"
            >
              {updateProjectMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteProjectOpen} onOpenChange={setIsDeleteProjectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingProject?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-project">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProject}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteProjectMutation.isPending}
              data-testid="button-confirm-delete-project"
            >
              {deleteProjectMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </>
      )}
    </AuthGuard>
  );
}

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Bold, Italic, Underline, Strikethrough, Code,
  Heading1, Heading2, Heading3, List, ListOrdered,
  Quote, Link2, Unlink, Image as ImageIcon, Table,
  AlignLeft, AlignCenter, AlignRight, ExternalLink,
  Search, FileText, Calculator, MapPin, ShoppingCart,
  Sparkles, Eye, DollarSign, Rocket, Wrench, Target
} from "lucide-react";

interface RichTextToolbarProps {
  content: string;
  onContentChange: (content: string) => void;
  onInsertImage?: () => void;
  isUploadingImage?: boolean;
}

interface InternalPage {
  path: string;
  title: string;
  category: string;
  icon: React.ElementType;
}

const INTERNAL_PAGES: InternalPage[] = [
  // Revenue Pages - Priority routing for intent
  { path: "https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry", title: "Qualifier (AAdvantage)", category: "Revenue", icon: Target },
  { path: "/funding-wizard", title: "Funding / Financing", category: "Revenue", icon: DollarSign },
  { path: "/products", title: "Work with AAdvantage", category: "Revenue", icon: Rocket },
  { path: "/service-guy", title: "Parts & Service Intake", category: "Revenue", icon: Wrench },
  { path: "/list-your-laundromat", title: "Sell Your Laundromat", category: "Revenue", icon: DollarSign },
  // Core Tools
  { path: "/cleanbi-explorer", title: "CLEANBI Explorer", category: "Tools", icon: MapPin },
  { path: "/calculators", title: "Calculator Suite", category: "Tools", icon: Calculator },
  { path: "/valuation-calculator", title: "Valuation Calculator", category: "Tools", icon: Calculator },
  { path: "/roi-calculator", title: "ROI Calculator", category: "Tools", icon: Calculator },
  { path: "/wdf-margin-master", title: "WDF Margin Master", category: "Tools", icon: Calculator },
  // Marketplace & Directory
  { path: "/marketplace", title: "Laundromat Marketplace", category: "Marketplace", icon: ShoppingCart },
  { path: "/brokers", title: "Broker Directory", category: "Directory", icon: FileText },
  { path: "/directory", title: "Vendor Directory", category: "Directory", icon: FileText },
  // Guides & Education
  { path: "/buy-laundromat", title: "Buy a Laundromat", category: "Guides", icon: FileText },
  { path: "/equipment", title: "Equipment Guide", category: "Guides", icon: FileText },
  { path: "/courses", title: "Academy Courses", category: "Education", icon: FileText },
  { path: "/industry-benchmarks", title: "Industry Benchmarks", category: "Data", icon: FileText },
  // Community & Content
  { path: "/forum", title: "Community Forum", category: "Community", icon: FileText },
  { path: "/blog", title: "Blog", category: "Content", icon: FileText },
  { path: "/consult", title: "Ask WashBizHub AI", category: "AI", icon: Sparkles },
];

export function RichTextToolbar({ content, onContentChange, onInsertImage, isUploadingImage }: RichTextToolbarProps) {
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [linkTab, setLinkTab] = useState<"internal" | "external">("internal");
  const [searchQuery, setSearchQuery] = useState("");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const wrapSelection = (before: string, after: string) => {
    const textarea = document.getElementById('content') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = content.substring(start, end);
    
    const newContent = 
      content.substring(0, start) + 
      before + selectedText + after + 
      content.substring(end);
    
    onContentChange(newContent);
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selectedText.length);
    }, 0);
  };

  const insertAtCursor = (text: string) => {
    const textarea = document.getElementById('content') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const newContent = content.substring(0, start) + text + content.substring(start);
    onContentChange(newContent);
    
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + text.length, start + text.length);
    }, 0);
  };

  const insertLink = () => {
    if (!linkUrl) return;
    
    const isExternal = linkTab === "external" || linkUrl.startsWith("http");
    const displayText = linkText || linkUrl;
    const targetAttr = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    const linkHtml = `<a href="${linkUrl}"${targetAttr}>${displayText}</a>`;
    
    insertAtCursor(linkHtml);
    setIsLinkDialogOpen(false);
    setLinkUrl("");
    setLinkText("");
  };

  const selectInternalPage = (page: InternalPage) => {
    setLinkUrl(page.path);
    setLinkText(page.title);
  };

  const filteredPages = INTERNAL_PAGES.filter(page =>
    page.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    page.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    page.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedPages = filteredPages.reduce((acc, page) => {
    if (!acc[page.category]) acc[page.category] = [];
    acc[page.category].push(page);
    return acc;
  }, {} as Record<string, InternalPage[]>);

  const ToolbarButton = ({ icon: Icon, label, onClick, disabled }: { icon: React.ElementType; label: string; onClick: () => void; disabled?: boolean }) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          onClick={onClick}
          disabled={disabled}
          data-testid={`toolbar-${label.toLowerCase().replace(/\s+/g, '-')}`}
         aria-label="Icon">
          <Icon className="h-4 w-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );

  return (
    <>
      <div className="flex items-center gap-1 p-2 bg-muted/50 rounded-t-lg border border-b-0 flex-wrap">
        {/* Text Formatting */}
        <ToolbarButton icon={Bold} label="Bold" onClick={() => wrapSelection("<strong>", "</strong>")} />
        <ToolbarButton icon={Italic} label="Italic" onClick={() => wrapSelection("<em>", "</em>")} />
        <ToolbarButton icon={Underline} label="Underline" onClick={() => wrapSelection("<u>", "</u>")} />
        <ToolbarButton icon={Strikethrough} label="Strikethrough" onClick={() => wrapSelection("<del>", "</del>")} />
        <ToolbarButton icon={Code} label="Inline Code" onClick={() => wrapSelection("<code>", "</code>")} />
        
        <Separator orientation="vertical" className="h-6 mx-1" />
        
        {/* Headers */}
        <ToolbarButton icon={Heading1} label="Heading 1" onClick={() => wrapSelection("<h2>", "</h2>")} />
        <ToolbarButton icon={Heading2} label="Heading 2" onClick={() => wrapSelection("<h3>", "</h3>")} />
        <ToolbarButton icon={Heading3} label="Heading 3" onClick={() => wrapSelection("<h4>", "</h4>")} />
        
        <Separator orientation="vertical" className="h-6 mx-1" />
        
        {/* Lists */}
        <ToolbarButton icon={List} label="Bullet List" onClick={() => insertAtCursor("\n<ul>\n  <li>Item 1</li>\n  <li>Item 2</li>\n  <li>Item 3</li>\n</ul>\n")} />
        <ToolbarButton icon={ListOrdered} label="Numbered List" onClick={() => insertAtCursor("\n<ol>\n  <li>Step 1</li>\n  <li>Step 2</li>\n  <li>Step 3</li>\n</ol>\n")} />
        <ToolbarButton icon={Quote} label="Blockquote" onClick={() => wrapSelection("<blockquote>", "</blockquote>")} />
        
        <Separator orientation="vertical" className="h-6 mx-1" />
        
        {/* Links & Media */}
        <ToolbarButton 
          icon={Link2} 
          label="Insert Link" 
          onClick={() => setIsLinkDialogOpen(true)} 
        />
        <ToolbarButton 
          icon={ImageIcon} 
          label="Insert Image" 
          onClick={() => onInsertImage?.()}
          disabled={isUploadingImage}
        />
        <ToolbarButton 
          icon={Table} 
          label="Insert Table" 
          onClick={() => insertAtCursor("\n<table class=\"w-full border-collapse my-4\">\n  <thead>\n    <tr class=\"bg-muted\">\n      <th class=\"border p-2 text-left\">Header 1</th>\n      <th class=\"border p-2 text-left\">Header 2</th>\n      <th class=\"border p-2 text-left\">Header 3</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td class=\"border p-2\">Cell 1</td>\n      <td class=\"border p-2\">Cell 2</td>\n      <td class=\"border p-2\">Cell 3</td>\n    </tr>\n  </tbody>\n</table>\n")} 
        />
        
        <Separator orientation="vertical" className="h-6 mx-1" />
        
        {/* Special Elements */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-1 text-xs"
              onClick={() => insertAtCursor("\n\n<div class=\"bg-[#C8A661]/5 dark:bg-[#C8A661]/10 border border-[#C8A661]/30 p-4 my-6 rounded-md\">\n  <div class=\"flex items-start gap-3\">\n    <div class=\"bg-[#C8A661] text-[#0A1628] rounded-full p-2 flex-shrink-0\">\n      <span class=\"text-lg font-bold\">!</span>\n    </div>\n    <div>\n      <p class=\"font-bold text-[#0A1628] dark:text-[#C8A661]\">Larry's Take</p>\n      <p class=\"text-[#0A1628]/80 dark:text-[#C8A661]/80 mt-1\">Your insider tip or industry wisdom here...</p>\n    </div>\n  </div>\n</div>\n\n")}
              data-testid="toolbar-larrys-take"
            >
              <Sparkles className="h-3 w-3" />
              Larry's Take
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Insert Larry's industry insight callout</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="gap-1 text-xs"
              onClick={() => insertAtCursor("\n\n<div class=\"bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-4 my-6 rounded-md\">\n  <p class=\"font-semibold text-blue-800 dark:text-blue-200 mb-2\">Pro Tip</p>\n  <p class=\"text-blue-700 dark:text-blue-300\">Your helpful tip or advice here...</p>\n</div>\n\n")}
              data-testid="toolbar-pro-tip"
            >
              Pro Tip
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Insert Pro Tip callout box</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="secondary" 
              size="sm" 
              className="gap-1 text-xs"
              onClick={() => insertAtCursor("\n\n<div class=\"bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20 p-6 my-8 rounded-md text-center\">\n  <p class=\"text-lg font-bold text-foreground mb-2\">Ready to Take the Next Step?</p>\n  <p class=\"text-muted-foreground mb-4\">Thinking about buying or building a laundromat? Fill out the Qualifier and I'll walk you through it.</p>\n  <a href=\"https://go.laundry.equipment/laundromat-fb-group-aadvantage-laundry\" class=\"blog-cta-button\">Start Your Qualifier</a>\n</div>\n\n")}
              data-testid="toolbar-cta-block"
            >
              <Target className="h-3 w-3" />
              CTA Block
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Insert call-to-action with Qualifier link</p>
          </TooltipContent>
        </Tooltip>

        <div className="ml-auto">
          <ToolbarButton 
            icon={Eye} 
            label="Preview" 
            onClick={() => setIsPreviewOpen(true)} 
          />
        </div>
      </div>

      {/* Link Insertion Dialog */}
      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Insert Link</DialogTitle>
            <DialogDescription>
              Add an internal link to another page on the site, or an external link to any URL.
            </DialogDescription>
          </DialogHeader>
          
          <Tabs value={linkTab} onValueChange={(v) => setLinkTab(v as "internal" | "external")}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="internal" className="gap-2" data-testid="tab-internal-link">
                <Link2 className="h-4 w-4" />
                Internal Link
              </TabsTrigger>
              <TabsTrigger value="external" className="gap-2" data-testid="tab-external-link">
                <ExternalLink className="h-4 w-4" />
                External Link
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="internal" className="space-y-4 mt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search pages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-pages"
                />
              </div>
              
              <ScrollArea className="h-[250px] border rounded-lg p-2">
                {Object.entries(groupedPages).map(([category, pages]) => (
                  <div key={category} className="mb-4">
                    <p className="text-xs font-semibold text-muted-foreground mb-2 px-2">{category}</p>
                    <div className="space-y-1">
                      {pages.map((page) => {
                        const Icon = page.icon;
                        const isSelected = linkUrl === page.path;
                        return (
                          <button
                            key={page.path}
                            onClick={() => selectInternalPage(page)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                              isSelected 
                                ? 'bg-primary/10 text-primary border border-primary/20' 
                                : 'hover:bg-muted'
                            }`}
                            data-testid={`page-${page.path.replace(/\//g, '-')}`}
                          >
                            <Icon className="h-4 w-4 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{page.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{page.path}</p>
                            </div>
                            {isSelected && (
                              <Badge variant="secondary" className="text-xs">Selected</Badge>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {filteredPages.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No pages found matching "{searchQuery}"</p>
                  </div>
                )}
              </ScrollArea>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Link URL</Label>
                  <Input
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="/page-path"
                    data-testid="input-link-url"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Display Text</Label>
                  <Input
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="Link text"
                    data-testid="input-link-text"
                  />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="external" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>External URL</Label>
                  <Input
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    data-testid="input-external-url"
                  />
                  <p className="text-xs text-muted-foreground">
                    External links will open in a new tab with noopener/noreferrer for security
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Display Text</Label>
                  <Input
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="Link text"
                    data-testid="input-external-link-text"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={insertLink} disabled={!linkUrl} data-testid="button-insert-link">
              <Link2 className="h-4 w-4 mr-2" />
              Insert Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Content Preview</DialogTitle>
            <DialogDescription>
              Preview how your content will appear on the page
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] border rounded-lg p-6 bg-background">
            <div 
              className="prose prose-sm dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ 
                __html: content
                  .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="rounded-lg max-w-full h-auto" loading="lazy" />')
                  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
                  .replace(/\*([^*]+)\*/g, '<em>$1</em>')
              }}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}

function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

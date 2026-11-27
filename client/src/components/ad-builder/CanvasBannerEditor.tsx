import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { 
  Download, Copy, Settings, Type, Image as ImageIcon, 
  Trash2, Lock, Unlock, Move, Layers, Palette, Maximize 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface BannerElement {
  id: string;
  type: 'text' | 'logo' | 'shape';
  x: number;
  y: number;
  width: number;
  height: number;
  content: string;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  zIndex: number;
  isLocked: boolean;
}

interface BannerDesign {
  id: string;
  width: number;
  height: number;
  bgColor: string;
  elements: BannerElement[];
  template: 'horizontal' | 'vertical' | 'square';
}

const BANNER_TEMPLATES = {
  horizontal: { width: 1200, height: 300, name: 'Horizontal (1200x300)' },
  vertical: { width: 300, height: 600, name: 'Vertical (300x600)' },
  square: { width: 500, height: 500, name: 'Square (500x500)' },
};

export function CanvasBannerEditor({ 
  templateType = 'horizontal', 
  onSave 
}: { 
  templateType?: 'horizontal' | 'vertical' | 'square';
  onSave?: (design: BannerDesign) => void 
}) {
  const { toast } = useToast();
  const [design, setDesign] = useState<BannerDesign>({
    id: 'banner-' + Date.now(),
    ...BANNER_TEMPLATES[templateType],
    bgColor: '#1a365d', // Official WashBiz Navy
    elements: [],
    template: templateType,
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  // Undeniable Pro Feature: Layer Management
  const sortedElements = [...design.elements].sort((a, b) => a.zIndex - b.zIndex);

  const addElement = (type: 'text' | 'logo' | 'shape') => {
    const newEl: BannerElement = {
      id: `${type}-${Date.now()}`,
      type,
      x: 50,
      y: 50,
      width: type === 'text' ? 300 : 100,
      height: type === 'text' ? 50 : 100,
      content: type === 'text' ? 'New Message' : '/wbh-logo.png',
      fontSize: 32,
      color: '#ffffff',
      fontFamily: 'Inter',
      zIndex: design.elements.length,
      isLocked: false,
    };
    setDesign(d => ({ ...d, elements: [...d.elements, newEl] }));
    setSelectedId(newEl.id);
  };

  const handleMouseDown = (e: React.MouseEvent, el: BannerElement) => {
    if (el.isLocked) return;
    setSelectedId(el.id);
    setIsDragging(true);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      dragOffset.current = {
        x: e.clientX - rect.left - el.x,
        y: e.clientY - rect.top - el.y
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !selectedId) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const newX = e.clientX - rect.left - dragOffset.current.x;
      const newY = e.clientY - rect.top - dragOffset.current.y;
      
      updateElement(selectedId, { x: newX, y: newY });
    }
  };

  const updateElement = (id: string, updates: Partial<BannerElement>) => {
    setDesign(d => ({
      ...d,
      elements: d.elements.map(el => el.id === id ? { ...el, ...updates } : el)
    }));
  };

  const deleteElement = (id: string) => {
    setDesign(d => ({ ...d, elements: d.elements.filter(el => el.id !== id) }));
    setSelectedId(null);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 p-4 bg-slate-50 min-h-screen">
      {/* Sidebar Controls */}
      <Card className="w-full lg:w-80 shadow-xl border-t-4 border-t-blue-600">
        <CardHeader className="bg-slate-50/50">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5 text-blue-600" />
            Ad Studio Pro
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => addElement('text')}>
              <Type className="mr-2 h-4 w-4" /> Text
            </Button>
            <Button variant="outline" size="sm" onClick={() => addElement('logo')}>
              <ImageIcon className="mr-2 h-4 w-4" /> Logo
            </Button>
          </div>

          <Tabs defaultValue="styles" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="styles"><Palette className="w-4 h-4 mr-2" /> Style</TabsTrigger>
              <TabsTrigger value="layers"><Layers className="w-4 h-4 mr-2" /> Layers</TabsTrigger>
            </TabsList>
            
            <TabsContent value="styles" className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Canvas Background</Label>
                <div className="flex gap-2">
                  <Input 
                    type="color" 
                    value={design.bgColor} 
                    onChange={(e) => setDesign({...design, bgColor: e.target.value})}
                    className="w-12 p-1"
                  />
                  <Input value={design.bgColor} readOnly className="font-mono text-xs" />
                </div>
              </div>

              {selectedId && design.elements.find(e => e.id === selectedId)?.type === 'text' && (
                <div className="space-y-4 border-t pt-4">
                  <Label className="text-blue-600 font-bold uppercase text-xs">Text Editor</Label>
                  <Input 
                    placeholder="Enter text..." 
                    value={design.elements.find(e => e.id === selectedId)?.content}
                    onChange={(e) => updateElement(selectedId, { content: e.target.value })}
                  />
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <Label>Font Size</Label>
                      <span className="text-xs font-mono">{design.elements.find(e => e.id === selectedId)?.fontSize}px</span>
                    </div>
                    <Slider 
                      min={12} max={120} step={1}
                      value={[design.elements.find(e => e.id === selectedId)?.fontSize || 32]}
                      onValueChange={([val]) => updateElement(selectedId, { fontSize: val })}
                    />
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="layers" className="space-y-2 pt-4">
              {sortedElements.reverse().map((el) => (
                <div key={el.id} className={`flex items-center justify-between p-2 rounded border ${selectedId === el.id ? 'bg-blue-50 border-blue-200' : 'bg-white'}`}>
                  <span className="text-xs truncate font-medium">{el.content.substring(0, 15)}...</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => updateElement(el.id, { isLocked: !el.isLocked })} aria-label={el.isLocked ? "Unlock element" : "Lock element"}>
                      {el.isLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3 text-slate-400" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => deleteElement(el.id)} aria-label="Delete element">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-200 rounded-xl border-2 border-dashed border-slate-300 relative overflow-hidden">
        <div className="absolute top-4 left-4 flex gap-2">
           <Badge variant="secondary" className="bg-white/80"><Maximize className="w-3 h-3 mr-1" /> {design.width}x{design.height}</Badge>
           <Badge variant="outline" className="border-blue-500 text-blue-600">Production Preview</Badge>
        </div>

        <div 
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseUp={() => setIsDragging(false)}
          onMouseLeave={() => setIsDragging(false)}
          className="shadow-2xl relative overflow-hidden transition-all duration-300"
          style={{
            width: `${design.width}px`,
            height: `${design.height}px`,
            backgroundColor: design.bgColor,
            transform: `scale(${design.template === 'horizontal' ? 0.6 : 0.8})`,
            transformOrigin: 'center'
          }}
        >
          {sortedElements.map((el) => (
            <div
              key={el.id}
              onMouseDown={(e) => handleMouseDown(e, el)}
              className={`absolute cursor-move select-none group border-2 ${selectedId === el.id ? 'border-blue-400 ring-2 ring-blue-400/20' : 'border-transparent hover:border-blue-200'}`}
              style={{
                left: `${el.x}px`,
                top: `${el.y}px`,
                width: `${el.width}px`,
                zIndex: el.zIndex,
              }}
            >
              {el.type === 'text' ? (
                <div style={{ 
                  color: el.color, 
                  fontSize: `${el.fontSize}px`,
                  fontFamily: el.fontFamily,
                  lineHeight: '1.2'
                }}>
                  {el.content}
                </div>
              ) : (
                <img src={el.content} alt="Banner element" className="w-full h-auto" draggable={false} />
              )}
              
              {selectedId === el.id && !el.isLocked && (
                <div className="absolute -top-3 -right-3 bg-blue-600 text-white rounded-full p-1 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                  <Move className="w-3 h-3" />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 flex gap-4">
          <Button 
            className="bg-blue-600 hover:bg-blue-700 shadow-lg px-8 py-6 rounded-full"
            onClick={() => {
              toast({ title: "Success", description: "Design exported for Laundry Larry's Review!" });
              onSave?.(design);
            }}
          >
            <Download className="mr-2" /> Export High-Res Assets
          </Button>
          <Button variant="ghost" onClick={() => setDesign({...design, elements: []})}>
            Clear Canvas
          </Button>
        </div>
      </div>
    </div>
  );
}
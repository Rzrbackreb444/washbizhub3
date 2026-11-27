import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Download, FileSpreadsheet, Users, FileText, ShoppingBag, 
  Mail, Building2, Loader2, Calendar, Check
} from "lucide-react";

interface ExportConfig {
  entityType: string;
  fields: string[];
  format: 'csv' | 'json';
  dateRange?: string;
}

const entityTypes = [
  { 
    value: 'users', 
    label: 'Users', 
    icon: Users,
    fields: ['id', 'email', 'firstName', 'lastName', 'tier', 'createdAt', 'lastActive']
  },
  { 
    value: 'blog_posts', 
    label: 'Blog Posts', 
    icon: FileText,
    fields: ['id', 'title', 'slug', 'status', 'views', 'category', 'createdAt', 'publishedAt']
  },
  { 
    value: 'equipment_listings', 
    label: 'Equipment Listings', 
    icon: Building2,
    fields: ['id', 'title', 'price', 'condition', 'brand', 'location', 'status', 'createdAt']
  },
  { 
    value: 'subscribers', 
    label: 'Newsletter Subscribers', 
    icon: Mail,
    fields: ['id', 'email', 'firstName', 'source', 'status', 'createdAt']
  },
  { 
    value: 'marketplace_listings', 
    label: 'Marketplace Listings', 
    icon: ShoppingBag,
    fields: ['id', 'title', 'type', 'price', 'status', 'views', 'createdAt']
  },
];

export function AdminExportTools() {
  const { toast } = useToast();
  const [selectedEntity, setSelectedEntity] = useState<string>('users');
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [dateRange, setDateRange] = useState<string>('all');

  const currentEntity = entityTypes.find(e => e.value === selectedEntity);

  const exportMutation = useMutation({
    mutationFn: async (config: ExportConfig) => {
      const res = await apiRequest('POST', '/api/admin/export', config);
      const blob = await res.blob();
      const filename = `${config.entityType}_export_${new Date().toISOString().split('T')[0]}.${config.format}`;
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      return { filename };
    },
    onSuccess: ({ filename }) => {
      toast({
        title: "Export Complete",
        description: `Downloaded ${filename}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export data",
        variant: "destructive",
      });
    },
  });

  const handleEntityChange = (value: string) => {
    setSelectedEntity(value);
    const entity = entityTypes.find(e => e.value === value);
    if (entity) {
      setSelectedFields(entity.fields);
    }
  };

  const handleFieldToggle = (field: string) => {
    setSelectedFields(prev => 
      prev.includes(field) 
        ? prev.filter(f => f !== field)
        : [...prev, field]
    );
  };

  const handleSelectAll = () => {
    if (currentEntity) {
      setSelectedFields(
        selectedFields.length === currentEntity.fields.length 
          ? [] 
          : currentEntity.fields
      );
    }
  };

  const handleExport = () => {
    if (selectedFields.length === 0) {
      toast({
        title: "No fields selected",
        description: "Please select at least one field to export",
        variant: "destructive",
      });
      return;
    }

    exportMutation.mutate({
      entityType: selectedEntity,
      fields: selectedFields,
      format,
      dateRange: dateRange !== 'all' ? dateRange : undefined,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5" />
          Export Data
        </CardTitle>
        <CardDescription>Export platform data to CSV or JSON format</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Data Type</Label>
            <Select value={selectedEntity} onValueChange={handleEntityChange}>
              <SelectTrigger data-testid="select-export-entity">
                <SelectValue placeholder="Select data type" />
              </SelectTrigger>
              <SelectContent>
                {entityTypes.map(entity => {
                  const Icon = entity.icon;
                  return (
                    <SelectItem key={entity.value} value={entity.value}>
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4" />
                        {entity.label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Format</Label>
            <Select value={format} onValueChange={(v: 'csv' | 'json') => setFormat(v)}>
              <SelectTrigger data-testid="select-export-format">
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV (Spreadsheet)</SelectItem>
                <SelectItem value="json">JSON (Data)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Date Range</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger data-testid="select-export-date-range">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Select range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="90d">Last 90 Days</SelectItem>
                <SelectItem value="1y">Last Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {currentEntity && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Fields to Export</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleSelectAll}
                data-testid="button-select-all-fields"
              >
                {selectedFields.length === currentEntity.fields.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {currentEntity.fields.map(field => (
                <label
                  key={field}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md border cursor-pointer transition-colors ${
                    selectedFields.includes(field) 
                      ? 'bg-primary/10 border-primary' 
                      : 'bg-muted/30 border-border hover:bg-muted/50'
                  }`}
                >
                  <Checkbox
                    checked={selectedFields.includes(field)}
                    onCheckedChange={() => handleFieldToggle(field)}
                    data-testid={`checkbox-field-${field}`}
                  />
                  <span className="text-sm">{field}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant="outline">{selectedFields.length} fields selected</Badge>
            <Badge variant="outline">{format.toUpperCase()}</Badge>
          </div>
          <Button 
            onClick={handleExport}
            disabled={exportMutation.isPending || selectedFields.length === 0}
            data-testid="button-export-data"
          >
            {exportMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Export {currentEntity?.label}
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

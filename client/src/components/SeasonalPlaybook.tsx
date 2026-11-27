import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getPartsBuyLink } from "@/lib/parts-suppliers";
import {
  seasons,
  getCurrentSeason,
  getSeasonByName,
} from "@/lib/seasonal-maintenance";
import type { SeasonData, MaintenanceTask } from "@/lib/seasonal-maintenance";
import {
  Snowflake,
  Sprout,
  Sun,
  Leaf,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ClipboardList,
} from "lucide-react";

const SEASON_ICONS: Record<string, typeof Snowflake> = {
  Snowflake,
  Sprout,
  Sun,
  Leaf,
};

const SEASON_ACCENTS: Record<string, string> = {
  Winter: "text-white",
  Spring: "text-[#22C55E]",
  Summer: "text-[#C8A661]",
  Fall: "text-[#C8A661]",
};

const PRIORITY_STYLES: Record<string, string> = {
  high: "bg-red-500/20 text-red-400 border-red-500/30",
  medium: "bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30",
  low: "bg-white/10 text-white/50 border-white/10",
};

function getStorageKey(season: string): string {
  const year = new Date().getFullYear();
  return `wbh_seasonal_${season.toLowerCase()}_${year}`;
}

function loadChecked(season: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(getStorageKey(season));
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveChecked(season: string, checked: Record<string, boolean>) {
  try {
    localStorage.setItem(getStorageKey(season), JSON.stringify(checked));
  } catch {}
}

function TaskItem({
  task,
  checked,
  onToggle,
}: {
  task: MaintenanceTask;
  checked: boolean;
  onToggle: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`rounded-lg border transition-colors ${
        checked
          ? "bg-[#22C55E]/5 border-[#22C55E]/20"
          : "bg-white/[0.02] border-white/5"
      }`}
      data-testid={`seasonal-task-${task.id}`}
    >
      <div className="flex items-start gap-3 p-3">
        <button
          onClick={onToggle}
          className="flex-shrink-0 mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors cursor-pointer"
          style={{
            borderColor: checked ? "#22C55E" : "rgba(255,255,255,0.2)",
            backgroundColor: checked ? "#22C55E" : "transparent",
          }}
          data-testid={`checkbox-task-${task.id}`}
        >
          {checked && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p
              className={`text-sm font-medium ${
                checked ? "text-white/40 line-through" : "text-white"
              }`}
            >
              {task.title}
            </p>
            <Badge
              className={`text-xs ${
                PRIORITY_STYLES[task.priority]
              } no-default-active-elevate`}
            >
              {task.priority}
            </Badge>
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="flex items-center gap-1 text-xs text-white/40">
              <Clock className="w-3 h-3" />
              {task.estimatedMinutes}m
            </span>
            <span className="text-xs text-white/30">
              {task.machineTypes.join(", ")}
            </span>
          </div>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex-shrink-0 p-1 text-white/30 hover:text-white/60 cursor-pointer"
          data-testid={`button-expand-${task.id}`}
        >
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>
      {expanded && (
        <div className="px-3 pb-3 pl-11">
          <p className="text-xs text-white/50 leading-relaxed mb-2">
            {task.description}
          </p>
          {task.partsNeeded && task.partsNeeded.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-white/30 uppercase tracking-wider">
                Parts:
              </span>
              {task.partsNeeded.map((part) => {
                const link = getPartsBuyLink(part);
                return (
                  <a
                    key={part}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#C8A661] hover:underline"
                    data-testid={`link-part-${task.id}-${part.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    {part}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SeasonalPlaybook({ compact = false }: { compact?: boolean }) {
  const currentSeason = getCurrentSeason();
  const [selectedSeason, setSelectedSeason] = useState<SeasonData>(currentSeason);
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    loadChecked(currentSeason.season)
  );

  useEffect(() => {
    const loaded = loadChecked(selectedSeason.season);
    setChecked(loaded);
  }, [selectedSeason.season]);

  const handleToggle = useCallback(
    (taskId: string) => {
      setChecked((prev) => {
        const next = { ...prev, [taskId]: !prev[taskId] };
        saveChecked(selectedSeason.season, next);
        return next;
      });
    },
    [selectedSeason.season]
  );

  const handleSeasonChange = (value: string) => {
    const s = getSeasonByName(value);
    if (s) setSelectedSeason(s);
  };

  const totalTasks = selectedSeason.tasks.length;
  const completedTasks = selectedSeason.tasks.filter(
    (t) => checked[t.id]
  ).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const SeasonIcon = SEASON_ICONS[selectedSeason.icon] || ClipboardList;
  const accentClass = SEASON_ACCENTS[selectedSeason.season] || "text-[#C8A661]";
  const isCurrent = selectedSeason.season === currentSeason.season;

  const displayTasks = compact ? selectedSeason.tasks.slice(0, 4) : selectedSeason.tasks;

  return (
    <Card
      className="bg-white/[0.03] border-white/10"
      data-testid="card-seasonal-playbook"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <SeasonIcon className={`w-5 h-5 ${accentClass}`} />
            Seasonal Prep
            {isCurrent && (
              <Badge className="text-xs bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/30 no-default-active-elevate ml-1">
                Current
              </Badge>
            )}
          </CardTitle>
          <Select
            value={selectedSeason.season}
            onValueChange={handleSeasonChange}
          >
            <SelectTrigger
              className="h-8 w-[130px] text-xs bg-white/5 border-white/10"
              data-testid="select-season"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {seasons.map((s) => (
                <SelectItem key={s.season} value={s.season}>
                  {s.season}{" "}
                  {s.season === currentSeason.season ? "(Now)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs text-white/50">
              {completedTasks} of {totalTasks} tasks complete
            </span>
            <span
              className={`text-xs font-bold ${
                progressPercent === 100 ? "text-[#22C55E]" : "text-[#C8A661]"
              }`}
              data-testid="text-seasonal-progress"
            >
              {progressPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${progressPercent}%`,
                backgroundColor:
                  progressPercent === 100 ? "#22C55E" : "#C8A661",
              }}
              data-testid="progress-seasonal"
            />
          </div>
        </div>

        <div className="space-y-2">
          {displayTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              checked={!!checked[task.id]}
              onToggle={() => handleToggle(task.id)}
            />
          ))}
        </div>

        {compact && selectedSeason.tasks.length > 4 && (
          <p className="text-center text-white/30 text-xs mt-3">
            +{selectedSeason.tasks.length - 4} more tasks
          </p>
        )}
      </CardContent>
    </Card>
  );
}

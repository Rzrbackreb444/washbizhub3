import { useState } from "react";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { FileDown, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import washerIconUrl from "@assets/eco_-_2_1773005115657.png";
import type { DiagnosisResult } from "@/data/troubleshooting-flows";

interface PostFixReportProps {
  diagnosis: DiagnosisResult;
  flowTitle?: string;
  stepsCompleted?: number;
  className?: string;
}

export function PostFixReportButton({ diagnosis, flowTitle, stepsCompleted, className }: PostFixReportProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      await generatePostFixPDF({ diagnosis, flowTitle, stepsCompleted });
      toast({
        title: "Report Downloaded",
        description: "Your Post-Fix Report PDF has been saved.",
      });
    } catch (err) {
      console.error("PDF generation failed:", err);
      toast({
        title: "PDF Generation Failed",
        description: "There was a problem generating the report.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={handleGenerate}
      disabled={isGenerating}
      className={className}
      data-testid="button-download-fix-report"
    >
      {isGenerating ? (
        <>
          <Loader2 className="w-4 h-4 mr-1 animate-spin" />
          Generating...
        </>
      ) : (
        <>
          <FileDown className="w-4 h-4 mr-1" />
          Download Fix Report
        </>
      )}
    </Button>
  );
}

async function generatePostFixPDF({
  diagnosis,
  flowTitle,
  stepsCompleted,
}: {
  diagnosis: DiagnosisResult;
  flowTitle?: string;
  stepsCompleted?: number;
}) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const leftMargin = 20;
  const rightMargin = pageWidth - 20;
  const contentWidth = rightMargin - leftMargin;
  let y = 20;

  const NAVY = [10, 22, 40] as const;
  const GOLD = [200, 166, 97] as const;
  const GREEN = [34, 197, 94] as const;
  const GRAY = [120, 120, 120] as const;
  const LIGHT_BG = [245, 245, 250] as const;

  const logo = new Image();
  logo.src = washerIconUrl;
  await new Promise<void>((resolve) => {
    logo.onload = () => resolve();
    logo.onerror = () => resolve();
  });

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 45, "F");

  try {
    doc.addImage(logo, "PNG", leftMargin, 8, 14, 14, undefined, "NONE");
  } catch (_) {}

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("POST-FIX REPORT", leftMargin + 18, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GOLD);
  doc.text("Service Guy AI  |  WashBizHub", leftMargin + 18, 26);

  doc.setFontSize(9);
  doc.setTextColor(200, 200, 210);
  const dateStr = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  doc.text(dateStr, rightMargin, 18, { align: "right" });

  const reportId = `RPT-${Date.now().toString(36).toUpperCase()}`;
  doc.text(`Report #${reportId}`, rightMargin, 26, { align: "right" });

  y = 55;

  if (flowTitle) {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...NAVY);
    doc.text("Troubleshooting Flow:", leftMargin, y);
    doc.setFont("helvetica", "normal");
    doc.text(flowTitle, leftMargin + 50, y);
    y += 8;
  }

  if (stepsCompleted) {
    doc.setFontSize(10);
    doc.setTextColor(...GRAY);
    doc.text(`Steps completed: ${stepsCompleted}`, leftMargin, y);
    y += 10;
  }

  drawSectionHeader(doc, "DIAGNOSIS SUMMARY", leftMargin, y, contentWidth, GOLD);
  y += 12;

  doc.setFillColor(34, 197, 94, 15);
  doc.setDrawColor(...GREEN);
  doc.roundedRect(leftMargin, y - 4, contentWidth, 18, 2, 2, "FD");
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...GREEN);
  doc.text(diagnosis.summary, leftMargin + 5, y + 4);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...GRAY);
  doc.text("Diagnosis Complete", leftMargin + 5, y + 11);
  y += 22;

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...NAVY);
  doc.text("Issue Details:", leftMargin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(50, 50, 50);
  const issueLines = doc.splitTextToSize(diagnosis.issue, contentWidth - 5);
  doc.text(issueLines, leftMargin, y);
  y += issueLines.length * 5 + 6;

  drawSectionHeader(doc, "REPAIR METRICS", leftMargin, y, contentWidth, GOLD);
  y += 12;

  const metricBoxWidth = (contentWidth - 10) / 3;
  const metrics = [
    { label: "Repair Time", value: diagnosis.estimatedRepairTime },
    { label: "Difficulty", value: `${diagnosis.difficulty}/5` },
    { label: "Manufacturer", value: diagnosis.manufacturer || "General" },
  ];

  metrics.forEach((metric, i) => {
    const x = leftMargin + i * (metricBoxWidth + 5);
    doc.setFillColor(...LIGHT_BG);
    doc.roundedRect(x, y, metricBoxWidth, 18, 2, 2, "F");
    doc.setFontSize(8);
    doc.setTextColor(...GRAY);
    doc.text(metric.label, x + metricBoxWidth / 2, y + 6, { align: "center" });
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...NAVY);
    doc.text(metric.value, x + metricBoxWidth / 2, y + 14, { align: "center" });
    doc.setFont("helvetica", "normal");
  });
  y += 26;

  if (diagnosis.successRate || diagnosis.reportCount) {
    drawSectionHeader(doc, "COMMUNITY INTELLIGENCE", leftMargin, y, contentWidth, GOLD);
    y += 12;

    const statBoxWidth = (contentWidth - 5) / 2;
    if (diagnosis.successRate) {
      doc.setFillColor(...LIGHT_BG);
      doc.roundedRect(leftMargin, y, statBoxWidth, 18, 2, 2, "F");
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text("Community Fix Rate", leftMargin + statBoxWidth / 2, y + 6, { align: "center" });
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...GREEN);
      doc.text(`${diagnosis.successRate}%`, leftMargin + statBoxWidth / 2, y + 14, { align: "center" });
      doc.setFont("helvetica", "normal");
    }

    if (diagnosis.reportCount) {
      const x2 = leftMargin + statBoxWidth + 5;
      doc.setFillColor(...LIGHT_BG);
      doc.roundedRect(x2, y, statBoxWidth, 18, 2, 2, "F");
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text("Verified Reports", x2 + statBoxWidth / 2, y + 6, { align: "center" });
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...NAVY);
      doc.text(diagnosis.reportCount.toLocaleString(), x2 + statBoxWidth / 2, y + 14, { align: "center" });
      doc.setFont("helvetica", "normal");
    }
    y += 26;
  }

  if (diagnosis.recommendedParts.length > 0) {
    drawSectionHeader(doc, "RECOMMENDED PARTS", leftMargin, y, contentWidth, GOLD);
    y += 12;

    diagnosis.recommendedParts.forEach((part, idx) => {
      doc.setFillColor(...LIGHT_BG);
      doc.roundedRect(leftMargin, y - 3, contentWidth, 8, 1, 1, "F");
      doc.setFontSize(9);
      doc.setTextColor(...NAVY);
      doc.setFont("helvetica", "normal");
      doc.text(`${idx + 1}.  ${part}`, leftMargin + 4, y + 2);
      y += 10;
    });

    if (diagnosis.partsLinks && diagnosis.partsLinks.length > 0) {
      y += 2;
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text("Order Links:", leftMargin, y);
      y += 5;
      diagnosis.partsLinks.forEach((link) => {
        doc.setTextColor(0, 80, 180);
        const linkText = link.partNumber
          ? `${link.name} #${link.partNumber} — ${link.source}`
          : `${link.name} — ${link.source}`;
        doc.textWithLink(linkText, leftMargin + 4, y, { url: link.url });
        y += 5;
      });
    }
    y += 4;
  }

  drawSectionHeader(doc, "RECOMMENDATIONS", leftMargin, y, contentWidth, GOLD);
  y += 12;

  const recommendations = [
    "Verify repair holds after running 2-3 full test cycles",
    "Document any additional issues found during inspection",
    "Schedule preventive maintenance within 30 days",
    "Update maintenance log with parts replaced and labor time",
  ];

  doc.setFontSize(9);
  doc.setTextColor(50, 50, 50);
  recommendations.forEach((rec) => {
    doc.setFont("helvetica", "normal");
    doc.text(`\u2022  ${rec}`, leftMargin + 2, y);
    y += 6;
  });
  y += 4;

  if (diagnosis.estimatedRepairTime) {
    drawSectionHeader(doc, "COST SAVINGS ESTIMATE", leftMargin, y, contentWidth, GOLD);
    y += 12;

    const avgHourlyRevenue = 35;
    const timeMatch = diagnosis.estimatedRepairTime.match(/(\d+)/);
    const repairMinutes = timeMatch ? parseInt(timeMatch[1]) : 60;
    const downtimeHoursAvoided = Math.max(8 - repairMinutes / 60, 2);
    const estimatedSavings = Math.round(downtimeHoursAvoided * avgHourlyRevenue);

    doc.setFillColor(...LIGHT_BG);
    doc.roundedRect(leftMargin, y - 3, contentWidth, 20, 2, 2, "F");
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    doc.text("Estimated downtime avoided vs. waiting for service call:", leftMargin + 5, y + 3);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...GREEN);
    doc.text(
      `~${downtimeHoursAvoided.toFixed(1)} hours  |  ~$${estimatedSavings} revenue preserved`,
      leftMargin + 5,
      y + 13,
    );
    doc.setFont("helvetica", "normal");
    y += 26;
  }

  const footerY = doc.internal.pageSize.getHeight() - 15;
  doc.setDrawColor(...GOLD);
  doc.setLineWidth(0.5);
  doc.line(leftMargin, footerY - 5, rightMargin, footerY - 5);

  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.text("Generated by Service Guy AI  |  WashBizHub.com", leftMargin, footerY);
  doc.text(`Report #${reportId}`, rightMargin, footerY, { align: "right" });

  const filename = `PostFixReport_${reportId}.pdf`;
  doc.save(filename);
}

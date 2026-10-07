import React, { useState } from "react";
import { 
  X, 
  Download, 
  FileCode, 
  Printer, 
  Check, 
  ShieldCheck, 
  ExternalLink,
  FileText,
  Sparkles
} from "lucide-react";
import { Decision } from "../types";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  decisions: Decision[];
  userName?: string;
}

export const ExportModal: React.FC<ExportModalProps> = ({ 
  isOpen, 
  onClose, 
  decisions, 
  userName = "Council Traveler" 
}) => {
  const [jsonCopied, setJsonCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  // 1. Download JSON File
  const handleDownloadJSON = () => {
    setIsExporting(true);
    const exportData = {
      app: "Council Decision Support System",
      version: "1.0.0",
      exported_at: new Date().toISOString(),
      user: userName,
      record_count: decisions.length,
      decisions: decisions.map(d => ({
        id: d.id,
        date: d.created_at,
        category: d.category,
        dilemma: d.question,
        certainty_score: d.confidence,
        final_verdict: d.final_verdict,
        perspectives: d.perspectives,
        caution_advisory: d.caution_note,
        user_feedback: d.feedback,
        grounding_sources: d.grounding_sources
      }))
    };

    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(exportData, null, 2)
    )}`;
    
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    const dateStamp = new Date().toISOString().split("T")[0];
    downloadAnchor.setAttribute("download", `council-decision-archives-${dateStamp}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setTimeout(() => {
      setIsExporting(false);
    }, 600);
  };

  // 2. Formatted Printable PDF Export
  const handlePrintPDF = () => {
    // Generate clean, dedicated print document
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please enable popups to generate the printable PDF report.");
      return;
    }

    const dateStamp = new Date().toLocaleDateString("en-US", { 
      year: "numeric", 
      month: "long", 
      day: "numeric" 
    });

    const decisionsHtml = decisions.map((d, index) => {
      const formattedDate = new Date(d.created_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });

      const perspectivesList = d.perspectives.map(p => `
        <div style="margin-bottom: 12px; padding: 10px 14px; background: #f8fafc; border-left: 3px solid #0f172a; border-radius: 4px;">
          <div style="font-weight: 700; font-size: 13px; color: #0f172a; margin-bottom: 4px;">${p.name.toUpperCase()} COUNSEL</div>
          <div style="font-size: 12px; color: #334155; line-height: 1.5; margin-bottom: 4px;"><strong>Assessment:</strong> ${p.summary}</div>
          <div style="font-size: 12px; color: #1e293b; line-height: 1.5; margin-bottom: 2px;"><strong>Action Recommendation:</strong> ${p.advice}</div>
          <div style="font-size: 11px; color: #64748b; font-style: italic;"><strong>Identified Risk:</strong> ${p.risk}</div>
        </div>
      `).join("");

      return `
        <div style="margin-bottom: 28px; padding-bottom: 24px; border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
          <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px;">
            <span style="font-size: 12px; font-family: monospace; color: #64748b;">RECORD #${index + 1} • ${formattedDate}</span>
            <span style="font-size: 11px; font-weight: 600; padding: 2px 8px; background: #e2e8f0; border-radius: 4px; color: #1e293b;">${d.category}</span>
          </div>

          <h3 style="font-size: 16px; color: #0f172a; margin: 0 0 12px 0; font-family: Georgia, serif; line-height: 1.4;">
            "${d.question}"
          </h3>

          <div style="margin-bottom: 16px; padding: 14px; background: #f1f5f9; border-radius: 6px; border-left: 4px solid #b45309;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <strong style="font-size: 12px; font-family: monospace; color: #b45309;">COUNCIL SYNTHESIZED VERDICT</strong>
              <span style="font-size: 11px; font-weight: 600; color: #0f172a;">Certainty Score: ${Math.round((d.confidence || 0.5) * 100)}%</span>
            </div>
            <p style="margin: 0; font-size: 13px; color: #1e293b; line-height: 1.6; font-family: Georgia, serif;">
              ${d.final_verdict}
            </p>
          </div>

          ${d.caution_note ? `
            <div style="margin-bottom: 14px; padding: 10px; background: #fff1f2; border-left: 3px solid #e11d48; border-radius: 4px; font-size: 11px; color: #9f1239;">
              <strong>Advisory:</strong> ${d.caution_note}
            </div>
          ` : ""}

          <div style="margin-top: 10px;">
            <div style="font-size: 11px; font-family: monospace; color: #64748b; margin-bottom: 8px; text-transform: uppercase;">
              Deliberation Perspectives
            </div>
            ${perspectivesList}
          </div>

          ${d.feedback ? `
            <div style="margin-top: 10px; font-size: 11px; color: #475569;">
              <strong>User Feedback:</strong> ${d.feedback.helpful ? "Marked as Helpful" : "Marked as Unhelpful"}
              ${d.feedback.comment ? ` — <em>"${d.feedback.comment}"</em>` : ""}
            </div>
          ` : ""}
        </div>
      `;
    }).join("");

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Council Decision Support - Official Archive Report</title>
        <style>
          @page {
            margin: 20mm;
            size: A4 portrait;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            line-height: 1.5;
            background: #fff;
            margin: 0;
            padding: 24px;
          }
          .header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 16px;
            margin-bottom: 24px;
          }
          .title {
            font-family: Georgia, serif;
            font-size: 26px;
            font-weight: bold;
            margin: 0 0 4px 0;
            color: #0f172a;
          }
          .subtitle {
            font-size: 13px;
            color: #64748b;
            margin: 0;
          }
          .meta-box {
            display: flex;
            justify-content: space-between;
            margin-top: 12px;
            font-size: 11px;
            font-family: monospace;
            color: #475569;
          }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="no-print" style="margin-bottom: 20px; padding: 12px 16px; background: #f1f5f9; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
          <span style="font-size: 13px; color: #334155;">Ready to print or save as PDF. Click the button to launch the system print dialog:</span>
          <button onclick="window.print()" style="background: #0f172a; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 600; cursor: pointer;">
            Print / Save as PDF
          </button>
        </div>

        <div class="header">
          <h1 class="title">COUNCIL DECISION ARCHIVES</h1>
          <p class="subtitle">Private Consultation Dossier & Strategic Blindspot Audits</p>
          <div class="meta-box">
            <span>CLIENT: ${userName}</span>
            <span>TOTAL ARCHIVES: ${decisions.length} RECORDS</span>
            <span>EXPORT DATE: ${dateStamp}</span>
          </div>
        </div>

        <div>
          ${decisionsHtml}
        </div>

        <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center; font-size: 10px; color: #94a3b8; font-family: monospace;">
          CONFIDENTIAL & PROPRIETARY • GENERATED VIA COUNCIL PRIVATE DECISION SUPPORT SYSTEM
        </div>

        <script>
          // Automatically prompt print dialog when document loads
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(fullHtml);
    printWindow.document.close();
  };

  return (
    <div 
      id="export-modal-backdrop" 
      className="fixed inset-0 z-50 bg-forest-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div 
        id="export-modal-content"
        className="w-full max-w-sm bg-charcoal-950 border border-forest-800/60 rounded-3xl p-5 shadow-2xl relative text-warm-sand animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button 
          id="export-modal-close"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-muted-sand/60 hover:text-warm-gold hover:bg-forest-900/30 rounded-full transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-xl bg-warm-gold/15 border border-warm-gold/30 flex items-center justify-center text-warm-gold">
            <Download className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif-heading text-lg text-warm-gold font-semibold leading-snug">
              Export Archive
            </h3>
            <span className="text-[10px] font-mono text-muted-sand/60">
              {decisions.length} consultations ready
            </span>
          </div>
        </div>

        <p className="text-xs text-muted-sand mb-5 font-light leading-relaxed">
          Preserve your private records. Choose your preferred format to save your decision briefs locally or print a clean summary.
        </p>

        {/* Export Options */}
        <div className="space-y-3 mb-6">
          {/* Option 1: JSON File Download */}
          <button
            id="export-json-btn"
            onClick={handleDownloadJSON}
            disabled={decisions.length === 0}
            className="w-full bg-forest-900/20 hover:bg-forest-900/40 border border-forest-800/50 hover:border-warm-gold/40 rounded-2xl p-3.5 text-left transition-all group flex items-start justify-between"
          >
            <div className="flex gap-3 items-start">
              <div className="p-2 rounded-xl bg-forest-900/40 border border-forest-800/40 text-warm-gold shrink-0 mt-0.5">
                <FileCode className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-warm-sand block group-hover:text-warm-gold transition-colors">
                  Download JSON File
                </span>
                <span className="text-[11px] text-muted-sand/60 leading-snug block mt-0.5">
                  Raw structured archive including verdicts, perspectives, and metrics.
                </span>
              </div>
            </div>
            <Download className="w-4 h-4 text-muted-sand/40 group-hover:text-warm-gold shrink-0 mt-1 transition-colors" />
          </button>

          {/* Option 2: Formatted Printable PDF Export */}
          <button
            id="export-pdf-btn"
            onClick={handlePrintPDF}
            disabled={decisions.length === 0}
            className="w-full bg-forest-900/20 hover:bg-forest-900/40 border border-forest-800/50 hover:border-warm-gold/40 rounded-2xl p-3.5 text-left transition-all group flex items-start justify-between"
          >
            <div className="flex gap-3 items-start">
              <div className="p-2 rounded-xl bg-forest-900/40 border border-forest-800/40 text-emerald-400 shrink-0 mt-0.5">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold text-warm-sand block group-hover:text-warm-gold transition-colors">
                  Print or Save as PDF
                </span>
                <span className="text-[11px] text-muted-sand/60 leading-snug block mt-0.5">
                  Generate an official, cleanly formatted dossier ready for print or PDF.
                </span>
              </div>
            </div>
            <ExternalLink className="w-4 h-4 text-muted-sand/40 group-hover:text-warm-gold shrink-0 mt-1 transition-colors" />
          </button>
        </div>

        {/* Security & Data Ownership Note */}
        <div className="bg-forest-900/10 border border-forest-900/40 rounded-xl p-3 flex items-center gap-2.5 text-[10px] text-muted-sand/70 mb-4">
          <ShieldCheck className="w-4 h-4 text-warm-gold/80 shrink-0" />
          <span>Complete client sovereignty. Your exported files are generated client-side without third-party tracking.</span>
        </div>

        {/* Close Button */}
        <button
          id="export-modal-done"
          onClick={onClose}
          className="w-full bg-forest-900/30 hover:bg-forest-900/50 border border-forest-800/40 text-xs text-warm-sand py-2 rounded-xl transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
};

import React, { useState } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  ArrowLeft, 
  TrendingUp, 
  PieChart as PieIcon, 
  BarChart3, 
  Calendar, 
  CheckCircle2, 
  Sparkles,
  Layers,
  Download
} from "lucide-react";
import { Decision } from "../types";

interface VisualSummaryProps {
  decisions: Decision[];
  onBack: () => void;
  onOpenExport: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Career: "#D4AF37",      // warm-gold
  Money: "#10B981",       // emerald
  Relationship: "#EC4899", // rose/pink
  Personal: "#6366F1",    // indigo
  Life: "#38BDF8",        // sky
  Study: "#F59E0B",       // amber
  Other: "#9CA3AF"        // gray
};

const DEFAULT_COLOR = "#D4AF37";

export const VisualSummary: React.FC<VisualSummaryProps> = ({ decisions, onBack, onOpenExport }) => {
  const [chartType, setChartType] = useState<"category" | "trend">("category");

  // Metric 1: Total decisions
  const totalDecisions = decisions.length;

  // Metric 2: Average confidence
  const avgConfidence = totalDecisions > 0 
    ? Math.round((decisions.reduce((acc, d) => acc + (d.confidence || 0.5), 0) / totalDecisions) * 100)
    : 0;

  // Metric 3: Feedback satisfaction rate
  const decisionsWithFeedback = decisions.filter(d => d.feedback && d.feedback.helpful !== null);
  const helpfulCount = decisionsWithFeedback.filter(d => d.feedback?.helpful === true).length;
  const helpfulRate = decisionsWithFeedback.length > 0 
    ? Math.round((helpfulCount / decisionsWithFeedback.length) * 100) 
    : 100;

  // Category Frequency Data
  const categoryCountMap: Record<string, number> = {};
  decisions.forEach(d => {
    const cat = d.category || "General";
    categoryCountMap[cat] = (categoryCountMap[cat] || 0) + 1;
  });

  const categoryData = Object.entries(categoryCountMap).map(([name, count]) => ({
    name,
    count,
    percentage: totalDecisions > 0 ? Math.round((count / totalDecisions) * 100) : 0,
    color: CATEGORY_COLORS[name] || DEFAULT_COLOR
  })).sort((a, b) => b.count - a.count);

  const topCategory = categoryData.length > 0 ? categoryData[0].name : "None";

  // Trend Data over Time (Confidence & Sentiment)
  const sortedDecisions = [...decisions].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  const trendData = sortedDecisions.map((d, index) => {
    const dateObj = new Date(d.created_at);
    const dateLabel = isNaN(dateObj.getTime())
      ? `#${index + 1}`
      : dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    
    return {
      index: index + 1,
      date: dateLabel,
      confidence: Math.round((d.confidence || 0.5) * 100),
      category: d.category,
      question: d.question.length > 35 ? d.question.substring(0, 35) + "..." : d.question,
    };
  });

  return (
    <div id="visual-summary-container" className="flex-grow flex flex-col justify-between py-2 text-warm-sand">
      <div>
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button 
              id="summary-back-btn"
              onClick={onBack}
              className="p-1 hover:text-warm-gold transition-colors"
              title="Return to chambers"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-serif-heading text-xl text-warm-gold font-semibold">
              Visual Insights
            </h3>
          </div>

          <button
            id="summary-export-btn"
            onClick={onOpenExport}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-forest-900/40 border border-forest-800/40 hover:border-warm-gold/40 rounded-lg text-[10px] font-mono text-warm-sand/90 transition-colors"
          >
            <Download className="w-3 h-3 text-warm-gold" />
            <span>EXPORT</span>
          </button>
        </div>

        <p className="text-xs text-muted-sand mb-4 font-light">
          Patterns, category frequency, and Council certainty trajectory over your consultation history.
        </p>

        {/* Top KPI Metrics Row */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <div className="bg-forest-900/20 border border-forest-800/30 rounded-xl p-2.5 text-center">
            <div className="text-[10px] text-muted-sand/70 uppercase font-mono tracking-wider mb-1">
              Consults
            </div>
            <div className="text-base font-semibold text-warm-sand">
              {totalDecisions}
            </div>
          </div>

          <div className="bg-forest-900/20 border border-forest-800/30 rounded-xl p-2.5 text-center">
            <div className="text-[10px] text-muted-sand/70 uppercase font-mono tracking-wider mb-1">
              Top Focus
            </div>
            <div className="text-base font-semibold text-warm-gold truncate">
              {topCategory}
            </div>
          </div>

          <div className="bg-forest-900/20 border border-forest-800/30 rounded-xl p-2.5 text-center">
            <div className="text-[10px] text-muted-sand/70 uppercase font-mono tracking-wider mb-1">
              Certainty
            </div>
            <div className="text-base font-semibold text-emerald-400">
              {avgConfidence}%
            </div>
          </div>
        </div>

        {/* Tab Toggle: Category Frequency vs. Confidence Trend */}
        <div className="flex bg-forest-900/30 p-1 rounded-xl border border-forest-800/40 mb-4">
          <button
            id="tab-category-frequency"
            onClick={() => setChartType("category")}
            className={`flex-1 py-1.5 text-[11px] font-mono font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              chartType === "category"
                ? "bg-warm-gold text-forest-950 shadow-sm"
                : "text-muted-sand hover:text-warm-sand"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>CATEGORY FREQUENCY</span>
          </button>
          
          <button
            id="tab-confidence-trend"
            onClick={() => setChartType("trend")}
            className={`flex-1 py-1.5 text-[11px] font-mono font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              chartType === "trend"
                ? "bg-warm-gold text-forest-950 shadow-sm"
                : "text-muted-sand hover:text-warm-sand"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>CERTAINTY TREND</span>
          </button>
        </div>

        {/* Chart View Content */}
        {totalDecisions === 0 ? (
          <div className="text-center py-16 text-muted-sand/40 border border-dashed border-forest-900/30 rounded-2xl">
            <Layers className="w-8 h-8 mx-auto mb-2 opacity-50 text-warm-gold" />
            <p className="text-xs">No consultation records to synthesize yet.</p>
            <p className="text-[10px] text-muted-sand/50 mt-1">Submit your first dilemma to see analytical trends.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {chartType === "category" ? (
              <>
                {/* Recharts Horizontal Bar Chart */}
                <div className="bg-charcoal-900/80 border border-forest-800/40 rounded-2xl p-3.5 shadow-inner">
                  <div className="text-[11px] font-mono text-muted-sand/70 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Decisions by Category</span>
                    <span className="text-warm-gold">{categoryData.length} active topics</span>
                  </div>

                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryData}
                        layout="vertical"
                        margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
                      >
                        <XAxis type="number" allowDecimals={false} hide />
                        <YAxis 
                          type="category" 
                          dataKey="name" 
                          tick={{ fill: "#A8A29E", fontSize: 11 }}
                          width={80}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: "#18181B", 
                            borderColor: "#3F3F46", 
                            borderRadius: "8px", 
                            fontSize: "11px",
                            color: "#E7E5E4" 
                          }}
                          formatter={(value: any) => [`${value} decisions`, "Volume"]}
                        />
                        <Bar 
                          dataKey="count" 
                          radius={[0, 6, 6, 0]}
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Detailed Category Legend Breakdown */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-muted-sand/50 uppercase tracking-wider px-1">
                    Distribution Breakdown
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {categoryData.map((item) => (
                      <div 
                        key={item.name}
                        className="bg-forest-900/10 border border-forest-900/40 rounded-xl p-2.5 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span 
                            className="w-2.5 h-2.5 rounded-full shrink-0" 
                            style={{ backgroundColor: item.color }} 
                          />
                          <span className="text-xs text-warm-sand/90 font-medium">{item.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs text-warm-gold font-semibold font-mono">{item.count}</span>
                          <span className="text-[10px] text-muted-sand/50 font-mono ml-1">({item.percentage}%)</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Recharts Certainty / Confidence Trajectory AreaChart */}
                <div className="bg-charcoal-900/80 border border-forest-800/40 rounded-2xl p-3.5 shadow-inner">
                  <div className="text-[11px] font-mono text-muted-sand/70 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Council Certainty Score (%)</span>
                    <span className="text-emerald-400">Avg {avgConfidence}%</span>
                  </div>

                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart 
                        data={trendData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="confidenceGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.4}/>
                            <stop offset="95%" stopColor="#D4AF37" stopOpacity={0.0}/>
                          </linearGradient>
                        </defs>
                        <XAxis 
                          dataKey="date" 
                          tick={{ fill: "#A8A29E", fontSize: 10 }}
                          axisLine={{ stroke: "#27272A" }}
                          tickLine={false}
                        />
                        <YAxis 
                          domain={[0, 100]}
                          tick={{ fill: "#A8A29E", fontSize: 10 }}
                          axisLine={{ stroke: "#27272A" }}
                          tickLine={false}
                          ticks={[0, 25, 50, 75, 100]}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: "#18181B", 
                            borderColor: "#3F3F46", 
                            borderRadius: "8px", 
                            fontSize: "11px",
                            color: "#E7E5E4" 
                          }}
                          formatter={(value: any) => [`${value}% Certainty`, "Verdict Clarity"]}
                          labelFormatter={(label: any) => `Consult Date: ${label}`}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="confidence" 
                          stroke="#D4AF37" 
                          strokeWidth={2}
                          fillOpacity={1} 
                          fill="url(#confidenceGradient)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chronological Recent Consults List with Confidence Indicator */}
                <div className="space-y-2">
                  <div className="text-[10px] font-mono text-muted-sand/50 uppercase tracking-wider px-1">
                    Chronological Trajectory
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {trendData.slice().reverse().map((item) => (
                      <div 
                        key={item.index}
                        className="bg-forest-900/10 border border-forest-900/30 rounded-xl px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <div className="truncate pr-2 max-w-[200px]">
                          <span className="text-muted-sand/60 font-mono text-[10px] mr-1.5">#{item.index}</span>
                          <span className="text-warm-sand">{item.question}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-muted-sand/50 font-mono">{item.date}</span>
                          <span className="text-[11px] font-mono font-semibold text-warm-gold bg-forest-900/30 px-1.5 py-0.5 rounded border border-forest-800/30">
                            {item.confidence}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-forest-900/30 flex justify-between gap-3">
        <button 
          id="summary-return-btn"
          onClick={onBack}
          className="flex-1 bg-forest-900/30 border border-forest-800/40 text-xs text-warm-sand py-2 rounded-xl hover:border-warm-gold/40 transition-colors"
        >
          Return to Chambers
        </button>

        <button 
          id="summary-download-report-btn"
          onClick={onOpenExport}
          className="flex-1 bg-warm-gold text-forest-950 text-xs font-semibold py-2 rounded-xl hover:bg-warm-sand transition-all flex items-center justify-center gap-1.5 shadow-sm"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Records</span>
        </button>
      </div>
    </div>
  );
};

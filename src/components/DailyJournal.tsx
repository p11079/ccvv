import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  BookOpen, 
  Plus, 
  Trash2, 
  Sparkles, 
  Smile, 
  Calendar, 
  Check, 
  AlertCircle,
  FileText,
  Clock
} from "lucide-react";
import { JournalNote } from "../types";

interface DailyJournalProps {
  onBack: () => void;
  userId?: string;
}

const MOOD_OPTIONS = [
  { label: "Calm", icon: "🌿", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
  { label: "Reflective", icon: "🌊", color: "text-sky-400 border-sky-500/30 bg-sky-500/10" },
  { label: "Focused", icon: "🧭", color: "text-warm-gold border-warm-gold/30 bg-warm-gold/10" },
  { label: "Restless", icon: "⚡", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  { label: "Grateful", icon: "✨", color: "text-purple-400 border-purple-500/30 bg-purple-500/10" },
];

export const DailyJournal: React.FC<DailyJournalProps> = ({ onBack, userId }) => {
  const [notes, setNotes] = useState<JournalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isComposing, setIsComposing] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedMood, setSelectedMood] = useState("Reflective");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchNotes();
  }, [userId]);

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notes");
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
      }
    } catch (err) {
      console.error("Error fetching notes:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + " Reflection",
          content: content.trim(),
          mood: selectedMood
        })
      });

      if (res.ok) {
        const newNote = await res.json();
        setNotes([newNote, ...notes]);
        setTitle("");
        setContent("");
        setIsComposing(false);
        setStatusMessage("Reflection archived safely in database.");
        setTimeout(() => setStatusMessage(null), 3000);
      } else {
        setStatusMessage("Failed to save note. Please retry.");
      }
    } catch (err) {
      console.error("Error saving note:", err);
      setStatusMessage("Error connecting to database.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!confirm("Permanently delete this journal note from the database?")) {
      return;
    }

    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setNotes(notes.filter(n => n.id !== id));
      }
    } catch (err) {
      console.error("Error deleting note:", err);
    }
  };

  return (
    <div id="daily-journal-screen" className="flex-grow flex flex-col justify-between py-2 text-warm-sand">
      <div>
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button 
              id="journal-back-btn"
              onClick={onBack}
              className="p-1 hover:text-warm-gold transition-colors"
              title="Return to chambers"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-serif-heading text-xl text-warm-gold font-semibold">
              Daily Journal
            </h3>
          </div>

          <button
            id="journal-compose-toggle-btn"
            onClick={() => setIsComposing(!isComposing)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              isComposing 
                ? "bg-forest-900/40 border border-forest-800/50 text-muted-sand"
                : "bg-warm-gold text-forest-950 hover:bg-warm-sand"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isComposing ? "Cancel" : "New Entry"}</span>
          </button>
        </div>

        <p className="text-xs text-muted-sand mb-4 font-light">
          A dedicated sanctuary for daily thoughts and unfiltered reflections, preserved privately in your database.
        </p>

        {statusMessage && (
          <div className="bg-emerald-950/30 border border-emerald-800/40 rounded-xl p-2.5 mb-4 text-xs text-emerald-300 flex items-center gap-2 animate-in fade-in duration-200">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Compose Form */}
        {isComposing && (
          <form 
            id="journal-compose-form"
            onSubmit={handleSaveNote} 
            className="bg-charcoal-900/90 border border-forest-800/50 rounded-2xl p-4 mb-5 shadow-xl space-y-3.5 animate-in fade-in duration-200"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono text-warm-gold tracking-wider uppercase">
                Write Daily Reflection
              </span>
              <span className="text-[10px] font-mono text-muted-sand/50">
                {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            </div>

            {/* Note Title */}
            <div>
              <input
                id="journal-note-title"
                type="text"
                placeholder="Title (e.g. Unwinding after negotiations, Quiet clarity...)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-forest-900/20 border border-forest-800/40 rounded-xl px-3.5 py-2 text-xs text-warm-sand placeholder:text-muted-sand/40 focus:outline-none focus:border-warm-gold/40"
              />
            </div>

            {/* Mood Selector */}
            <div>
              <label className="text-[10px] font-mono text-muted-sand/70 block mb-1.5 uppercase">
                Atmosphere & Mood
              </label>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => setSelectedMood(m.label)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border flex items-center gap-1.5 shrink-0 transition-all ${
                      selectedMood === m.label
                        ? `${m.color} font-semibold ring-1 ring-warm-gold/30`
                        : "bg-forest-900/10 border-forest-900/40 text-muted-sand/70 hover:text-warm-sand"
                    }`}
                  >
                    <span>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Content Textarea */}
            <div>
              <textarea
                id="journal-note-content"
                placeholder="What happened today? What is occupying your subconscious? Write without filter..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full h-28 bg-forest-900/20 border border-forest-800/40 rounded-xl p-3 text-xs text-warm-sand placeholder:text-muted-sand/40 focus:outline-none focus:border-warm-gold/40 resize-none leading-relaxed"
                required
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsComposing(false)}
                className="px-3 py-1.5 text-xs text-muted-sand hover:text-warm-sand transition-colors"
              >
                Dismiss
              </button>

              <button
                id="journal-save-btn"
                type="submit"
                disabled={saving || !content.trim()}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  content.trim() && !saving
                    ? "bg-warm-gold text-forest-950 hover:bg-warm-sand shadow-sm"
                    : "bg-forest-900/30 text-muted-sand/40 cursor-not-allowed"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? "Saving to Database..." : "Save Note"}</span>
              </button>
            </div>
          </form>
        )}

        {/* Existing Notes Timeline */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono text-muted-sand/60 uppercase tracking-wider">
              Archived Entries ({notes.length})
            </span>
          </div>

          {loading ? (
            <div className="text-center py-12 text-muted-sand/40">
              <div className="w-5 h-5 border-2 border-warm-gold border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <span className="text-xs">Loading database records...</span>
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center py-14 text-muted-sand/40 border border-dashed border-forest-900/30 rounded-2xl">
              <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50 text-warm-gold" />
              <p className="text-xs">Your journal is currently blank.</p>
              <p className="text-[10px] text-muted-sand/50 mt-1">Click "New Entry" above to write your first reflection.</p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {notes.map((note) => {
                const moodObj = MOOD_OPTIONS.find(m => m.label === note.mood) || MOOD_OPTIONS[0];
                const noteDate = new Date(note.created_at);
                const formattedDate = isNaN(noteDate.getTime()) 
                  ? "Today" 
                  : noteDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                const formattedTime = isNaN(noteDate.getTime())
                  ? ""
                  : noteDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

                return (
                  <div
                    key={note.id}
                    className="bg-forest-900/15 border border-forest-900/50 hover:border-warm-gold/30 rounded-2xl p-3.5 transition-all group"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-semibold text-warm-sand">
                            {note.title}
                          </h4>
                          {note.mood && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${moodObj.color}`}>
                              {moodObj.icon} {note.mood}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-sand/50 font-mono mt-0.5 block flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" />
                          {formattedDate} {formattedTime && `• ${formattedTime}`}
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-muted-sand/40 hover:text-rose-400 transition-all"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-muted-sand/90 font-light leading-relaxed whitespace-pre-wrap">
                      {note.content}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-forest-900/30">
        <button 
          id="journal-return-chambers-btn"
          onClick={onBack}
          className="w-full bg-forest-900/30 border border-forest-800/40 text-xs text-warm-sand py-2 rounded-xl hover:border-warm-gold/40 transition-colors"
        >
          Return to Consultation Chambers
        </button>
      </div>
    </div>
  );
};

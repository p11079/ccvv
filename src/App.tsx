import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Sparkles, 
  ShieldAlert, 
  Scale, 
  Brain, 
  Compass, 
  History, 
  Settings, 
  Send, 
  ArrowLeft, 
  Check, 
  X, 
  User, 
  Trash2, 
  HelpCircle, 
  LogOut, 
  Heart, 
  Info, 
  Lock, 
  TrendingUp, 
  ChevronRight, 
  ThumbsUp, 
  ThumbsDown,
  PlusCircle,
  FileText,
  Share2,
  Mic,
  MicOff,
  BarChart3,
  BookOpen,
  Download,
  Globe,
  ExternalLink
} from "lucide-react";
import { Decision, UserProfile, AppSettings } from "./types";
import { VisualSummary } from "./components/VisualSummary";
import { ExportModal } from "./components/ExportModal";
import { DailyJournal } from "./components/DailyJournal";
import { EmergencySupportCard } from "./components/EmergencySupportCard";
import { COUNTRY_EMERGENCY_DIRECTORY, SUPPORTED_COUNTRIES, resolveEmergencyHelplines } from "./utils/emergency";
import { 
  AlertTriangle,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Hospital,
  Building2
} from "lucide-react";

export default function App() {
  // Navigation & Screen States
  const [currentScreen, setCurrentScreen] = useState<"landing" | "input" | "thinking" | "result" | "history" | "settings" | "summary" | "journal">("landing");
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  // Data States
  const [user, setUser] = useState<UserProfile | null>(null);
  const [decisionsHistory, setDecisionsHistory] = useState<Decision[]>([]);
  const [currentDecision, setCurrentDecision] = useState<Decision | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    privacy_mode: true,
    theme_color: "deep-forest",
    confirm_on_reset: true,
    notifications_enabled: false
  });

  // UI / Form States
  const [question, setQuestion] = useState("");
  const [loadingStep, setLoadingStep] = useState(0);
  const [historySearch, setHistorySearch] = useState("");
  const [historyCategory, setHistoryCategory] = useState("All");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [isClarifyingInput, setIsClarifyingInput] = useState(false);
  const [clarificationAnswer, setClarificationAnswer] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isListeningClarification, setIsListeningClarification] = useState(false);
  
  // Emergency Jurisdiction & Location States
  const [locationEnabled, setLocationEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem("council_location_enabled");
    if (saved !== null) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return true;
  });

  const [lastAccessedLocation, setLastAccessedLocation] = useState<{
    country: string;
    city: string;
    coords?: { latitude: number; longitude: number } | null;
    timestamp: string;
  }>(() => {
    const saved = localStorage.getItem("council_last_accessed_location");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      country: "India",
      city: "Bangalore",
      coords: { latitude: 12.9716, longitude: 77.5946 },
      timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString()
    };
  });

  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [isEmergencyDirectoryOpen, setIsEmergencyDirectoryOpen] = useState(false);

  // Toggle Location State (Live vs. Last Accessed)
  const handleToggleLocation = async (enabled: boolean) => {
    setLocationEnabled(enabled);
    localStorage.setItem("council_location_enabled", JSON.stringify(enabled));

    if (enabled) {
      detectLocation();
    } else {
      setUserCoords(null);
    }

    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location_enabled: enabled })
      });
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location_enabled: enabled })
      });
    } catch (err) {
      console.error("Error saving location toggle state:", err);
    }
  };

  // Update user profile location (Country & City)
  const handleUpdateUserLocation = async (country: string, city: string) => {
    const updated = user ? { ...user, country, city } : null;
    if (updated) setUser(updated);

    const updatedLast = {
      country,
      city,
      coords: lastAccessedLocation.coords,
      timestamp: new Date().toISOString()
    };
    setLastAccessedLocation(updatedLast);
    localStorage.setItem("council_last_accessed_location", JSON.stringify(updatedLast));

    try {
      await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          country, 
          city,
          last_accessed_country: country,
          last_accessed_city: city,
          last_accessed_timestamp: updatedLast.timestamp
        })
      });
    } catch (err) {
      console.error("Error updating user location:", err);
    }
  };

  // Browser Geolocation auto-detection
  const detectLocation = () => {
    if (!locationEnabled) return;
    setIsDetectingLocation(true);
    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          };
          setUserCoords(coords);
          setIsDetectingLocation(false);

          const updatedLast = {
            country: user?.country || lastAccessedLocation.country || "India",
            city: user?.city || lastAccessedLocation.city || "Bangalore",
            coords,
            timestamp: new Date().toISOString()
          };
          setLastAccessedLocation(updatedLast);
          localStorage.setItem("council_last_accessed_location", JSON.stringify(updatedLast));
        },
        (err) => {
          console.warn("Geolocation denied or unavailable:", err);
          setIsDetectingLocation(false);
        },
        { timeout: 8000 }
      );
    } else {
      setIsDetectingLocation(false);
    }
  };

  // Clean up speech recognition on unmount
  useEffect(() => {
    return () => {
      if ((window as any)._recognitionInstance) {
        try {
          (window as any)._recognitionInstance.stop();
        } catch (e) {}
      }
      if ((window as any)._recognitionInstanceClarification) {
        try {
          (window as any)._recognitionInstanceClarification.stop();
        } catch (e) {}
      }
    };
  }, []);

  const toggleListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMessage("Web Speech API is not supported in this browser. Try Chrome or Safari.");
      return;
    }

    if (isListening) {
      if ((window as any)._recognitionInstance) {
        try {
          (window as any)._recognitionInstance.stop();
        } catch (e) {}
      }
      setIsListening(false);
    } else {
      setErrorMessage(null);
      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";

        rec.onstart = () => {
          setIsListening(true);
        };

        rec.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            setQuestion((prev) => {
              const separator = prev.trim() ? " " : "";
              return prev + separator + finalTranscript;
            });
          }
        };

        rec.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          if (event.error !== "no-speech") {
            setErrorMessage(`Voice input issue: ${event.error}`);
            setIsListening(false);
          }
        };

        rec.onend = () => {
          setIsListening(false);
        };

        (window as any)._recognitionInstance = rec;
        rec.start();
      } catch (err: any) {
        console.error(err);
        setErrorMessage("Could not activate voice input.");
        setIsListening(false);
      }
    }
  };

  const toggleListeningClarification = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorMessage("Web Speech API is not supported in this browser.");
      return;
    }

    if (isListeningClarification) {
      if ((window as any)._recognitionInstanceClarification) {
        try {
          (window as any)._recognitionInstanceClarification.stop();
        } catch (e) {}
      }
      setIsListeningClarification(false);
    } else {
      setErrorMessage(null);
      try {
        const rec = new SpeechRecognition();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = "en-US";

        rec.onstart = () => {
          setIsListeningClarification(true);
        };

        rec.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            setClarificationAnswer((prev) => {
              const separator = prev.trim() ? " " : "";
              return prev + separator + finalTranscript;
            });
          }
        };

        rec.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          if (event.error !== "no-speech") {
            setErrorMessage(`Voice input issue: ${event.error}`);
            setIsListeningClarification(false);
          }
        };

        rec.onend = () => {
          setIsListeningClarification(false);
        };

        (window as any)._recognitionInstanceClarification = rec;
        rec.start();
      } catch (err: any) {
        console.error(err);
        setErrorMessage("Could not activate voice input.");
        setIsListeningClarification(false);
      }
    }
  };

  const handleShare = () => {
    if (!currentDecision) return;

    const perspectivesText = currentDecision.perspectives
      .map(p => `• [${p.name}]\n  Summary: ${p.summary}\n  Advice: ${p.advice}\n  Risk: ${p.risk}`)
      .join("\n\n");

    const textSummary = `🏛️ THE COUNCIL VERDICT\n\n` +
      `Dilemma: "${currentDecision.question}"\n\n` +
      `Category: ${currentDecision.category}\n` +
      `Confidence: ${Math.round(currentDecision.confidence * 100)}%\n\n` +
      `=============================\n` +
      `📜 FINAL VERDICT:\n` +
      `"${currentDecision.final_verdict}"\n` +
      `=============================\n\n` +
      `🔍 WEIGHED PERSPECTIVES:\n\n` +
      `${perspectivesText}\n\n` +
      (currentDecision.caution_note ? `⚠️ ADVISORY:\n${currentDecision.caution_note}\n\n` : "") +
      `Generated by Council - Guided Decision Support`;

    navigator.clipboard.writeText(textSummary)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(err => {
        console.error("Failed to copy text: ", err);
      });
  };
  
  // Custom mock credential for Google Sign-in test
  const [customName, setCustomName] = useState("Bhaskar Dev");
  const [customEmail, setCustomEmail] = useState("bhaskardev.1977@gmail.com");

  // Load User, Decisions, and Settings on mount
  useEffect(() => {
    fetchUser();
    fetchDecisions();
    fetchSettings();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        if (typeof data.user?.location_enabled === "boolean") {
          setLocationEnabled(data.user.location_enabled);
          localStorage.setItem("council_location_enabled", JSON.stringify(data.user.location_enabled));
        }
        if (data.user?.last_accessed_country || data.user?.country) {
          const loadedLast = {
            country: data.user.last_accessed_country || data.user.country || "India",
            city: data.user.last_accessed_city || data.user.city || "Bangalore",
            coords: data.user.last_accessed_coords || { latitude: 12.9716, longitude: 77.5946 },
            timestamp: data.user.last_accessed_timestamp || new Date().toISOString()
          };
          setLastAccessedLocation(loadedLast);
          localStorage.setItem("council_last_accessed_location", JSON.stringify(loadedLast));
        }
        // If already logged in, skip landing screen
        setCurrentScreen("input");
      }
    } catch (e) {
      console.log("No active user session detected.");
    }
  };

  const fetchDecisions = async () => {
    try {
      const res = await fetch("/api/decisions");
      if (res.ok) {
        const data = await res.json();
        setDecisionsHistory(data);
      }
    } catch (e) {
      console.error("Error fetching decisions:", e);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch (e) {
      console.error("Error fetching settings:", e);
    }
  };

  // Google Sign-In Simulation
  const handleGoogleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: "mock_google_id_token",
          mock_sign_in: true,
          name: customName,
          email: customEmail
        })
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        fetchDecisions(); // Fetch pre-seeded history for this user
        setCurrentScreen("input");
      } else {
        setErrorMessage("Authentication failed.");
      }
    } catch (error) {
      setErrorMessage("Could not connect to authentication server.");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      setCurrentScreen("landing");
    } catch (e) {
      console.error("Error signing out:", e);
    }
  };

  // Submit Question to Council
  const handleSubmission = async (e?: React.FormEvent, questionToSubmit?: string) => {
    if (e) e.preventDefault();
    const queryText = questionToSubmit !== undefined ? questionToSubmit : question;
    if (!queryText.trim()) return;

    setErrorMessage(null);
    setCurrentScreen("thinking");
    setLoadingStep(0);
    setFeedbackSubmitted(false);
    setFeedbackComment("");

    // Simulate deliberate thinking cadence with tranquil quotes
    const interval = setInterval(() => {
      setLoadingStep(prev => {
        if (prev < 4) {
          return prev + 1;
        } else {
          clearInterval(interval);
          return prev;
        }
      });
    }, 1800);

    try {
      const effectiveCountry = locationEnabled ? (user?.country || "India") : lastAccessedLocation.country;
      const effectiveCity = locationEnabled ? (user?.city || "Bangalore") : lastAccessedLocation.city;
      const effectiveCoords = locationEnabled ? (userCoords || lastAccessedLocation.coords) : lastAccessedLocation.coords;

      const res = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: queryText,
          country: effectiveCountry,
          city: effectiveCity,
          coords: effectiveCoords || undefined,
          location_enabled: locationEnabled
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Wait at least to show a couple thinking steps
        setTimeout(() => {
          clearInterval(interval);
          setCurrentDecision(data);
          fetchDecisions(); // Refresh historical list
          setCurrentScreen("result");
          const hasClarification = data.clarifying_question && 
                                   data.clarifying_question.trim().toUpperCase() !== "NONE" && 
                                   data.clarifying_question.trim().toUpperCase() !== "NULL";
          if (!hasClarification) {
            setQuestion(""); // clear input only if successfully resolved with verdict
          }
        }, 3600);
      } else {
        const errData = await res.json();
        clearInterval(interval);
        setErrorMessage(errData.error || "Council could not formulate a response.");
        setCurrentScreen("input");
      }
    } catch (err) {
      clearInterval(interval);
      setErrorMessage("Chambers are unreachable. Verify your internet connection and Gemini API Key.");
      setCurrentScreen("input");
    }
  };

  // Submit Helpfulness Feedback
  const handleFeedback = async (helpful: boolean) => {
    if (!currentDecision) return;
    try {
      const res = await fetch(`/api/decisions/${currentDecision.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ helpful, comment: feedbackComment })
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentDecision(data.decision);
        setFeedbackSubmitted(true);
        fetchDecisions();
      }
    } catch (e) {
      console.error("Error submitting feedback:", e);
    }
  };

  const handleDetailedFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDecision || currentDecision.feedback === null) return;
    handleFeedback(currentDecision.feedback.helpful || false);
  };

  // Update Settings
  const handleSettingToggle = async (key: keyof AppSettings) => {
    const updated = { ...settings, [key]: !settings[key] };
    setSettings(updated);
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
      });
    } catch (e) {
      console.error("Error updating settings:", e);
    }
  };

  // Reset/Clear History
  const handleClearHistory = async () => {
    if (settings.confirm_on_reset && !confirm("Are you absolutely sure you want to permanently clear all decision archives? This action is private and irreversible.")) {
      return;
    }
    try {
      const res = await fetch("/api/decisions/clear", { method: "POST" });
      if (res.ok) {
        setDecisionsHistory([]);
        alert("Archives cleared.");
      }
    } catch (e) {
      console.error("Error clearing history:", e);
    }
  };

  // Thinking State Serene Messages
  const thinkingMessages = [
    { title: "Convening the Counselors", subtitle: "Assembling logical, risk, human, and bold advocates..." },
    { title: "Analyzing Logical Coherence", subtitle: "Mapping constraints, factual trade-offs, and logical fallacies..." },
    { title: "Gauging Threat Profiles", subtitle: "Calculating exposure risks, hidden traps, and safety margins..." },
    { title: "Sensing Human Frequencies", subtitle: "Deciphering emotional friction, deep fatigue, and organic desires..." },
    { title: "Formulating Council Verdict", subtitle: "Synthesizing an elegant, unified, supportive path forward..." }
  ];

  // Group decisions by category for filters
  const categories = ["All", "Personal", "Career", "Money", "Relationship", "Life", "Study", "Other"];
  
  const filteredHistory = decisionsHistory.filter(item => {
    const matchesSearch = item.question.toLowerCase().includes(historySearch.toLowerCase()) || 
                          item.final_verdict.toLowerCase().includes(historySearch.toLowerCase());
    const matchesCategory = historyCategory === "All" || item.category === historyCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-forest-950 flex flex-col items-center justify-center p-4 selection:bg-warm-gold selection:text-forest-950">
      
      {/* Visual Benchmark Outer Wrapper with Mobile Simulator Device Frame */}
      <div className="w-full max-w-md bg-charcoal-950 border border-forest-800/60 rounded-[40px] shadow-2xl shadow-forest-950/80 overflow-hidden flex flex-col h-[820px] relative">
        
        {/* Mock Notch/Speaker Bar representing physical device */}
        <div className="absolute top-0 left-0 right-0 h-7 bg-charcoal-950/90 z-50 flex items-center justify-between px-6 text-[10px] text-muted-sand/50 font-mono">
          <span>09:41</span>
          <div className="w-24 h-4 bg-charcoal-900 rounded-b-xl mx-auto border-x border-b border-forest-900/30"></div>
          <div className="flex items-center gap-1.5">
            <span>LTE</span>
            <div className="w-4 h-2 border border-muted-sand/30 rounded-xs bg-muted-sand/40"></div>
          </div>
        </div>

        {/* Dynamic Screen Container */}
        <div className="flex-1 overflow-y-auto pt-8 pb-16 px-5 flex flex-col">
          
          <AnimatePresence mode="wait">
            
            {/* 1. LANDING SCREEN */}
            {currentScreen === "landing" && (
              <motion.div 
                key="landing"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="flex-grow flex flex-col justify-between py-6 text-center"
              >
                <div className="pt-12">
                  <div className="w-14 h-14 rounded-full border-2 border-warm-gold flex items-center justify-center mx-auto mb-8">
                    <div className="w-4 h-4 bg-warm-gold rounded-full"></div>
                  </div>
                  
                  <h1 className="font-serif-heading text-4xl font-semibold text-warm-gold tracking-tight mb-4">
                    Council
                  </h1>
                  
                  <p className="text-muted-sand text-sm font-light max-w-xs mx-auto leading-relaxed px-4">
                    A quiet, private decision-support space to expose blind spots and weigh difficult life choices without judgment.
                  </p>
                </div>

                {/* Simulated Google Authentication Form */}
                <form onSubmit={handleGoogleSignIn} className="bg-forest-900/40 border border-forest-800/40 rounded-2xl p-5 mx-2 text-left mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Lock className="w-3.5 h-3.5 text-warm-gold/70" />
                    <span className="text-[11px] uppercase tracking-wider text-muted-sand font-mono">Simulate Google Account</span>
                  </div>
                  
                  <div className="space-y-3 mb-4">
                    <div>
                      <label className="text-[10px] text-muted-sand/70 block mb-1">Your Name</label>
                      <input 
                        type="text" 
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full bg-charcoal-900 border border-forest-800/40 rounded-lg px-3 py-1.5 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-muted-sand/70 block mb-1">Gmail Address</label>
                      <input 
                        type="email" 
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        className="w-full bg-charcoal-900 border border-forest-800/40 rounded-lg px-3 py-1.5 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-warm-gold text-forest-950 text-xs font-semibold py-2.5 px-4 rounded-xl shadow-lg shadow-forest-950/50 hover:bg-warm-sand transition-all flex items-center justify-center gap-2"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Continue with Google
                  </button>
                </form>

                <div className="px-4 text-[11px] text-muted-sand/50">
                  By stepping inside, you enter a local, encrypted session. Your dilemmas are parsed server-side and never shared.
                </div>
              </motion.div>
            )}

            {/* 2. DECISION INPUT SCREEN */}
            {currentScreen === "input" && (
              <motion.div 
                key="input"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <div>
                  {/* Small private badge header */}
                  <div className="flex items-center justify-between mb-6 pt-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted-sand/60">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>CHAMBERS PRIVATE</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <button
                        type="button"
                        id="header-location-toggle-btn"
                        onClick={() => handleToggleLocation(!locationEnabled)}
                        className={`text-[9px] font-mono px-2 py-1 rounded-full border transition-all flex items-center gap-1 ${
                          locationEnabled 
                            ? "bg-emerald-950/50 border-emerald-700/50 text-emerald-300 hover:bg-emerald-900/50" 
                            : "bg-amber-950/50 border-amber-700/50 text-amber-300 hover:bg-amber-900/50"
                        }`}
                        title={locationEnabled ? "Location is ON (Live GPS). Click to toggle OFF and use last accessed location." : "Location is OFF. Using last accessed location. Click to toggle ON."}
                      >
                        <MapPin className={`w-2.5 h-2.5 ${locationEnabled ? "text-emerald-400" : "text-amber-400"}`} />
                        <span>{locationEnabled ? "Loc: ON (Live)" : "Loc: OFF (Last Saved)"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsEmergencyDirectoryOpen(true)}
                        className="text-[10px] text-rose-300 hover:text-rose-200 flex items-center gap-1.5 font-mono tracking-wider transition-colors px-2.5 py-1 rounded-full bg-rose-950/50 border border-rose-800/50 hover:border-rose-600/60 shadow-sm"
                        title="Access 24/7 Suicide Lifelines, Police & Cybercrime Helplines"
                      >
                        <PhoneCall className="w-3 h-3 text-rose-400 animate-pulse" />
                        <span>24/7 HELPLINES ({user?.country || "India"})</span>
                      </button>
                    </div>
                  </div>

                  <h2 className="font-serif-heading text-2.5xl text-warm-gold mb-3 leading-tight">
                    What is weighing on your mind today?
                  </h2>
                  <p className="text-xs text-muted-sand mb-6 font-light leading-relaxed">
                    Present your dilemma. Be raw, detailed, or simple. The Council will dismantle your cognitive blind spots and advise you.
                  </p>

                  <form onSubmit={handleSubmission} className="space-y-4">
                    <div className="relative">
                      <textarea
                        value={question}
                        onChange={(e) => {
                          setQuestion(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="Should I confront my partner about our unequal expenses, or will it trigger unnecessary friction? Here is the context..."
                        className="w-full h-44 bg-forest-900/20 border border-forest-800/50 rounded-2xl p-4 pb-12 text-sm text-warm-sand placeholder:text-muted-sand/40 focus:outline-none focus:border-warm-gold/50 focus:ring-1 focus:ring-warm-gold/20 resize-none transition-all leading-relaxed"
                        maxLength={1000}
                      />
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`absolute bottom-3 left-4 px-2.5 py-1.5 rounded-lg text-[10px] font-mono tracking-wider flex items-center gap-1.5 transition-all ${
                          isListening
                            ? "bg-red-500/25 border border-red-500/40 text-red-300 animate-pulse font-semibold"
                            : "bg-forest-900/40 border border-forest-800/40 text-muted-sand/80 hover:text-warm-gold hover:border-warm-gold/40"
                        }`}
                        title={isListening ? "Stop voice input" : "Hands-free voice dictation"}
                      >
                        {isListening ? (
                          <>
                            <MicOff className="w-3 h-3 text-red-400" />
                            <span>DICTATING...</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3 h-3 text-warm-gold" />
                            <span>DICTATE VOICE</span>
                          </>
                        )}
                      </button>
                      <div className="absolute bottom-3 right-4 text-[10px] text-muted-sand/40 font-mono">
                        {question.length}/1000
                      </div>
                    </div>

                    {errorMessage && (
                      <div className="bg-rose-950/30 border border-rose-800/40 rounded-xl p-3 text-xs text-rose-300 flex items-start gap-2.5">
                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!question.trim()}
                      className={`w-full py-3.5 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-lg ${
                        question.trim()
                          ? "bg-warm-gold text-forest-950 hover:bg-warm-sand active:scale-98 shadow-warm-gold/10"
                          : "bg-forest-900/20 text-muted-sand/40 border border-forest-800/30 cursor-not-allowed"
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      Consult the Council
                    </button>
                  </form>
                </div>

                <div className="mt-8 border-t border-forest-900/30 pt-4 grid grid-cols-4 gap-1 text-center text-muted-sand/70">
                  <button 
                    id="nav-journal-btn"
                    onClick={() => setCurrentScreen("journal")} 
                    className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:text-warm-gold hover:bg-forest-900/20 transition-all"
                  >
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span className="text-[9px] font-mono tracking-wider uppercase">JOURNAL</span>
                  </button>

                  <button 
                    id="nav-insights-btn"
                    onClick={() => setCurrentScreen("summary")} 
                    className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:text-warm-gold hover:bg-forest-900/20 transition-all"
                  >
                    <BarChart3 className="w-4 h-4 text-warm-gold" />
                    <span className="text-[9px] font-mono tracking-wider uppercase">INSIGHTS</span>
                  </button>

                  <button 
                    id="nav-archives-btn"
                    onClick={() => setCurrentScreen("history")} 
                    className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:text-warm-gold hover:bg-forest-900/20 transition-all"
                  >
                    <History className="w-4 h-4" />
                    <span className="text-[9px] font-mono tracking-wider uppercase">ARCHIVES</span>
                  </button>

                  <button 
                    id="nav-settings-btn"
                    onClick={() => setCurrentScreen("settings")} 
                    className="flex flex-col items-center gap-1.5 py-1.5 rounded-xl hover:text-warm-gold hover:bg-forest-900/20 transition-all"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-[9px] font-mono tracking-wider uppercase">SETTINGS</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* 3. COUNCIL THINKING / LOADING STATE */}
            {currentScreen === "thinking" && (
              <motion.div 
                key="thinking"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="flex-grow flex flex-col justify-center items-center py-12 text-center"
              >
                {/* SERENE ROTATING GLOW */}
                <div className="relative w-28 h-28 mb-10 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border border-forest-800/30 animate-ping opacity-30"></div>
                  <div className="absolute inset-2 rounded-full border-2 border-dashed border-warm-gold/20 animate-spin" style={{ animationDuration: "12s" }}></div>
                  <div className="absolute inset-4 rounded-full bg-forest-900/40 border border-warm-gold/10 flex items-center justify-center shadow-lg">
                    <Sparkles className="w-6 h-6 text-warm-gold animate-pulse" />
                  </div>
                </div>

                <div className="h-28 flex flex-col justify-center max-w-xs mx-auto">
                  <motion.h3 
                    key={`step-title-${loadingStep}`}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="font-serif-heading text-lg text-warm-gold font-medium mb-2"
                  >
                    {thinkingMessages[loadingStep]?.title}
                  </motion.h3>
                  
                  <motion.p 
                    key={`step-sub-${loadingStep}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-xs text-muted-sand/70 leading-relaxed px-4"
                  >
                    {thinkingMessages[loadingStep]?.subtitle}
                  </motion.p>
                </div>


              </motion.div>
            )}

            {/* 4. RESULT SCREEN (WITH 4 PERSPECTIVE CARDS & VERDICT) */}
            {currentScreen === "result" && currentDecision && (
              <motion.div 
                key="result"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <div>
                  {/* Top Bar Navigation */}
                  <div className="flex items-center justify-between mb-5 border-b border-forest-900/30 pb-3">
                    <button 
                      onClick={() => setCurrentScreen("input")} 
                      className="flex items-center gap-1.5 text-xs text-muted-sand hover:text-warm-gold transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>New Dilemma</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleShare}
                        className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono rounded-lg bg-forest-900/40 border border-forest-800/40 text-muted-sand hover:text-warm-gold hover:border-warm-gold/40 transition-all"
                        title="Copy Summary to Clipboard"
                      >
                        <Share2 className="w-3 h-3 text-warm-gold" />
                        <span>{copied ? "Copied!" : "Share"}</span>
                      </button>
                      <span className="text-[10px] font-mono bg-forest-900/40 border border-forest-800/40 text-warm-gold px-2 py-0.5 rounded-full uppercase">
                        {currentDecision.category}
                      </span>
                    </div>
                  </div>

                  {/* Clarifying Question Block (If prompt is vague) */}
                  {currentDecision.clarifying_question &&
                   currentDecision.clarifying_question.trim().toUpperCase() !== "NONE" &&
                   currentDecision.clarifying_question.trim().toUpperCase() !== "NULL" ? (
                    <div className="bg-forest-900/30 border border-warm-gold/25 rounded-2xl p-5 mb-6 text-center shadow-lg relative overflow-hidden">
                      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-warm-gold to-transparent"></div>
                      <HelpCircle className="w-7 h-7 text-warm-gold mx-auto mb-3" />
                      <h4 className="font-serif-heading text-base text-warm-gold mb-2">The Council requests clarity:</h4>
                      <p className="text-xs text-warm-sand/90 italic leading-relaxed mb-4">
                        "{currentDecision.clarifying_question}"
                      </p>
                      
                      <div className="relative mb-2">
                        <textarea
                          placeholder="Provide the missing details, context, or answer the question above..."
                          value={clarificationAnswer}
                          onChange={(e) => setClarificationAnswer(e.target.value)}
                          className="w-full h-28 bg-charcoal-900 border border-forest-800/40 rounded-xl p-3 pb-12 text-xs text-warm-sand placeholder:text-muted-sand/40 focus:outline-none focus:border-warm-gold/50 resize-none"
                        />
                        <button
                          type="button"
                          onClick={toggleListeningClarification}
                          className={`absolute bottom-3 left-3 px-2.5 py-1.5 rounded-lg text-[9px] font-mono tracking-wider flex items-center gap-1.5 transition-all ${
                            isListeningClarification
                              ? "bg-red-500/25 border border-red-500/40 text-red-300 animate-pulse font-semibold"
                              : "bg-forest-900/40 border border-forest-800/40 text-muted-sand/80 hover:text-warm-gold hover:border-warm-gold/40"
                          }`}
                          title={isListeningClarification ? "Stop voice input" : "Hands-free voice dictation"}
                        >
                          {isListeningClarification ? (
                            <>
                              <MicOff className="w-2.5 h-2.5 text-red-400" />
                              <span>DICTATING...</span>
                            </>
                          ) : (
                            <>
                              <Mic className="w-2.5 h-2.5 text-warm-gold" />
                              <span>DICTATE VOICE</span>
                            </>
                          )}
                        </button>
                      </div>
                      
                      <p className="text-[10px] text-muted-sand/60 text-left mb-3 leading-normal">
                        <strong>How this works:</strong> We will append your response to your original dilemma ("{currentDecision.question.substring(0, 60)}...") so the Council has the full picture to formulate a precise verdict.
                      </p>

                      <button
                        onClick={() => {
                          const combined = `Original Dilemma: ${currentDecision.question}\n\nAdditional Clarifying Context: ${clarificationAnswer.trim()}`;
                          setQuestion(combined);
                          setClarificationAnswer("");
                          handleSubmission(undefined, combined);
                        }}
                        disabled={!clarificationAnswer.trim()}
                        className="w-full bg-warm-gold text-forest-950 font-semibold text-[11px] py-2 px-3 rounded-lg transition-all disabled:opacity-40"
                      >
                        Refine Consultation
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Safety Warning & Localized Emergency Helplines Protocol */}
                      {(currentDecision.is_life_risk || currentDecision.emergency_info || currentDecision.caution_note) && (
                        <EmergencySupportCard
                          emergencyInfo={currentDecision.emergency_info}
                          cautionNote={currentDecision.caution_note}
                          userCountry={user?.country || "India"}
                          userCity={user?.city || "Bangalore"}
                          locationEnabled={locationEnabled}
                          lastAccessedLocation={lastAccessedLocation}
                          onToggleLocation={handleToggleLocation}
                          onUpdateLocation={handleUpdateUserLocation}
                          onRequestLiveLocation={detectLocation}
                        />
                      )}

                      {/* Original Question Display */}
                      <div className="mb-6 px-1">
                        <span className="text-[9px] font-mono text-muted-sand/50 tracking-wider uppercase block mb-1">Your Consultation</span>
                        <h3 className="text-sm font-medium text-warm-sand/80 italic leading-relaxed line-clamp-3">
                          "{currentDecision.question}"
                        </h3>
                      </div>

                      {/* SECTION 5: FINAL COUNCIL VERDICT (Visual Crown Jewel) */}
                      <div className="bg-forest-700 border border-forest-800 rounded-[28px] p-6 mb-6 shadow-2xl relative overflow-hidden">
                        {/* Atmospheric Background Element */}
                        <div className="absolute -bottom-20 -right-20 w-44 h-44 bg-warm-gold/10 rounded-full blur-[40px] pointer-events-none"></div>
                        
                        <div className="relative z-10">
                          <div className="flex justify-between items-center mb-4">
                            <span className="text-[12px] font-serif italic text-warm-gold">The Council Verdict</span>
                            <div className="flex gap-1.5">
                              <div className="w-1.5 h-1.5 rounded-full bg-warm-gold"></div>
                              <div className="w-1.5 h-1.5 rounded-full bg-warm-gold opacity-40"></div>
                              <div className="w-1.5 h-1.5 rounded-full bg-warm-gold opacity-10"></div>
                            </div>
                          </div>

                          <p className="font-serif-heading text-lg text-warm-sand leading-relaxed italic mb-5">
                            "{currentDecision.final_verdict}"
                          </p>

                          <div className="border-t border-white/5 pt-4 flex gap-6 items-start">
                            <div className="flex flex-col">
                              <span className="text-[9px] text-muted-sand/50 uppercase tracking-[0.1em] mb-0.5">Confidence</span>
                              <span className="text-sm font-serif text-warm-sand">{Math.round(currentDecision.confidence * 100)}%</span>
                            </div>
                            {currentDecision.caution_note && (
                              <div className="flex flex-col border-l border-white/5 pl-6 flex-1">
                                <span className="text-[9px] text-muted-sand/50 uppercase tracking-[0.1em] mb-0.5">Primary Caution</span>
                                <span className="text-[10px] text-warm-sand/80 leading-normal line-clamp-2">{currentDecision.caution_note}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* SECTION 4: FOUR PERSPECTIVES */}
                      <h4 className="text-[10px] font-mono text-muted-sand/50 tracking-widest uppercase mb-3 px-1">
                        Weighed Perspectives
                      </h4>

                      <div className="space-y-3 mb-6">
                        {currentDecision.perspectives.map((pers) => {
                          // Define dot colors
                          let dotColor = "bg-warm-gold";
                          if (pers.name === "Logic") {
                            dotColor = "bg-blue-400";
                          } else if (pers.name === "Risk") {
                            dotColor = "bg-red-400";
                          } else if (pers.name === "Human") {
                            dotColor = "bg-amber-400";
                          } else if (pers.name === "Growth") {
                            dotColor = "bg-warm-gold"; // sage green
                          }

                          return (
                            <div key={pers.name} className="bg-forest-850 border border-white/5 rounded-2xl p-4 transition-all hover:border-warm-gold/20 flex flex-col">
                              <div className="flex items-center gap-2 mb-3">
                                <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></div>
                                <span className="text-[11px] uppercase tracking-widest text-muted-sand font-bold">
                                  {pers.name}
                                </span>
                              </div>
                              <p className="text-xs leading-relaxed text-warm-sand/80 mb-3.5 italic">
                                {pers.summary}
                              </p>
                              <div className="mt-auto border-t border-white/5 pt-2.5 space-y-1.5 text-[11px]">
                                <div className="text-warm-sand/70">
                                  <strong className="text-warm-gold">Advice:</strong> {pers.advice}
                                </div>
                                <div className="text-muted-sand/50">
                                  <strong className="text-muted-sand/70">Risk:</strong> {pers.risk}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* SECTION 5.5: GROUNDING SOURCES (GOOGLE SEARCH) */}
                      {currentDecision.grounding_sources && currentDecision.grounding_sources.length > 0 && (
                        <div className="bg-forest-900/20 border border-forest-800/40 rounded-2xl p-3.5 mb-6 text-left">
                          <div className="flex items-center gap-1.5 text-[10px] font-mono text-warm-gold mb-2 uppercase tracking-wider">
                            <Globe className="w-3.5 h-3.5 text-warm-gold" />
                            <span>Search Grounding Citations</span>
                          </div>
                          <div className="space-y-1.5">
                            {currentDecision.grounding_sources.map((src, idx) => (
                              <a
                                key={idx}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-1.5 truncate"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate">{src.title || src.uri}</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* SECTION 6: FEEDBACK MODULE */}
                      <div className="border-t border-forest-900/30 pt-5 mb-4 text-center">
                        <p className="text-xs text-muted-sand mb-3">Was this council verdict helpful to you?</p>
                        
                        {!currentDecision.feedback ? (
                          <div className="flex justify-center gap-4">
                            <button 
                              onClick={() => handleFeedback(true)}
                              className="px-4 py-2 rounded-xl bg-forest-900/40 border border-forest-800/40 text-xs text-warm-sand hover:border-warm-gold/40 flex items-center gap-1.5 transition-colors"
                            >
                              <ThumbsUp className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Helpful</span>
                            </button>
                            <button 
                              onClick={() => handleFeedback(false)}
                              className="px-4 py-2 rounded-xl bg-forest-900/40 border border-forest-800/40 text-xs text-warm-sand hover:border-warm-gold/40 flex items-center gap-1.5 transition-colors"
                            >
                              <ThumbsDown className="w-3.5 h-3.5 text-rose-400" />
                              <span>Unhelpful</span>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="inline-flex items-center gap-1.5 text-xs text-warm-gold bg-forest-900/30 border border-forest-800/30 px-3 py-1.5 rounded-xl">
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Feedback Recorded. Thank you.</span>
                            </div>
                            
                            {!feedbackSubmitted ? (
                              <form onSubmit={handleDetailedFeedbackSubmit} className="max-w-sm mx-auto">
                                <textarea
                                  placeholder="Write a private reflection or feedback comment..."
                                  value={feedbackComment}
                                  onChange={(e) => setFeedbackComment(e.target.value)}
                                  className="w-full h-16 bg-charcoal-900 border border-forest-800/40 rounded-xl p-2 text-[11px] text-warm-sand placeholder:text-muted-sand/40 focus:outline-none"
                                />
                                <button 
                                  type="submit"
                                  className="mt-1 bg-warm-gold/95 text-forest-950 font-semibold text-[10px] py-1 px-3 rounded-lg hover:bg-warm-sand"
                                >
                                  Save Comment
                                </button>
                              </form>
                            ) : (
                              feedbackComment && (
                                <p className="text-[11px] text-muted-sand italic px-4">
                                  "{feedbackComment}"
                                </p>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-forest-900/30 flex justify-center">
                  <button 
                    onClick={() => setCurrentScreen("input")}
                    className="bg-forest-900/30 border border-forest-800/40 hover:border-warm-gold/40 text-warm-gold text-xs font-semibold py-2 px-5 rounded-xl transition-all"
                  >
                    Return to chambers
                  </button>
                </div>
              </motion.div>
            )}

            {/* 7. HISTORY / ARCHIVES SCREEN */}
            {currentScreen === "history" && (
              <motion.div 
                key="history"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setCurrentScreen("input")}
                        className="p-1 hover:text-warm-gold transition-colors"
                      >
                        <ArrowLeft className="w-4.5 h-4.5" />
                      </button>
                      <h3 className="font-serif-heading text-xl text-warm-gold font-semibold">
                        Decision Archives
                      </h3>
                    </div>
                    <button
                      onClick={() => setIsExportModalOpen(true)}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-forest-900/40 border border-forest-800/40 hover:border-warm-gold/40 rounded-lg text-[10px] font-mono text-warm-sand/90 transition-colors"
                      title="Export archives to JSON or printable PDF"
                    >
                      <Download className="w-3 h-3 text-warm-gold" />
                      <span>EXPORT</span>
                    </button>
                  </div>

                  <p className="text-xs text-muted-sand mb-4 font-light">
                    Review your consultation records. All decisions are local to this encrypted sandbox container.
                  </p>

                  {/* Search and Filters */}
                  <div className="space-y-3 mb-5">
                    <input
                      type="text"
                      placeholder="Search archives..."
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="w-full bg-forest-900/20 border border-forest-800/40 rounded-xl px-3.5 py-2 text-xs text-warm-sand placeholder:text-muted-sand/40 focus:outline-none focus:border-warm-gold/40"
                    />
                    
                    {/* Horizontal Categories */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
                      {categories.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setHistoryCategory(cat)}
                          className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border shrink-0 transition-all ${
                            historyCategory === cat
                              ? "bg-warm-gold border-warm-gold text-forest-950 font-semibold"
                              : "bg-forest-900/20 border-forest-900/50 text-muted-sand hover:border-muted-sand/30"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Archive List */}
                  <div className="space-y-3 max-h-[440px] overflow-y-auto pr-1">
                    {filteredHistory.length === 0 ? (
                      <div className="text-center py-12 text-muted-sand/40 border border-dashed border-forest-900/30 rounded-2xl">
                        <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <span className="text-xs">No records correspond to this query.</span>
                      </div>
                    ) : (
                      filteredHistory.map(item => (
                        <div 
                          key={item.id}
                          onClick={() => {
                            setCurrentDecision(item);
                            setCurrentScreen("result");
                          }}
                          className="bg-forest-900/10 border border-forest-900/50 rounded-xl p-4 cursor-pointer hover:border-warm-gold/30 transition-all group text-left"
                        >
                          <div className="flex justify-between items-start gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-mono text-warm-gold bg-forest-900/40 px-2 py-0.5 rounded border border-forest-800/30 uppercase">
                                {item.category}
                              </span>
                              {item.is_life_risk && (
                                <span className="text-[9px] font-mono text-rose-300 bg-rose-950/60 border border-rose-800/50 px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <AlertTriangle className="w-2.5 h-2.5 text-rose-400 animate-pulse" />
                                  SAFETY PROTOCOL
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] font-mono text-muted-sand/40">
                              {new Date(item.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          
                          <h4 className="text-xs font-semibold text-warm-sand line-clamp-2 leading-relaxed mb-2 group-hover:text-warm-gold transition-colors">
                            "{item.question}"
                          </h4>
                          
                          <p className="text-[11px] text-muted-sand/80 line-clamp-2 leading-normal italic">
                            {item.final_verdict}
                          </p>

                          {item.feedback && (
                            <div className="mt-2.5 pt-2 border-t border-forest-900/30 flex items-center gap-1.5 text-[10px] text-warm-gold/80">
                              {item.feedback.helpful ? (
                                <ThumbsUp className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <ThumbsDown className="w-3 h-3 text-rose-400" />
                              )}
                              <span>Feedback Logged</span>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-forest-900/30">
                  <button 
                    onClick={() => setCurrentScreen("input")}
                    className="w-full bg-forest-900/30 border border-forest-800/40 text-xs text-warm-sand py-2 rounded-xl hover:border-warm-gold/40"
                  >
                    Back to Consultation
                  </button>
                </div>
              </motion.div>
            )}

            {/* 8. SETTINGS SCREEN */}
            {currentScreen === "settings" && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <div>
                  <div className="flex items-center gap-2 mb-5">
                    <button 
                      onClick={() => setCurrentScreen("input")}
                      className="p-1 hover:text-warm-gold transition-colors"
                    >
                      <ArrowLeft className="w-4.5 h-4.5" />
                    </button>
                    <h3 className="font-serif-heading text-xl text-warm-gold font-semibold">
                      Chambers Settings
                    </h3>
                  </div>

                  {/* Profile Block */}
                  {user && (
                    <div className="bg-forest-900/30 border border-forest-800/40 rounded-2xl p-4 mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img 
                          src={user.avatar_url} 
                          alt="Avatar" 
                          className="w-10 h-10 rounded-full border border-warm-gold/20 bg-charcoal-900"
                        />
                        <div>
                          <h4 className="text-xs font-semibold text-warm-sand">{user.name}</h4>
                          <span className="text-[10px] text-muted-sand/70 block">{user.email}</span>
                        </div>
                      </div>
                      <button 
                        onClick={handleLogout}
                        className="text-muted-sand/50 hover:text-rose-400 transition-colors p-1"
                        title="Sign Out"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Account Location & Safety Jurisdiction Block */}
                  <div className="bg-forest-900/30 border border-forest-800/40 rounded-2xl p-4 mb-6">
                    {/* Location Services Toggle Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-forest-900/40 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-4.5 h-4.5 text-rose-400" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-semibold text-warm-sand">Emergency Location Services</h4>
                            <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full border ${
                              locationEnabled 
                                ? "bg-emerald-950/60 border-emerald-700/50 text-emerald-300"
                                : "bg-amber-950/60 border-amber-700/50 text-amber-300"
                            }`}>
                              {locationEnabled ? "LIVE GPS ACTIVE" : "OFF · USING LAST ACCESSED"}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-sand/70 block mt-0.5">
                            Locates 24/7 suicide lifelines, cybercrime cells, and nearest emergency response units.
                          </span>
                        </div>
                      </div>

                      {/* Toggle Button */}
                      <button 
                        type="button"
                        id="settings-location-toggle-btn"
                        onClick={() => handleToggleLocation(!locationEnabled)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors focus:outline-none shrink-0 ${
                          locationEnabled ? "bg-emerald-500" : "bg-charcoal-900 border border-forest-800"
                        }`}
                        title={locationEnabled ? "Toggle location OFF (will use last accessed location)" : "Toggle location ON (uses live GPS)"}
                      >
                        <div className={`w-5 h-5 rounded-full bg-forest-950 transition-transform flex items-center justify-center ${
                          locationEnabled ? "translate-x-5" : "translate-x-0"
                        }`}>
                          <MapPin className={`w-3 h-3 ${locationEnabled ? "text-emerald-400" : "text-muted-sand/50"}`} />
                        </div>
                      </button>
                    </div>

                    {/* Dynamic Status / Last Accessed Notice */}
                    {locationEnabled ? (
                      <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-xl p-3 mb-3 flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                          <span className="text-emerald-200">
                            Live GPS enabled: Auto-resolving nearest dispatchers & facilities.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={detectLocation}
                          disabled={isDetectingLocation}
                          className="text-[10px] font-mono text-warm-gold hover:text-warm-sand bg-forest-900/70 border border-forest-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                        >
                          <MapPin className="w-3 h-3 text-warm-gold" />
                          <span>{isDetectingLocation ? "Detecting..." : "Detect GPS"}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="bg-amber-950/20 border border-amber-900/40 rounded-xl p-3 mb-3 text-[11px] text-amber-200/90">
                        <div className="flex items-center gap-2 mb-1 text-amber-300 font-semibold text-[11px]">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Location toggle is OFF. Using Last Accessed Location:</span>
                        </div>
                        <p className="text-[10px] text-muted-sand leading-relaxed">
                          Council will suggest emergency services (suicide lifeline, police station, hospital, cybercrime cell) using your last saved location in <strong>{lastAccessedLocation.city}, {lastAccessedLocation.country}</strong>.
                        </p>
                        <div className="mt-2 text-[9px] font-mono text-muted-sand/60 flex items-center justify-between">
                          <span>Last Accessed: {new Date(lastAccessedLocation.timestamp).toLocaleString()}</span>
                          <span className="text-warm-gold/80">Defaulting safely</span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                      <div>
                        <label className="text-[10px] font-mono text-muted-sand/60 uppercase block mb-1">
                          Country Jurisdiction {locationEnabled ? "" : "(Last Accessed)"}
                        </label>
                        <select
                          value={user?.country || "India"}
                          onChange={(e) => handleUpdateUserLocation(e.target.value, user?.city || "Bangalore")}
                          className="w-full bg-charcoal-900 border border-forest-800/50 rounded-xl px-2.5 py-1.5 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
                        >
                          {SUPPORTED_COUNTRIES.map(c => (
                            <option key={c} value={c} className="bg-charcoal-900 text-warm-sand">{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-mono text-muted-sand/60 uppercase block mb-1">
                          City / Municipality {locationEnabled ? "" : "(Last Accessed)"}
                        </label>
                        <input
                          type="text"
                          value={user?.city || "Bangalore"}
                          onChange={(e) => handleUpdateUserLocation(user?.country || "India", e.target.value)}
                          placeholder="e.g. Bangalore, New York, London"
                          className="w-full bg-charcoal-900 border border-forest-800/50 rounded-xl px-2.5 py-1.5 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
                        />
                      </div>
                    </div>

                    {/* Active Helplines for this country preview */}
                    <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-3 text-[11px] text-rose-200/90">
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className="text-rose-300 font-semibold">
                          Active Directory ({locationEnabled ? "Live" : "Last Accessed"}): {user?.country || "India"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsEmergencyDirectoryOpen(true)}
                          className="text-rose-300 hover:text-white underline text-[10px]"
                        >
                          Open Directory View
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-rose-950/40 border border-rose-900/30 rounded-lg p-2">
                          <span className="text-[9px] text-muted-sand/80 block">Suicide Lifeline</span>
                          <span className="font-mono text-xs font-bold text-rose-300">
                            {(COUNTRY_EMERGENCY_DIRECTORY[user?.country || "India"] || COUNTRY_EMERGENCY_DIRECTORY["India"]).suicideHelpline.number}
                          </span>
                        </div>
                        <div className="bg-rose-950/40 border border-rose-900/30 rounded-lg p-2">
                          <span className="text-[9px] text-muted-sand/80 block">Emergency Police</span>
                          <span className="font-mono text-xs font-bold text-rose-300">
                            {(COUNTRY_EMERGENCY_DIRECTORY[user?.country || "India"] || COUNTRY_EMERGENCY_DIRECTORY["India"]).emergencyPolice.number}
                          </span>
                        </div>
                        <div className="bg-rose-950/40 border border-rose-900/30 rounded-lg p-2">
                          <span className="text-[9px] text-muted-sand/80 block">Cybercrime Cell</span>
                          <span className="font-mono text-xs font-bold text-rose-300">
                            {(COUNTRY_EMERGENCY_DIRECTORY[user?.country || "India"] || COUNTRY_EMERGENCY_DIRECTORY["India"]).cybercrimeHelpline.number}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Settings Toggles */}
                  <h4 className="text-[10px] font-mono text-muted-sand/50 tracking-widest uppercase mb-2 px-1">
                    Privacy & Options
                  </h4>
                  
                  <div className="bg-forest-900/20 border border-forest-900/50 rounded-2xl p-1 mb-6 space-y-1">
                    
                    <div className="flex items-center justify-between p-3.5 border-b border-forest-900/20">
                      <div className="flex gap-2 items-start text-left">
                        <Lock className="w-4 h-4 text-warm-gold shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-medium text-warm-sand block">Privacy Isolation Mode</span>
                          <span className="text-[10px] text-muted-sand/60 leading-tight block mt-0.5">Zero persistent client tracking cookies.</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSettingToggle("privacy_mode")}
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none ${
                          settings.privacy_mode ? "bg-warm-gold" : "bg-forest-900"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-forest-950 transition-transform ${
                          settings.privacy_mode ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3.5 border-b border-forest-900/20">
                      <div className="flex gap-2 items-start text-left">
                        <ShieldAlert className="w-4 h-4 text-warm-gold shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-medium text-warm-sand block">Confirm on Archive Reset</span>
                          <span className="text-[10px] text-muted-sand/60 leading-tight block mt-0.5">Request confirmation before clearing.</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSettingToggle("confirm_on_reset")}
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none ${
                          settings.confirm_on_reset ? "bg-warm-gold" : "bg-forest-900"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-forest-950 transition-transform ${
                          settings.confirm_on_reset ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-3.5">
                      <div className="flex gap-2 items-start text-left">
                        <Info className="w-4 h-4 text-warm-gold shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-medium text-warm-sand block">Weekly Dilemma Reminders</span>
                          <span className="text-[10px] text-muted-sand/60 leading-tight block mt-0.5">Encourage self-reflection once a week.</span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSettingToggle("notifications_enabled")}
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none ${
                          settings.notifications_enabled ? "bg-warm-gold" : "bg-forest-900"
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full bg-forest-950 transition-transform ${
                          settings.notifications_enabled ? "translate-x-4" : "translate-x-0"
                        }`} />
                      </button>
                    </div>

                  </div>

                  {/* Danger Zone */}
                  <h4 className="text-[10px] font-mono text-rose-400/70 tracking-widest uppercase mb-2 px-1">
                    Danger Zone
                  </h4>
                  <div className="bg-rose-950/10 border border-rose-950/40 rounded-2xl p-4 mb-6">
                    <p className="text-[11px] text-rose-300/80 mb-3 leading-relaxed text-left">
                      Deleting your local database permanently clears your consultation archives, including Gemini verdicts and feedback records.
                    </p>
                    <button
                      onClick={handleClearHistory}
                      className="w-full bg-rose-900/20 border border-rose-800/40 hover:bg-rose-900/40 text-rose-300 text-xs font-semibold py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear Archive Database
                    </button>
                  </div>

                  {/* About Block */}
                  <div className="text-center text-muted-sand/40 text-[10px] space-y-1 py-1">
                    <p>Council Decision Support System v1.0.0</p>
                    <p>Designed for Android with Flutter & FastAPI</p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-forest-900/30">
                  <button 
                    onClick={() => setCurrentScreen("input")}
                    className="w-full bg-forest-900/30 border border-forest-800/40 text-xs text-warm-sand py-2 rounded-xl hover:border-warm-gold/40"
                  >
                    Back to Consultation
                  </button>
                </div>
              </motion.div>
            )}

            {/* 9. VISUAL SUMMARY / RECHARTS SCREEN */}
            {currentScreen === "summary" && (
              <motion.div
                key="summary"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <VisualSummary
                  decisions={decisionsHistory}
                  onBack={() => setCurrentScreen("input")}
                  onOpenExport={() => setIsExportModalOpen(true)}
                />
              </motion.div>
            )}

            {/* 10. DAILY JOURNAL NOTES SCREEN */}
            {currentScreen === "journal" && (
              <motion.div
                key="journal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-grow flex flex-col justify-between py-2"
              >
                <DailyJournal
                  onBack={() => setCurrentScreen("input")}
                  userId={user?.id}
                />
              </motion.div>
            )}

          </AnimatePresence>

        </div>

        {/* Mock Android Bottom Navigation Gesture Pill */}
        <div className="absolute bottom-1 left-0 right-0 h-4 flex items-center justify-center">
          <div className="w-32 h-1 bg-muted-sand/20 rounded-full"></div>
        </div>

        {/* Export Modal */}
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
          decisions={decisionsHistory}
          userName={user?.name}
        />

        {/* Global Crisis & Emergency Directory Modal */}
        {isEmergencyDirectoryOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto relative rounded-2xl">
              <button
                type="button"
                onClick={() => setIsEmergencyDirectoryOpen(false)}
                className="absolute top-3 right-3 z-10 p-1.5 rounded-full bg-forest-900/90 border border-forest-800 text-warm-sand hover:text-white transition-colors"
                title="Close Emergency Directory"
              >
                <X className="w-4 h-4" />
              </button>
              <EmergencySupportCard
                emergencyInfo={resolveEmergencyHelplines(
                  locationEnabled ? (user?.country || "India") : lastAccessedLocation.country,
                  locationEnabled ? (user?.city || "Bangalore") : lastAccessedLocation.city,
                  locationEnabled ? (userCoords || lastAccessedLocation.coords || undefined) : (lastAccessedLocation.coords || undefined),
                  "general_risk",
                  locationEnabled ? "live" : "last_accessed",
                  lastAccessedLocation.timestamp
                )}
                userCountry={user?.country || "India"}
                userCity={user?.city || "Bangalore"}
                locationEnabled={locationEnabled}
                lastAccessedLocation={lastAccessedLocation}
                onToggleLocation={handleToggleLocation}
                onUpdateLocation={handleUpdateUserLocation}
                onRequestLiveLocation={detectLocation}
              />
            </div>
          </div>
        )}

      </div>

      {/* Side Informative Badge for Preview */}
      <div className="mt-6 text-center max-w-sm text-muted-sand/50 text-xs space-y-2">
        <p>
          This live interactive preview simulates the exact visual rhythm, atmospheric theme, and structured Gemini responses designed for the Council mobile app.
        </p>
        <p className="font-mono text-[10px] text-warm-gold/60">
          The production Flutter mobile codebase and Python FastAPI backend have been fully prepared in the repository files under <span className="underline">/flutter</span> and <span className="underline">/backend</span>.
        </p>
      </div>

    </div>
  );
}

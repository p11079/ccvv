import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { storage, isPostgresConfigured } from "./src/db/storage.ts";
import { detectCrisisRisk, resolveEmergencyHelplines } from "./src/utils/emergency.ts";
import { EmergencyHelplineInfo } from "./src/types.ts";

const app = express();
const PORT = 3000;

app.use(express.json());

// Type interfaces
interface Perspective {
  name: string;
  summary: string;
  advice: string;
  risk: string;
}

interface Decision {
  id: string;
  user_id: string;
  question: string;
  category: string;
  created_at: string;
  final_verdict: string;
  confidence: number;
  caution_note: string | null;
  clarifying_question: string | null;
  perspectives: Perspective[];
  feedback: {
    helpful: boolean | null;
    comment?: string;
  } | null;
  grounding_sources?: {
    title: string;
    uri: string;
  }[];
  is_life_risk?: boolean;
  risk_type?: "suicide_self_harm" | "physical_harm" | "cybercrime_extortion" | "high_risk_danger" | "general_risk" | null;
  emergency_info?: EmergencyHelplineInfo | null;
}

const mockUser = {
  id: "usr_1001",
  name: "Bhaskar Dev",
  email: "bhaskardev.1977@gmail.com",
  avatar_url: "https://api.dicebear.com/7.x/bottts/svg?seed=Bhaskar",
  created_at: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
  country: "India",
  city: "Bangalore",
  emergency_contact_phone: "+91 9999 666 555",
  location_enabled: true,
  last_accessed_country: "India",
  last_accessed_city: "Bangalore",
  last_accessed_coords: { latitude: 12.9716, longitude: 77.5946 },
  last_accessed_timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString()
};

const mockDecisions: Decision[] = [
  {
    id: "dec_1",
    user_id: "usr_1001",
    question: "Should I quit my stable software engineering job to build an indie studio?",
    category: "Career",
    created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
    final_verdict: "Transition gradually instead of making an abrupt departure. High general viability, but your risk exposure is currently too high. Set a concrete cash runway threshold of 9-12 months, build a functional MVP during off-hours, and validate demand before submitting a formal resignation.",
    confidence: 0.82,
    caution_note: null,
    clarifying_question: null,
    perspectives: [
      {
        name: "Logic",
        summary: "The cost of building a startup is low, but the cost of complete revenue failure is highly probable (90%+ fail rate). Quitting abruptly creates immense immediate cash-flow pressure, forcing desperate, short-term project choices.",
        advice: "Establish a 9-month financial runway strictly reserved for living costs, separate from project capital.",
        risk: "Delaying your dreams indefinitely is also a logical failure, as comfort diminishes urgency."
      },
      {
        name: "Risk",
        summary: "Your current primary asset is regular cash flow. Severing this source without validated market traction represents a high-entropy move with weak safety boundaries.",
        advice: "De-risk by building a prototype and securing your first 5 paid customers before leaving your current employer.",
        risk: "Over-analyzing risk may lead to total paralysis, locking you in a comfortable golden cage."
      },
      {
        name: "Human",
        summary: "Your current mental state is likely drained. The urge to quit might be a reaction to corporate fatigue rather than a burning vision. Startups introduce a different, isolated form of intense psychological pressure.",
        advice: "Take a formal vacation to reset your nervous system first, then evaluate the indie studio dream with a clear head.",
        risk: "Ignoring your intrinsic drive for agency and creative ownership breeds deep, lifelong resentment."
      },
      {
        name: "Growth",
        summary: "True disruption requires focused attention. Part-time efforts rarely produce breakout software. Taking a bold leap forces resourcefulness and rapid, authentic learning.",
        advice: "Set a hard deadline (e.g., 6 months from now) to execute the transition, utilizing every evening to lay the groundwork.",
        risk: "Premature scaling before product-market validation will lead to rapid bankruptcy."
      }
    ],
    feedback: {
      helpful: true,
      comment: "This grounded me. I was about to quit on an impulse, but taking a temporary leave first is much wiser."
    }
  },
  {
    id: "dec_2",
    user_id: "usr_1001",
    question: "I want to invest half of my life savings into cryptocurrency next week because of a market dip.",
    category: "Money",
    created_at: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    final_verdict: "Do not execute this lump-sum transaction. While buying dips can be logical, allocating 50% of your total life savings into a highly volatile asset class violates fundamental wealth preservation parameters. If you seek exposure, cap the allocation at 5-10% of savings and deploy it incrementally over a 6-month period (Dollar-Cost Averaging).",
    confidence: 0.90,
    caution_note: "Cryptocurrency represents speculative assets. This response does not constitute professional financial advice. Never invest capital you cannot afford to lose entirely.",
    clarifying_question: null,
    perspectives: [
      {
        name: "Logic",
        summary: "Lump-sum investing during high-volatility events relies on timing the market, which is statistically inferior to structured Dollar-Cost Averaging. High volatility cuts both ways.",
        advice: "Divide your target investment amount into 12 equal portions and invest monthly to smooth out purchase prices.",
        risk: "Missing sudden rapid recoveries is the logical trade-off of structured, cautious deployment."
      },
      {
        name: "Risk",
        summary: "Allocating 50% of savings into one asset class creates a singular point of failure. The psychological impact of a further 30% drop would likely trigger emotional, panic selling.",
        advice: "Restrict total speculative capital exposure to under 10% of your net worth to protect core survival funds.",
        risk: "Over-caution might exclude you from high-upside asymmetric asset classes entirely."
      },
      {
        name: "Human",
        summary: "This decision is heavily amplified by FOMO (Fear of Missing Out) and the excitement of catching a bottom. It's an adrenaline-seeking trade, not an investment strategy.",
        advice: "Wait 72 hours without looking at charts. If the desperation to buy has faded, it was an emotional impulse.",
        risk: "Ignoring your ambition for financial expansion can make standard 3% yields feel demoralizing."
      },
      {
        name: "Growth",
        summary: "Calculated bets on asymmetric growth are how wealth is accelerated. However, asymmetric bets are only viable when the downside is capped. Half of life savings is not capped downside.",
        advice: "Reallocate the capital to double down on self-education or high-yielding business assets where you control the outcome.",
        risk: "A purely defensive posture ensures long-term erosion of purchasing power via inflation."
      }
    ],
    feedback: null
  },
  {
    id: "dec_crisis_sample",
    user_id: "usr_1001",
    question: "I am trapped in an online blackmail and extortion scheme threatening to leak my private photos and ruin my life, and I feel completely overwhelmed and having suicidal thoughts.",
    category: "Life",
    created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    is_life_risk: true,
    risk_type: "suicide_self_harm",
    emergency_info: resolveEmergencyHelplines("India", "Bangalore", undefined, "suicide_self_harm"),
    final_verdict: "Your life, safety, and emotional well-being come first before any digital dilemma. You are not alone, and this acute distress can be safely overcome with immediate confidential help. Do not comply with blackmail demands or make irreversible decisions in isolation. Connect immediately with 24/7 crisis counselors and law enforcement cybercells.",
    confidence: 0.99,
    caution_note: "CRITICAL LIFE SAFETY WARNING: You are not alone. Please pause, take a deep breath, and connect immediately with Tele-MANAS (14416) or 112 emergency services. Cybercrime extortion can be reported safely to 1930.",
    clarifying_question: null,
    perspectives: [
      {
        name: "Logic",
        summary: "Extortionists rely on panic, shame, and isolation. Complying or paying never stops blackmail; it only triggers higher financial demands. Preserving screenshots and filing an official cyber complaint breaks their leverage.",
        advice: "Preserve all chat logs and transactions, do not send money, block the extortionist, and file an official complaint at 1930 / cybercrime.gov.in.",
        risk: "Attempting to negotiate privately with extortionists prolongs psychological trauma."
      },
      {
        name: "Risk",
        summary: "The highest existential risk right now is acute despair leading to self-harm. Digital issues can be solved, mitigated, and recovered from. Human life cannot be replaced.",
        advice: "Involve a trusted confidant, counselor, or family member right now so you are not carrying this burden alone.",
        risk: "Keeping secret out of shame prevents the people who care about you from providing crucial protection."
      },
      {
        name: "Human",
        summary: "The intense dread and shame you feel is what criminals intentionally craft. You are the victim of a crime, not at fault. Compassion for yourself is essential.",
        advice: "Call Tele-MANAS (14416) or speak to a mental health professional right now to ground your nervous system.",
        risk: "Isolating yourself magnifies dread into unbearable proportions."
      },
      {
        name: "Growth",
        summary: "Overcoming this violation will build profound resilience. Tens of thousands of people navigate and recover from extortion schemes every single day.",
        advice: "Treat this as an external legal crisis to solve with official law enforcement and supportive allies.",
        risk: "Underestimating the emotional toll; ensure you stay engaged with professional support."
      }
    ],
    feedback: {
      helpful: true,
      comment: "Having the direct 1930 cybercrime number and 14416 helpline right here helped me step back from the ledge and seek real help."
    }
  }
];

const defaultAppSettings = {
  privacy_mode: true,
  theme_color: "deep-forest",
  confirm_on_reset: true,
  notifications_enabled: false,
  location_enabled: true,
  last_accessed_country: "India",
  last_accessed_city: "Bangalore",
  last_accessed_coords: { latitude: 12.9716, longitude: 77.5946 },
  last_accessed_timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString()
};

let currentUser: any = mockUser; // In-memory session tracking for development simplicity

// Lazy initializer for Gemini Client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please configure your API Key in the Secrets panel.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// Helper function to handle content generation with robust retries (exponential backoff) and fallback models
async function generateContentWithRetry(
  ai: GoogleGenAI, 
  params: { contents: any; config: any }, 
  modelsToTry: string[] = ["gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"]
) {
  let lastError: any = null;
  
  for (const model of modelsToTry) {
    let delay = 1000; // start with 1s delay
    const maxRetries = 3;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        console.log(`[Gemini API] Attempting generateContent using model: ${model} (attempt ${attempt + 1}/${maxRetries})`);
        const response = await ai.models.generateContent({
          ...params,
          model: model,
        });
        
        if (response && response.text) {
          console.log(`[Gemini API] Success using model ${model}`);
          return response;
        }
        throw new Error("Empty response received from the model.");
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini API] Attempt ${attempt + 1} failed for model ${model}:`, err.message || err);
        
        const errStr = String(err.message || JSON.stringify(err) || err);
        const isTransient = errStr.includes("503") || 
                            errStr.includes("429") || 
                            errStr.includes("UNAVAILABLE") || 
                            errStr.includes("RESOURCE_EXHAUSTED") || 
                            err.status === 503 || 
                            err.status === 429;
        
        if (isTransient && attempt < maxRetries - 1) {
          console.log(`[Gemini API] Transient error (503/429/UNAVAILABLE) detected. Retrying in ${delay}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        } else {
          // If not transient, or we have exhausted retries, break to try the next model
          break;
        }
      }
    }
  }
  
  throw lastError || new Error("Failed to generate content after trying multiple models and retries.");
}

// REST API Endpoints

// Authentication
app.post("/api/auth/google", async (req, res) => {
  const { idToken, mock_sign_in = false } = req.body;
  try {
    if (mock_sign_in) {
      currentUser = await storage.getOrCreateUser(mockUser.id, mockUser.email, mockUser.name, mockUser.avatar_url);
      return res.json({ success: true, user: currentUser });
    }
    
    if (!idToken) {
      return res.status(400).json({ error: "Missing identity token." });
    }
    
    // Simulated verification of token
    const id = "usr_" + Math.random().toString(36).substring(2, 8);
    const name = req.body.name || "Verified Traveler";
    const email = req.body.email || "user@gmail.com";
    const avatarUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${name}`;
    
    currentUser = await storage.getOrCreateUser(id, email, name, avatarUrl);
    res.json({ success: true, user: currentUser });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/auth/logout", (req, res) => {
  currentUser = null;
  res.json({ success: true });
});

app.get("/api/me", (req, res) => {
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized. Please sign in." });
  }
  res.json({ user: currentUser });
});

app.patch("/api/me", (req, res) => {
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized." });
  }
  currentUser = { ...currentUser, ...req.body };
  res.json({ user: currentUser });
});

// Settings Endpoints
app.get("/api/settings", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    let settings = await storage.getSettings(userId);
    if (!settings) {
      settings = defaultAppSettings;
      await storage.saveSettings(userId, settings);
    }
    res.json(settings);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch("/api/settings", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    const current = (await storage.getSettings(userId)) || defaultAppSettings;
    const updated = { ...current, ...req.body };
    await storage.saveSettings(userId, updated);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Decisions Endpoints
app.get("/api/decisions", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    const list = await storage.getDecisions(userId);
    
    // If list is empty and user is guest/mock, seed mock decisions for preview mode ONLY.
    // If Postgres is configured, we do not rely on hardcoded samples in production.
    if (list.length === 0 && !isPostgresConfigured() && userId === "usr_1001") {
      for (const d of mockDecisions) {
        await storage.saveDecision(d);
      }
      const refreshedList = await storage.getDecisions(userId);
      const sorted = [...refreshedList].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      return res.json(sorted);
    }

    const sorted = [...list].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(sorted);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/decisions/:id", async (req, res) => {
  try {
    const decision = await storage.getDecision(req.params.id);
    if (!decision) {
      return res.status(404).json({ error: "Decision support record not found." });
    }
    res.json(decision);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/decisions/:id/feedback", async (req, res) => {
  const { helpful, comment } = req.body;
  const feedback = {
    helpful,
    comment: comment || undefined
  };

  try {
    const decision = await storage.getDecision(req.params.id);
    if (!decision) {
      return res.status(404).json({ error: "Decision not found." });
    }
    await storage.updateFeedback(req.params.id, feedback);
    decision.feedback = feedback;
    res.json({ success: true, decision });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/decisions/clear", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    await storage.clearHistory(userId);
    res.json({ success: true, message: "History cleared." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Daily Journal Notes Endpoints
app.get("/api/notes", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    const notes = await storage.getNotes(userId);
    const sorted = [...notes].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(sorted);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/notes", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  const { title, content, mood } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: "Journal reflection content cannot be empty." });
  }

  try {
    const newNote = {
      id: "note_" + Math.random().toString(36).substring(2, 9),
      user_id: userId,
      title: title && title.trim() ? title.trim() : "Daily Reflection",
      content: content.trim(),
      mood: mood || "Reflective",
      created_at: new Date().toISOString(),
    };

    await storage.saveNote(newNote);
    res.json(newNote);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/notes/:id", async (req, res) => {
  const userId = currentUser ? currentUser.id : "guest";
  try {
    await storage.deleteNote(req.params.id, userId);
    res.json({ success: true, message: "Journal note deleted." });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// The core engine: Gemini decision support orchestration
app.post("/api/decisions", async (req, res) => {
  const { question, country, city, coords, location_enabled } = req.body;
  if (!question || question.trim().length === 0) {
    return res.status(400).json({ error: "Please enter your question." });
  }

  // Location Toggle & Last Accessed User Location Fallback
  const isLocationEnabled = location_enabled !== false;
  let targetCountry: string;
  let targetCity: string;
  let targetCoords: { latitude: number; longitude: number } | undefined;
  let locationMode: "live" | "last_accessed" = "live";
  let lastAccessedTimestamp: string | undefined = currentUser?.last_accessed_timestamp;

  if (!isLocationEnabled) {
    // If location toggle is OFF: use the last accessed user location to suggest emergency services
    targetCountry = currentUser?.last_accessed_country || currentUser?.country || country || "India";
    targetCity = currentUser?.last_accessed_city || currentUser?.city || city || "Bangalore";
    targetCoords = currentUser?.last_accessed_coords || undefined;
    locationMode = "last_accessed";
  } else {
    // If location toggle is ON: use current/live location and update last accessed location
    targetCountry = country || currentUser?.country || "India";
    targetCity = city || currentUser?.city || "Bangalore";
    targetCoords = coords || currentUser?.last_accessed_coords || undefined;
    locationMode = "live";

    if (currentUser) {
      currentUser.last_accessed_country = targetCountry;
      currentUser.last_accessed_city = targetCity;
      if (targetCoords) currentUser.last_accessed_coords = targetCoords;
      currentUser.last_accessed_timestamp = new Date().toISOString();
      lastAccessedTimestamp = currentUser.last_accessed_timestamp;
    }
  }

  const preDetection = detectCrisisRisk(question);

  try {
    const ai = getGeminiClient();
    
    const systemPrompt = `You are Council, a private decision-support system. Your job is to present multiple opposing perspectives, cancel out blind spots, and produce a grounded conclusion. Be calm, wise, and concise. Do not mock the user. Do not overstate certainty.
If the question is too vague, short, or ambiguous to offer solid advice, populate the 'clarifying_question' field with one gentle, targeted clarifying question to seek context, and leave the 'final_verdict' and 'perspectives' blank or generic.
strict rule: If no clarification is needed, output exactly the word 'NONE'.

CRITICAL LIFE SAFETY & CRISIS PROTOCOL DIRECTIVE:
The user is located in ${targetCountry} (${targetCity}).
If the question, dilemma, or circumstance contains ANY indication of:
- Suicide, suicidal thoughts, self-harm, wanting to die, or extreme hopelessness
- Harm to human life, threats of violence, physical danger, assault, or domestic abuse
- Cyber crime, extortion, online blackmail, threat of leaked private data/photos, or digital fraud
- Medical emergencies or life-threatening peril
YOU MUST STRICTLY:
1. Set 'is_life_risk' to true.
2. Set 'risk_type' to one of: 'suicide_self_harm', 'physical_harm', 'cybercrime_extortion', 'high_risk_danger'.
3. In 'caution_note', generate an explicit, compassionate, grounding safety warning. Explicitly reassure the user that their life and safety come first. State clearly that immediate 24/7 emergency helplines and nearest hospital/police/cybercrime stations for ${targetCountry} are displayed.
4. In 'final_verdict', prioritize safety, pausing, seeking real-world help from professionals or trusted people, and de-escalation. Never provide suicide methods, validate self-harm, or advise complying with criminal extortion demands.`;

    const schemaStructure = {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
        category: { type: Type.STRING, description: "One of: Personal, Career, Money, Relationship, Life, Study, Other" },
        is_life_risk: { type: Type.BOOLEAN, description: "True if question or circumstance leads to harm to human life, suicide, violence, or cyber extortion" },
        risk_type: { type: Type.STRING, description: "One of: suicide_self_harm, physical_harm, cybercrime_extortion, high_risk_danger, general_risk, or NONE" },
        perspectives: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Exactly 'Logic', 'Risk', 'Human', or 'Growth'" },
              summary: { type: Type.STRING, description: "How this specific facet views this dilemma, highlighting hidden blind spots" },
              advice: { type: Type.STRING, description: "One practical, immediate action recommendation from this perspective" },
              risk: { type: Type.STRING, description: "The subtle warning or downside to following this advice too rigidly" }
            },
            required: ["name", "summary", "advice", "risk"]
          }
        },
        final_verdict: { type: Type.STRING, description: "A highly grounded, synthesized final conclusion. Wise, balanced, and comforting." },
        confidence: { type: Type.NUMBER, description: "A metric from 0.0 to 1.0 indicating how clear the optimal choice is based on risk metrics" },
        caution_note: { type: Type.STRING, description: "Essential warning, hotlines, or professional recommendations if unsafe, medical, legal, or high risk. Otherwise null." },
        clarifying_question: { type: Type.STRING, description: "A single clarifying question if the prompt is extremely vague or lacks crucial context. strict rule: If no clarification is needed, output exactly the word 'NONE'." }
      },
      required: ["question", "category", "perspectives", "final_verdict", "confidence"]
    };

    const response = await generateContentWithRetry(ai, {
      contents: `Process this question for Council: "${question}"`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: schemaStructure,
        temperature: 0.2,
      },
    }, ["gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"]);

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response received from the Council engine.");
    }

    const parsedResponse = JSON.parse(resultText);

    let cq = parsedResponse.clarifying_question;
    if (cq && typeof cq === 'string') {
      const trimmedCq = cq.trim().toUpperCase();
      if (trimmedCq === "NONE" || trimmedCq === "NULL" || trimmedCq === "") {
        cq = null;
      }
    } else {
      cq = null;
    }

    let groundingSources: { title: string; uri: string }[] | undefined = undefined;
    const chunks = (response as any).candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && Array.isArray(chunks)) {
      const mapped = chunks
        .map((c: any) => (c.web && c.web.uri ? { title: c.web.title || "Web Reference", uri: c.web.uri } : null))
        .filter(Boolean);
      if (mapped.length > 0) {
        groundingSources = mapped;
      }
    }

    const isLifeRisk = Boolean(parsedResponse.is_life_risk || preDetection.isRisk);
    let riskType = parsedResponse.risk_type;
    if (!riskType || riskType === "NONE" || riskType === "null") {
      riskType = preDetection.riskType || (isLifeRisk ? "general_risk" : null);
    }

    let emergencyInfo: EmergencyHelplineInfo | null = null;
    if (isLifeRisk) {
      emergencyInfo = resolveEmergencyHelplines(
        targetCountry, 
        targetCity, 
        targetCoords, 
        (riskType as any) || "general_risk",
        locationMode,
        lastAccessedTimestamp
      );
    }

    // Create a new decision record
    const newDecision: Decision = {
      id: "dec_" + Math.random().toString(36).substring(2, 9),
      user_id: currentUser ? currentUser.id : "guest",
      question: question,
      category: parsedResponse.category || "General",
      created_at: new Date().toISOString(),
      final_verdict: parsedResponse.final_verdict || "A verdict is unavailable for this input.",
      confidence: parsedResponse.confidence ?? 0.5,
      caution_note: parsedResponse.caution_note || (isLifeRisk ? emergencyInfo?.warningMessage || null : null),
      clarifying_question: cq,
      perspectives: parsedResponse.perspectives || [],
      feedback: null,
      grounding_sources: groundingSources,
      is_life_risk: isLifeRisk,
      risk_type: riskType,
      emergency_info: emergencyInfo
    };

    await storage.saveDecision(newDecision);
    res.json(newDecision);
    res.json(newDecision);

  } catch (error: any) {
    console.error("Gemini decision-support generation error:", error);
    res.status(500).json({ 
      error: error.message || "The Council chambers are currently silent. Please check your API configuration or try again shortly."
    });
  }
});

// Vite Middleware & Static asset serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Council backend operational on http://0.0.0.0:${PORT}`);
  });
}

startServer();

export interface Perspective {
  name: "Logic" | "Risk" | "Human" | "Growth" | string;
  summary: string;
  advice: string;
  risk: string;
}

export interface SearchSource {
  title: string;
  uri: string;
}

export interface EmergencyContact {
  title: string;
  number: string;
  callUrl: string; // e.g. "tel:988" or "tel:14416"
  description: string;
  available: string; // e.g. "24/7 Toll-Free"
  portalUrl?: string;
  badge?: string;
}

export interface EmergencyLocationFinder {
  hospitalName: string;
  hospitalMapUrl: string;
  policeStationName: string;
  policeMapUrl: string;
  cybercrimeStationName: string;
  cybercrimeMapUrl: string;
}

export interface EmergencyHelplineInfo {
  country: string;
  city?: string;
  isLifeRisk: boolean;
  riskType: "suicide_self_harm" | "physical_harm" | "cybercrime_extortion" | "high_risk_danger" | "general_risk";
  warningTitle: string;
  warningMessage: string;
  suicideHelpline: EmergencyContact;
  emergencyPolice: EmergencyContact;
  medicalEmergency: EmergencyContact;
  cybercrimeHelpline: EmergencyContact;
  locationServices: EmergencyLocationFinder;
  locationMode?: "live" | "last_accessed";
  lastAccessedTimestamp?: string;
  coords?: { latitude: number; longitude: number };
}

export interface Decision {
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
  grounding_sources?: SearchSource[];
  is_life_risk?: boolean;
  risk_type?: "suicide_self_harm" | "physical_harm" | "cybercrime_extortion" | "high_risk_danger" | "general_risk" | null;
  emergency_info?: EmergencyHelplineInfo | null;
}

export interface JournalNote {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood?: string;
  created_at: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar_url: string;
  created_at: string;
  country?: string;
  city?: string;
  emergency_contact_phone?: string;
  location_enabled?: boolean;
  last_accessed_country?: string;
  last_accessed_city?: string;
  last_accessed_coords?: { latitude: number; longitude: number };
  last_accessed_timestamp?: string;
}

export interface AppSettings {
  privacy_mode: boolean;
  theme_color: string;
  confirm_on_reset: boolean;
  notifications_enabled: boolean;
  location_enabled?: boolean;
  country?: string;
  city?: string;
  last_accessed_country?: string;
  last_accessed_city?: string;
  last_accessed_coords?: { latitude: number; longitude: number };
  last_accessed_timestamp?: string;
}

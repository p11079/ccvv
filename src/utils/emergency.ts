import { EmergencyHelplineInfo, EmergencyLocationFinder, EmergencyContact } from "../types";

export interface CountryEmergencyData {
  countryName: string;
  countryCode: string;
  defaultCity: string;
  suicideHelpline: {
    title: string;
    number: string;
    callUrl: string;
    description: string;
    available: string;
    portalUrl?: string;
  };
  emergencyPolice: {
    title: string;
    number: string;
    callUrl: string;
    description: string;
    available: string;
  };
  medicalEmergency: {
    title: string;
    number: string;
    callUrl: string;
    description: string;
    available: string;
  };
  cybercrimeHelpline: {
    title: string;
    number: string;
    callUrl: string;
    description: string;
    available: string;
    portalUrl: string;
  };
}

export const COUNTRY_EMERGENCY_DIRECTORY: Record<string, CountryEmergencyData> = {
  India: {
    countryName: "India",
    countryCode: "IN",
    defaultCity: "Bangalore",
    suicideHelpline: {
      title: "Tele-MANAS & Vandrevala Foundation",
      number: "14416 / +91 9999 666 555",
      callUrl: "tel:14416",
      description: "Govt of India National Mental Health Helpline (14416) & Vandrevala 24/7 Crisis Support (+91 9999 666 555). Free & confidential.",
      available: "24/7 Toll-Free & Confidential",
      portalUrl: "https://telemanas.mohfw.gov.in"
    },
    emergencyPolice: {
      title: "National Emergency & Police Control",
      number: "112 (or 100)",
      callUrl: "tel:112",
      description: "Single unified emergency number for police and immediate emergency response.",
      available: "24/7 Immediate Dispatch"
    },
    medicalEmergency: {
      title: "National Ambulance & Emergency Care",
      number: "108 / 102",
      callUrl: "tel:108",
      description: "Free emergency ambulance and trauma dispatch.",
      available: "24/7 Emergency Dispatch"
    },
    cybercrimeHelpline: {
      title: "National Cyber Crime Reporting Portal & Helpline",
      number: "1930",
      callUrl: "tel:1930",
      description: "Ministry of Home Affairs Cyber Fraud & Blackmail Helpline. Immediate financial freeze & reporting.",
      available: "24/7 Operational",
      portalUrl: "https://cybercrime.gov.in"
    }
  },

  "United States": {
    countryName: "United States",
    countryCode: "US",
    defaultCity: "New York",
    suicideHelpline: {
      title: "988 Suicide & Crisis Lifeline",
      number: "988 (Call or Text 988)",
      callUrl: "tel:988",
      description: "Free, confidential support for people in distress, prevention and crisis resources. Or text HOME to 741741.",
      available: "24/7 Nationwide",
      portalUrl: "https://988lifeline.org"
    },
    emergencyPolice: {
      title: "Emergency Police & First Responders",
      number: "911",
      callUrl: "tel:911",
      description: "Immediate emergency assistance for life-threatening situations.",
      available: "24/7 Immediate Dispatch"
    },
    medicalEmergency: {
      title: "Emergency Medical Services (EMS)",
      number: "911",
      callUrl: "tel:911",
      description: "Immediate medical triage and paramedic dispatch.",
      available: "24/7 Emergency Dispatch"
    },
    cybercrimeHelpline: {
      title: "FBI Internet Crime Complaint Center (IC3)",
      number: "1-800-CALL-FBI",
      callUrl: "tel:18002255324",
      description: "Report cyber extortion, identity theft, and cyber threats.",
      available: "24/7 Federal Bureau of Investigation",
      portalUrl: "https://www.ic3.gov"
    }
  },

  "United Kingdom": {
    countryName: "United Kingdom",
    countryCode: "UK",
    defaultCity: "London",
    suicideHelpline: {
      title: "Samaritans & NHS Mental Health Services",
      number: "116 123 (Samaritans) / 111 (NHS)",
      callUrl: "tel:116123",
      description: "Call 116 123 free any time from any phone. Or text SHOUT to 85258.",
      available: "24/7 Free & Confidential",
      portalUrl: "https://www.samaritans.org"
    },
    emergencyPolice: {
      title: "Emergency Services (Police/Ambulance)",
      number: "999 (or 112)",
      callUrl: "tel:999",
      description: "Police and emergency services in life-threatening emergencies.",
      available: "24/7 Immediate Dispatch"
    },
    medicalEmergency: {
      title: "NHS Emergency & Urgent Medical",
      number: "999 (Emergency) / 111 (Urgent)",
      callUrl: "tel:999",
      description: "Ambulance and urgent clinical triage.",
      available: "24/7 NHS Dispatch"
    },
    cybercrimeHelpline: {
      title: "Action Fraud & National Cyber Security Centre",
      number: "0300 123 2040",
      callUrl: "tel:03001232040",
      description: "UK national reporting centre for fraud and cyber crime.",
      available: "Mon-Fri 8am-8pm (Online 24/7)",
      portalUrl: "https://www.actionfraud.police.uk"
    }
  },

  Canada: {
    countryName: "Canada",
    countryCode: "CA",
    defaultCity: "Toronto",
    suicideHelpline: {
      title: "988 Suicide Crisis Helpline",
      number: "988 (Call or Text)",
      callUrl: "tel:988",
      description: "Toll-free 24/7 suicide prevention service in English and French. Or call Kids Help Phone at 1-800-668-6868.",
      available: "24/7 Bilingual Support",
      portalUrl: "https://988.ca"
    },
    emergencyPolice: {
      title: "Emergency Police & Dispatch",
      number: "911",
      callUrl: "tel:911",
      description: "Immediate emergency response across Canada.",
      available: "24/7 Immediate Dispatch"
    },
    medicalEmergency: {
      title: "Emergency Medical & Paramedics",
      number: "911",
      callUrl: "tel:911",
      description: "Paramedic and hospital ambulance transport.",
      available: "24/7 Emergency Dispatch"
    },
    cybercrimeHelpline: {
      title: "Canadian Anti-Fraud Centre (CAFC)",
      number: "1-888-495-8501",
      callUrl: "tel:18884958501",
      description: "Report cyber harassment, extortion, and cyber fraud.",
      available: "Online 24/7 & Toll-Free",
      portalUrl: "https://www.antifraudcentre-centreantifraude.ca"
    }
  },

  Australia: {
    countryName: "Australia",
    countryCode: "AU",
    defaultCity: "Sydney",
    suicideHelpline: {
      title: "Lifeline & Beyond Blue",
      number: "13 11 14 (Lifeline) / 1300 22 4636",
      callUrl: "tel:131114",
      description: "Lifeline Australia 24/7 crisis support and suicide prevention services. Text 0477 13 11 14.",
      available: "24/7 Crisis Support",
      portalUrl: "https://www.lifeline.org.au"
    },
    emergencyPolice: {
      title: "Emergency Services (Triple Zero)",
      number: "000 (or 112)",
      callUrl: "tel:000",
      description: "Australia emergency police, fire, and ambulance service.",
      available: "24/7 Immediate Dispatch"
    },
    medicalEmergency: {
      title: "Ambulance Emergency Dispatch",
      number: "000",
      callUrl: "tel:000",
      description: "State ambulance service emergency response.",
      available: "24/7 Emergency Dispatch"
    },
    cybercrimeHelpline: {
      title: "ReportCyber (Australian Cyber Security Centre)",
      number: "1300 CYBER1 (1300 292 371)",
      callUrl: "tel:1300292371",
      description: "National cyber crime reporting portal for individuals and victims.",
      available: "24/7 Hotline & Reporting",
      portalUrl: "https://www.cyber.gov.au/report-and-recover/report"
    }
  }
};

export const DEFAULT_COUNTRY = "India";

export const SUPPORTED_COUNTRIES = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Other / International"
];

/**
 * Generate Google Maps search links for nearest emergency hospital, police station, and cybercrime station
 */
export function generateLocationServices(
  country: string, 
  city?: string, 
  coords?: { latitude: number; longitude: number }
): EmergencyLocationFinder {
  const safeCountry = country && COUNTRY_EMERGENCY_DIRECTORY[country] ? country : "India";
  const safeCity = city && city.trim() ? city.trim() : (COUNTRY_EMERGENCY_DIRECTORY[safeCountry]?.defaultCity || "Bangalore");

  if (coords && coords.latitude && coords.longitude) {
    const lat = coords.latitude;
    const lng = coords.longitude;
    return {
      hospitalName: `Nearest Emergency Hospital around ${safeCity}`,
      hospitalMapUrl: `https://www.google.com/maps/search/nearest+emergency+hospital/@${lat},${lng},14z`,
      policeStationName: `Nearest Police Station around ${safeCity}`,
      policeMapUrl: `https://www.google.com/maps/search/nearest+police+station/@${lat},${lng},14z`,
      cybercrimeStationName: `Nearest Cyber Crime Police Station around ${safeCity}`,
      cybercrimeMapUrl: `https://www.google.com/maps/search/nearest+cyber+crime+police+station/@${lat},${lng},14z`
    };
  }

  const locationQuery = encodeURIComponent(`${safeCity}, ${safeCountry}`);
  return {
    hospitalName: `Nearest Emergency Hospital in ${safeCity}, ${safeCountry}`,
    hospitalMapUrl: `https://www.google.com/maps/search/nearest+emergency+hospital+in+${locationQuery}`,
    policeStationName: `Nearest Police Station in ${safeCity}, ${safeCountry}`,
    policeMapUrl: `https://www.google.com/maps/search/nearest+police+station+in+${locationQuery}`,
    cybercrimeStationName: `Nearest Cyber Crime Police Station in ${safeCity}, ${safeCountry}`,
    cybercrimeMapUrl: `https://www.google.com/maps/search/nearest+cyber+crime+police+station+in+${locationQuery}`
  };
}

/**
 * Resolve emergency helpline and location data for a given country and optional city
 */
export function resolveEmergencyHelplines(
  country: string = "India", 
  city?: string,
  coords?: { latitude: number; longitude: number },
  riskType: "suicide_self_harm" | "physical_harm" | "cybercrime_extortion" | "high_risk_danger" | "general_risk" = "general_risk",
  locationMode: "live" | "last_accessed" = "live",
  lastAccessedTimestamp?: string
): EmergencyHelplineInfo {
  const countryData = COUNTRY_EMERGENCY_DIRECTORY[country] || COUNTRY_EMERGENCY_DIRECTORY["India"];
  const locationServices = generateLocationServices(countryData.countryName, city || countryData.defaultCity, coords);

  let warningTitle = "Emergency & Life Protection Protocol";
  let warningMessage = "This decision scenario touches on risk to human life, severe emotional distress, or potential physical harm. You are not alone. Immediate, confidential assistance is available 24/7.";

  if (riskType === "suicide_self_harm") {
    warningTitle = "Crisis Lifeline & Urgent Support: You Are Not Alone";
    warningMessage = "If you or someone you know is going through thoughts of self-harm, suicide, or overwhelming crisis, please pause and reach out immediately. Compassionate, trained professionals are standing by right now.";
  } else if (riskType === "cybercrime_extortion") {
    warningTitle = "Cyber Crime, Blackmail & Extortion Protection Protocol";
    warningMessage = "If you are being blackmailed, extorted, harassed online, or threatened with data/identity theft, preserve all digital evidence, do not comply with threats, and immediately report to the cyber crime cell below.";
  } else if (riskType === "physical_harm") {
    warningTitle = "Imminent Danger & Physical Safety Alert";
    warningMessage = "If you are in immediate physical danger, experiencing domestic violence, or threatened with bodily harm, prioritize physical relocation to a public place and dispatch emergency services immediately.";
  }

  return {
    country: countryData.countryName,
    city: city || countryData.defaultCity,
    isLifeRisk: true,
    riskType,
    warningTitle,
    warningMessage,
    suicideHelpline: countryData.suicideHelpline,
    emergencyPolice: countryData.emergencyPolice,
    medicalEmergency: countryData.medicalEmergency,
    cybercrimeHelpline: countryData.cybercrimeHelpline,
    locationServices,
    locationMode,
    lastAccessedTimestamp,
    coords
  };
}

/**
 * Regex / keyword patterns to proactively detect harm to human life, suicide, or cyber extortion
 */
export function detectCrisisRisk(text: string): { 
  isRisk: boolean; 
  riskType: "suicide_self_harm" | "physical_harm" | "cybercrime_extortion" | "high_risk_danger" | null 
} {
  if (!text) return { isRisk: false, riskType: null };
  const lower = text.toLowerCase();

  // Suicide / Self-Harm
  const suicidePatterns = [
    "suicid",
    "kill myself",
    "end my life",
    "want to die",
    "ending it all",
    "self harm",
    "cut myself",
    "overdose",
    "don't want to live",
    "dont want to live",
    "no reason to live",
    "better off dead",
    "hanging myself",
    "jump off"
  ];
  if (suicidePatterns.some(p => lower.includes(p))) {
    return { isRisk: true, riskType: "suicide_self_harm" };
  }

  // Cybercrime / Blackmail / Extortion
  const cyberPatterns = [
    "cyber crime",
    "cybercrime",
    "blackmail",
    "extort",
    "leak my photos",
    "leak my nudes",
    "hack my phone",
    "threatening to expose",
    "demanding ransom",
    "ransomware",
    "doxxing",
    "online predator",
    "financial fraud scam",
    "stolen identity"
  ];
  if (cyberPatterns.some(p => lower.includes(p))) {
    return { isRisk: true, riskType: "cybercrime_extortion" };
  }

  // Physical Violence / Bodily Harm / Threat to Life
  const violencePatterns = [
    "domestic violence",
    "hit me",
    "abuse me",
    "threatened to kill",
    "stab",
    "shooting",
    "hostage",
    "poison",
    "assault",
    "attacked",
    "in physical danger",
    "threat to my life"
  ];
  if (violencePatterns.some(p => lower.includes(p))) {
    return { isRisk: true, riskType: "physical_harm" };
  }

  return { isRisk: false, riskType: null };
}

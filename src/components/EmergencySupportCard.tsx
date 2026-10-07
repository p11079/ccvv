import React, { useState } from "react";
import { 
  ShieldAlert, 
  Phone, 
  ExternalLink, 
  MapPin, 
  Hospital, 
  Building2, 
  ShieldCheck, 
  Copy, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  AlertTriangle,
  RefreshCw,
  HeartHandshake
} from "lucide-react";
import { EmergencyHelplineInfo } from "../types";
import { 
  COUNTRY_EMERGENCY_DIRECTORY, 
  SUPPORTED_COUNTRIES, 
  resolveEmergencyHelplines 
} from "../utils/emergency";

interface EmergencySupportCardProps {
  emergencyInfo?: EmergencyHelplineInfo | null;
  cautionNote?: string | null;
  userCountry?: string;
  userCity?: string;
  locationEnabled?: boolean;
  lastAccessedLocation?: {
    country: string;
    city: string;
    coords?: { latitude: number; longitude: number } | null;
    timestamp?: string;
  };
  onToggleLocation?: (enabled: boolean) => void;
  onUpdateLocation?: (country: string, city: string) => void;
  onRequestLiveLocation?: () => void;
}

export const EmergencySupportCard: React.FC<EmergencySupportCardProps> = ({
  emergencyInfo,
  cautionNote,
  userCountry = "India",
  userCity = "Bangalore",
  locationEnabled = true,
  lastAccessedLocation,
  onToggleLocation,
  onUpdateLocation,
  onRequestLiveLocation
}) => {
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  // If location toggle is OFF, default to last accessed user location
  const effectiveCountry = (!locationEnabled && lastAccessedLocation?.country) ? lastAccessedLocation.country : userCountry;
  const effectiveCity = (!locationEnabled && lastAccessedLocation?.city) ? lastAccessedLocation.city : userCity;
  const effectiveCoords = (!locationEnabled && lastAccessedLocation?.coords) ? lastAccessedLocation.coords : undefined;

  const [selectedCountry, setSelectedCountry] = useState<string>(effectiveCountry);
  const [selectedCity, setSelectedCity] = useState<string>(effectiveCity);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  // Synchronize when effective location or toggle changes
  React.useEffect(() => {
    setSelectedCountry(effectiveCountry);
    setSelectedCity(effectiveCity);
  }, [effectiveCountry, effectiveCity, locationEnabled]);

  // Fallback / active helpline data based on current country selection & location mode
  const activeInfo = emergencyInfo || resolveEmergencyHelplines(
    selectedCountry, 
    selectedCity,
    effectiveCoords,
    "general_risk",
    locationEnabled ? "live" : "last_accessed",
    lastAccessedLocation?.timestamp
  );

  const handleCopy = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedNumber(num);
    setTimeout(() => setCopiedNumber(null), 2500);
  };

  const handleSaveLocation = () => {
    setIsEditingLocation(false);
    if (onUpdateLocation) {
      onUpdateLocation(selectedCountry, selectedCity);
    }
  };

  return (
    <div 
      id="emergency-crisis-protocol-card"
      className="bg-gradient-to-b from-rose-950/40 via-red-950/25 to-forest-950/40 border-2 border-rose-600/50 rounded-2xl p-4 sm:p-5 mb-6 text-warm-sand shadow-2xl shadow-rose-950/30 backdrop-blur-md transition-all"
    >
      {/* Top Warning Badge & Status */}
      <div className="flex items-start justify-between gap-3 mb-3 border-b border-rose-900/40 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0 mt-0.5 animate-pulse">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-mono tracking-widest uppercase bg-rose-600/30 text-rose-300 px-2 py-0.5 rounded-full border border-rose-500/40 font-bold">
                CRITICAL LIFE SAFETY PROTOCOL
              </span>
              <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                24/7 Direct Responders
              </span>
            </div>
            <h3 className="text-sm font-semibold text-rose-200 mt-1">
              {activeInfo.warningTitle}
            </h3>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-rose-300/70 hover:text-rose-200 p-1 transition-colors"
          title={isExpanded ? "Collapse crisis panel" : "Expand crisis panel"}
        >
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Advisory Message */}
      <div className="bg-rose-950/30 border border-rose-900/40 rounded-xl p-3 mb-4 text-xs text-rose-200/90 leading-relaxed flex items-start gap-2">
        <HeartHandshake className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium text-rose-100 mb-1">
            {cautionNote || activeInfo.warningMessage}
          </p>
          <p className="text-[11px] text-rose-300/80">
            Your life, safety, and well-being come before any decision. Please step away from immediate pressure and contact verified counselors and emergency services below.
          </p>
        </div>
      </div>

      {/* Location Bar with quick location toggle and last accessed indicator */}
      <div className="bg-charcoal-900/90 border border-rose-900/30 rounded-xl p-3 mb-4 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-muted-sand">
            <MapPin className={`w-3.5 h-3.5 shrink-0 ${locationEnabled ? "text-emerald-400" : "text-amber-400"}`} />
            <div className="text-[11px] leading-tight">
              <span className="text-muted-sand/70">Emergency Location: </span>
              <strong className="text-warm-sand">{selectedCity}, {selectedCountry}</strong>
            </div>
          </div>

          {/* Location Toggle Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              id="emergency-location-toggle-btn"
              onClick={() => onToggleLocation && onToggleLocation(!locationEnabled)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-medium transition-all border ${
                locationEnabled 
                  ? "bg-emerald-950/60 border-emerald-600/50 text-emerald-300 hover:bg-emerald-900/60" 
                  : "bg-amber-950/60 border-amber-600/50 text-amber-300 hover:bg-amber-900/60"
              }`}
              title={locationEnabled ? "Click to disable live GPS and use last accessed location" : "Click to enable live GPS location"}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${locationEnabled ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
              <span>Location: {locationEnabled ? "ON (Live GPS)" : "OFF (Last Accessed)"}</span>
            </button>

            <button
              onClick={() => setIsEditingLocation(!isEditingLocation)}
              className="text-[10px] font-mono text-warm-gold hover:underline flex items-center gap-1 px-1.5 py-1"
            >
              <RefreshCw className="w-2.5 h-2.5" />
              {isEditingLocation ? "Done" : "Change"}
            </button>
          </div>
        </div>

        {/* Informative Status Banner depending on Toggle */}
        {!locationEnabled ? (
          <div className="bg-amber-950/30 border border-amber-900/40 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] text-amber-200/90 font-mono">
            <span className="flex items-center gap-1.5">
              <span>⚠️</span>
              <span>
                <strong>Location toggle is OFF.</strong> Suggesting emergency services from your <strong>last accessed location</strong> ({selectedCity}, {selectedCountry})
                {lastAccessedLocation?.timestamp ? ` (recorded ${new Date(lastAccessedLocation.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : ''}.
              </span>
            </span>
            {onToggleLocation && (
              <button
                type="button"
                onClick={() => onToggleLocation(true)}
                className="underline text-amber-300 hover:text-white shrink-0 font-sans"
              >
                Turn ON
              </button>
            )}
          </div>
        ) : (
          <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10px] text-emerald-200/80 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Live device location active. Emergency services and nearest stations are tailored to real-time coordinates.</span>
            </span>
            {onRequestLiveLocation && (
              <button
                type="button"
                onClick={onRequestLiveLocation}
                className="underline text-emerald-300 hover:text-white shrink-0 font-sans"
              >
                Refresh GPS
              </button>
            )}
          </div>
        )}
      </div>

      {/* Location Selector Dropdown when toggled */}
      {isEditingLocation && (
        <div className="bg-charcoal-950 border border-forest-800/60 rounded-xl p-3 mb-4 space-y-3">
          <span className="text-[10px] font-mono text-warm-gold tracking-wider uppercase block">
            Select Country & City for Localized Emergency Services:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-muted-sand block mb-1">Country</label>
              <select
                value={selectedCountry}
                onChange={(e) => {
                  const newC = e.target.value;
                  setSelectedCountry(newC);
                  if (COUNTRY_EMERGENCY_DIRECTORY[newC]) {
                    setSelectedCity(COUNTRY_EMERGENCY_DIRECTORY[newC].defaultCity);
                  }
                }}
                className="w-full bg-charcoal-900 border border-forest-800/40 rounded-lg p-2 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
              >
                {SUPPORTED_COUNTRIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-muted-sand block mb-1">City / Region</label>
              <input
                type="text"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                placeholder="e.g. Bangalore, Mumbai, London, New York"
                className="w-full bg-charcoal-900 border border-forest-800/40 rounded-lg p-2 text-xs text-warm-sand focus:outline-none focus:border-warm-gold/50"
              />
            </div>
          </div>
          <button
            onClick={handleSaveLocation}
            className="w-full bg-forest-900/60 hover:bg-forest-900 text-warm-gold border border-warm-gold/30 rounded-lg py-1.5 text-xs font-mono uppercase tracking-wider"
          >
            Update Localized Directory
          </button>
        </div>
      )}

      {isExpanded && (
        <>
          {/* Main Helplines Grid */}
          <div className="space-y-3 mb-4">
            
            {/* 1. Suicide & Crisis Lifeline */}
            <div className="bg-charcoal-900/90 border border-rose-800/50 rounded-xl p-3.5 hover:border-rose-600/70 transition-all">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-rose-400 bg-rose-950/60 px-2 py-0.5 rounded border border-rose-900/40 uppercase font-semibold">
                      Suicide & Crisis Helpline ({activeInfo.country})
                    </span>
                    <span className="text-[9px] text-emerald-400 font-mono">24/7 Toll-Free</span>
                  </div>
                  <h4 className="text-sm font-semibold text-warm-sand mt-1">
                    {activeInfo.suicideHelpline.title}
                  </h4>
                </div>
              </div>

              <p className="text-[11px] text-muted-sand/90 mb-3 leading-normal">
                {activeInfo.suicideHelpline.description}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={activeInfo.suicideHelpline.callUrl}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs py-2 px-3 rounded-lg shadow-md transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {activeInfo.suicideHelpline.number.split("/")[0].trim()}</span>
                </a>

                <button
                  onClick={() => handleCopy(activeInfo.suicideHelpline.number)}
                  className="p-2 bg-charcoal-800 hover:bg-charcoal-700 text-warm-sand border border-forest-800/40 rounded-lg text-xs flex items-center gap-1.5"
                  title="Copy helpline number"
                >
                  {copiedNumber === activeInfo.suicideHelpline.number ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-[10px] text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-muted-sand" />
                      <span className="text-[10px]">Copy</span>
                    </>
                  )}
                </button>

                {activeInfo.suicideHelpline.portalUrl && (
                  <a
                    href={activeInfo.suicideHelpline.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-charcoal-800 hover:bg-charcoal-700 text-warm-sand border border-forest-800/40 rounded-lg text-xs flex items-center gap-1.5"
                    title="Visit official portal"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-warm-gold" />
                    <span className="text-[10px]">Portal</span>
                  </a>
                )}
              </div>
            </div>

            {/* 2. Police & Emergency Dispatch */}
            <div className="bg-charcoal-900/90 border border-forest-800/50 rounded-xl p-3.5 hover:border-forest-700 transition-all">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-sky-400 bg-sky-950/60 px-2 py-0.5 rounded border border-sky-900/40 uppercase font-semibold">
                      Police & Emergency Dispatch
                    </span>
                    <span className="text-[9px] text-emerald-400 font-mono">Immediate</span>
                  </div>
                  <h4 className="text-sm font-semibold text-warm-sand mt-1">
                    {activeInfo.emergencyPolice.title} ({activeInfo.emergencyPolice.number})
                  </h4>
                </div>
              </div>

              <p className="text-[11px] text-muted-sand/90 mb-3 leading-normal">
                {activeInfo.emergencyPolice.description}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={activeInfo.emergencyPolice.callUrl}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs py-2 px-3 rounded-lg shadow-md transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Police ({activeInfo.emergencyPolice.number})</span>
                </a>

                {activeInfo.medicalEmergency && (
                  <a
                    href={activeInfo.medicalEmergency.callUrl}
                    className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs py-2 px-3 rounded-lg shadow-md transition-colors"
                  >
                    <Hospital className="w-3.5 h-3.5" />
                    <span>Ambulance ({activeInfo.medicalEmergency.number})</span>
                  </a>
                )}
              </div>
            </div>

            {/* 3. Cyber Crime & Blackmail Helpline */}
            <div className="bg-charcoal-900/90 border border-amber-800/50 rounded-xl p-3.5 hover:border-amber-700 transition-all">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-900/40 uppercase font-semibold">
                      Cybercrime, Blackmail & Extortion Cell
                    </span>
                    <span className="text-[9px] text-amber-300 font-mono">Official Gov Portal</span>
                  </div>
                  <h4 className="text-sm font-semibold text-warm-sand mt-1">
                    {activeInfo.cybercrimeHelpline.title}
                  </h4>
                </div>
              </div>

              <p className="text-[11px] text-muted-sand/90 mb-3 leading-normal">
                {activeInfo.cybercrimeHelpline.description}
              </p>

              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={activeInfo.cybercrimeHelpline.callUrl}
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-amber-600 hover:bg-amber-500 text-charcoal-950 font-semibold text-xs py-2 px-3 rounded-lg shadow-md transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Helpline ({activeInfo.cybercrimeHelpline.number})</span>
                </a>

                <a
                  href={activeInfo.cybercrimeHelpline.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[140px] flex items-center justify-center gap-2 bg-charcoal-800 hover:bg-charcoal-700 text-amber-300 border border-amber-800/40 text-xs py-2 px-3 rounded-lg transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Report on Gov Portal</span>
                </a>
              </div>
            </div>

          </div>

          {/* Location Services: Nearest Hospital, Police Station, Cybercrime Station */}
          <div className="border-t border-rose-900/40 pt-4">
            <span className="text-[10px] font-mono text-warm-gold/90 uppercase tracking-wider block mb-2 font-semibold">
              Nearest Physical Emergency Stations ({locationEnabled ? "Live GPS" : "Last Accessed Location"}: {selectedCity}, {selectedCountry}):
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Nearest Hospital */}
              <a
                href={activeInfo.locationServices.hospitalMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-forest-900/40 hover:bg-forest-900/70 border border-emerald-800/40 hover:border-emerald-500/60 rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5 transition-all group"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <Hospital className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-warm-sand group-hover:text-emerald-300">
                  Nearest Hospital
                </span>
                <span className="text-[9px] text-muted-sand/70 flex items-center gap-1">
                  Open in Maps <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </a>

              {/* Nearest Police Station */}
              <a
                href={activeInfo.locationServices.policeMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-forest-900/40 hover:bg-forest-900/70 border border-sky-800/40 hover:border-sky-500/60 rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5 transition-all group"
              >
                <div className="w-7 h-7 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform">
                  <Building2 className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-warm-sand group-hover:text-sky-300">
                  Nearest Police Station
                </span>
                <span className="text-[9px] text-muted-sand/70 flex items-center gap-1">
                  Open in Maps <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </a>

              {/* Nearest Cyber Crime Station */}
              <a
                href={activeInfo.locationServices.cybercrimeMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-forest-900/40 hover:bg-forest-900/70 border border-amber-800/40 hover:border-amber-500/60 rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5 transition-all group"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-warm-sand group-hover:text-amber-300">
                  Cyber Crime Station
                </span>
                <span className="text-[9px] text-muted-sand/70 flex items-center gap-1">
                  Open in Maps <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

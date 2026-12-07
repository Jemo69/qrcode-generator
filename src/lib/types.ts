export type CodeType = "url" | "text" | "wifi" | "email" | "phone";
export type EcLevel = "L" | "M" | "Q" | "H";
export type LogoChoice = "none" | "church" | "cashapp" | "custom";

export interface Campaign {
  id: string;
  name: string;
  target_url: string;
  created_at: number;
  archived: number;
}

export interface Code {
  id: string;
  campaign_id: string | null;
  campaign_name: string | null;
  label: string;
  type: CodeType;
  content: string;
  fg: string;
  bg: string;
  modules: number;
  ec: EcLevel;
  logo: LogoChoice;
  logo_url: string | null;
  created_at: number;
  scans: number;
  last_scan_at: number | null;
}

export interface QrOptions {
  fg: string;
  bg: string;
  modules: number;
  ec: EcLevel;
  logo: LogoChoice;
  logoImage: HTMLImageElement | null;
}

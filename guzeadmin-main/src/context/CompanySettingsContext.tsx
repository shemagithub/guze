import { createContext, useContext, useEffect, useMemo, useState } from "react";
// @ts-ignore
import CompanySettingsService from "../services/companySettingsService";
import { getStoredToken, setStoredToken } from "../utils/auth";

type SocialLink = { username?: string; url?: string; phone?: string };
type CompanySettings = {
  companyName: string;
  companyTagline?: string;
  logoUrl?: string;
  contactInfo?: Record<string, any>;
  socialMedia?: {
    whatsapp?: SocialLink;
    instagram?: SocialLink;
    facebook?: SocialLink;
    twitter?: SocialLink;
    linkedin?: SocialLink;
  };
  raw?: any;
};

type ContextValue = {
  settings: CompanySettings | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setLocal: (partial: Partial<CompanySettings>) => void;
};

const CompanySettingsContext = createContext<ContextValue | undefined>(undefined);

export const CompanySettingsProvider = ({ children }: { children: any }) => {
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mapResponseToSettings = (resp: any): CompanySettings => {
    const data = resp?.data || resp || {};
    const s = data.settings || {};
    const basic = s.basic_info || {};
    const branding = s.branding || {};
    const contactInfo = data.contactInfo || {};
    const social = data.socialMedia || {};

    return {
      companyName: basic.company_name?.value || "GUZE",
      companyTagline: basic.company_tagline?.value,
      logoUrl: branding.company_logo_url?.value || s.company_logo_url?.value || undefined,
      contactInfo,
      socialMedia: {
        whatsapp: social.whatsapp ? { phone: social.whatsapp.username || social.whatsapp.url } : undefined,
        instagram: social.instagram ? { username: social.instagram.username, url: social.instagram.url } : undefined,
        facebook: social.facebook ? { username: social.facebook.username, url: social.facebook.url } : undefined,
        twitter: social.twitter ? { username: social.twitter.username, url: social.twitter.url } : undefined,
        linkedin: social.linkedin ? { username: social.linkedin.username, url: social.linkedin.url } : undefined,
      },
      raw: data,
    };
  };

  const mapPublicResponseToSettings = (resp: any): CompanySettings => {
    const data = resp?.data || resp || {};
    const name = data?.company_name || data?.name || data?.settings?.company_name;
    const logo =
      data?.company_logo_url ||
      data?.logo_url ||
      data?.logo ||
      data?.settings?.logo_url ||
      data?.settings?.logo;

    return {
      companyName: typeof name === "string" && name.trim() ? name : "GUZE",
      logoUrl: typeof logo === "string" && logo.trim() ? logo : undefined,
      raw: data,
    };
  };

  const refresh = async () => {
    let token = getStoredToken();
    try {
      setLoading(true);
      setError(null);
      let resp;
      try {
        resp = token
          ? await CompanySettingsService.getCompanyProfile()
          : await CompanySettingsService.getPublicBasic();
      } catch (e: any) {
        if (token && (e?.status === 401 || String(e?.message || "").includes("401"))) {
          setStoredToken(null);
          token = null;
          resp = await CompanySettingsService.getPublicBasic();
        } else {
          throw e;
        }
      }
      const mapped = token ? mapResponseToSettings(resp) : mapPublicResponseToSettings(resp);
      setSettings(mapped);
    } catch (e: any) {
      if (token) {
        setError(e?.message || "Failed to load company settings");
      }
    } finally {
      setLoading(false);
    }
  };

  const setLocal = (partial: Partial<CompanySettings>) => {
    setSettings((prev) => ({ ...(prev || {} as any), ...(partial as any) }));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<ContextValue>(() => ({ settings, loading, error, refresh, setLocal }), [settings, loading, error]);

  return (
    <CompanySettingsContext.Provider value={value}>
      {children}
    </CompanySettingsContext.Provider>
  );
};

export const useCompanySettings = () => {
  const ctx = useContext(CompanySettingsContext);
  if (!ctx) throw new Error("useCompanySettings must be used within CompanySettingsProvider");
  return ctx;
};



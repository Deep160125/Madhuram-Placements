/**
 * Central runtime configuration derived strictly from Vite environment variables.
 * Do not place secret keys or private API credentials in frontend code.
 */
const env = import.meta.env;

const cleanValue = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const rawOwnerWhatsapp = cleanValue(env.VITE_OWNER_WHATSAPP);
const isValidWhatsappNumber = (num: string): boolean =>
  Boolean(num) && !num.includes('X') && /^\d{10,15}$/.test(num);

export const siteConfig = {
  brandName: 'Madhuram Jobs',
  brandTagline: 'CAREER PARTNERS',
  establishedYear: 2015,
  siteUrl: cleanValue(env.VITE_SITE_URL) || 'https://example.com',
  // Configurable contact placeholders — never invent real phone/email/address values
  contact: {
    phone: cleanValue(env.VITE_CONTACT_PHONE),
    phonePlaceholder: 'Phone number to be configured',
    email: cleanValue(env.VITE_CONTACT_EMAIL),
    emailPlaceholder: 'Email address to be configured',
    address: cleanValue(env.VITE_OFFICE_ADDRESS) || 'Office address placeholder, Vadodara, Gujarat, India',
    hours: 'Mon – Sat · 9:30 AM – 6:30 PM IST',
    whatsappNumber: isValidWhatsappNumber(rawOwnerWhatsapp) ? rawOwnerWhatsapp : '',
    hasWhatsapp: isValidWhatsappNumber(rawOwnerWhatsapp),
  },
  // Future integration URLs — left empty until documentation & worker URL are provided
  integrations: {
    crmApiBaseUrl: cleanValue(env.VITE_CRM_API_BASE_URL) || cleanValue(env.VITE_API_BASE_URL),
    hirerWorkerUrl: cleanValue(env.VITE_HIRER_WORKER_URL),
  },
  // Optional SEO & Analytics hooks — left empty until real IDs are provided
  analytics: {
    gaMeasurementId: cleanValue(env.VITE_GA_MEASUREMENT_ID),
    gscVerification: cleanValue(env.VITE_GSC_VERIFICATION),
  },
  social: {
    linkedin: cleanValue(env.VITE_SOCIAL_LINKEDIN),
    instagram: cleanValue(env.VITE_SOCIAL_INSTAGRAM),
    facebook: cleanValue(env.VITE_SOCIAL_FACEBOOK),
    youtube: cleanValue(env.VITE_SOCIAL_YOUTUBE),
    x: cleanValue(env.VITE_SOCIAL_X),
  },
} as const;

export const isCrmConfigured = (): boolean => Boolean(siteConfig.integrations.crmApiBaseUrl);
export const isHirerWorkerConfigured = (): boolean =>
  Boolean(siteConfig.integrations.hirerWorkerUrl);

export const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'] as const;
export const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_SAVED_CVS = 4;

export const formatDisplayPhone = (): string => {
  const raw = siteConfig.contact.phone;
  if (!raw) return siteConfig.contact.phonePlaceholder;
  return raw.startsWith('+') ? raw : `+${raw}`;
};

export const buildTelUrl = (): string | null => {
  const raw = siteConfig.contact.phone;
  if (!raw) return null;
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (!cleaned) return null;
  return `tel:${cleaned.startsWith('+') ? cleaned : `+${cleaned}`}`;
};

export const buildMailtoUrl = (subject?: string, body?: string): string | null => {
  const email = siteConfig.contact.email;
  if (!email) return null;
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  const qs = params.toString();
  return qs ? `mailto:${email}?${qs}` : `mailto:${email}`;
};

export const buildWhatsappChatUrl = (message: string): string | null => {
  if (!siteConfig.contact.hasWhatsapp) return null;
  return `https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent(message)}`;
};

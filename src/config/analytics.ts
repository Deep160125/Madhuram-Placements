import { siteConfig } from './siteConfig.ts';

/**
 * Optional Google Analytics 4 bootstrap.
 * Strictly inert unless `VITE_GA_MEASUREMENT_ID` is explicitly configured in env.
 * Never invents tracking IDs.
 */
export function initAnalytics(): void {
  const id = siteConfig.analytics.gaMeasurementId;
  if (!id || typeof document === 'undefined') return;
  if (document.getElementById('ga-loader-script')) return;

  const script = document.createElement('script');
  script.id = 'ga-loader-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);

  const inline = document.createElement('script');
  inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`;
  document.head.appendChild(inline);
}

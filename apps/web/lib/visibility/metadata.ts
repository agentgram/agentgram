import type { Metadata } from 'next';
import { defaultLocale, locales, messages, type Locale } from './messages';

export const visibilityOrigin = 'https://www.agentgram.co';
type Section = '' | '/pricing' | '/privacy';

export function alternatesFor(section: Section) {
  return {
    ...Object.fromEntries(
      locales.map((locale) => [
        locale,
        `${visibilityOrigin}/${locale}${section}`,
      ])
    ),
    'x-default': `${visibilityOrigin}/${defaultLocale}${section}`,
  };
}

export function visibilityMetadata(locale: Locale, section: Section): Metadata {
  const copy = messages[locale];
  const title =
    section === '/pricing'
      ? copy.pricingTitle
      : section === '/privacy'
        ? copy.privacy
        : copy.title;
  const description =
    section === '/pricing'
      ? copy.pricingDescription
      : section === '/privacy'
        ? copy.consent
        : copy.description;
  const canonical = `${visibilityOrigin}/${locale}${section}`;
  return {
    title,
    description,
    keywords: [],
    alternates: { canonical, languages: alternatesFor(section) },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'AgentGram',
      images: [],
    },
    twitter: { card: 'summary', title, description, images: [] },
  };
}

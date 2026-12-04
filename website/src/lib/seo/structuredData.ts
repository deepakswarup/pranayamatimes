import { siteConfig } from "@/config/site";

const SITE_SAME_AS = [
  "https://app.pranayamatimes.org",
  "https://smwr.org",
  "https://smwr.org/retreats/",
];

export function buildRootStructuredData() {
  const siteUrl = siteConfig.url.replace(/\/+$/, "");
  const orgId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: siteConfig.name,
        alternateName: "Pranayama Times Breathwork Platform",
        url: siteUrl,
        description: siteConfig.description,
        email: siteConfig.contact.email,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/still-mountain-logo.png`,
          width: 512,
          height: 512,
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: siteConfig.contact.email,
            url: `${siteUrl}/contact`,
            availableLanguage: ["English"],
          },
        ],
        areaServed: "Worldwide",
        sameAs: SITE_SAME_AS,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: siteConfig.name,
        alternateName: "Pranayama Times Breathwork Platform",
        url: siteUrl,
        description: siteConfig.description,
        inLanguage: "en",
        publisher: {
          "@id": orgId,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#timer-app`,
        name: "Pranayama Timer",
        applicationCategory: "HealthApplication",
        operatingSystem: "Web, iOS, Android",
        url: siteConfig.appUrl.startsWith("http")
          ? siteConfig.appUrl
          : `${siteUrl}${siteConfig.appUrl}`,
        description:
          "Distraction-free guided pranayama breathing timer and audio yoga nidra web application.",
        isAccessibleForFree: true,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        },
        provider: {
          "@id": orgId,
        },
      },
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        url: siteUrl,
        name: `${siteConfig.name} — ${siteConfig.tagline}`,
        description: siteConfig.description,
        isPartOf: {
          "@id": websiteId,
        },
        about: {
          "@id": orgId,
        },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: `${siteUrl}/images/still-mountain-logo.png`,
        },
      },
    ],
  };
}

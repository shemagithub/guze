export const SITE_URL = 'https://guzekustomz.com';
export const SITE_NAME = 'GUZE Kustomz';
export const SITE_TAGLINE = 'Custom Art, Fashion & Design in Kigali';
export const DEFAULT_DESCRIPTION =
  'GUZE Kustomz — custom shoes, fashion design, art supplies, and creative services in Kigali, Rwanda. Order bespoke designs, shop the store, or book a painting session.';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;
export const LOGO_URL = `${SITE_URL}/logo.png`;
export const CONTACT = {
  email: 'support@guzekustomz.com',
  phone: '+250781532922',
  whatsapp: '+250 781 532 922',
  location: 'Kigali, Rwanda',
};

/** Public routes included in sitemap.xml (generated at build time). */
export const PUBLIC_ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/store', changefreq: 'daily', priority: '0.9' },
  { path: '/custom-order', changefreq: 'monthly', priority: '0.9' },
  { path: '/artgallery', changefreq: 'weekly', priority: '0.8' },
  { path: '/services', changefreq: 'monthly', priority: '0.8' },
  { path: '/guzequill', changefreq: 'weekly', priority: '0.7' },
  { path: '/guzequill-gallery', changefreq: 'weekly', priority: '0.6' },
  { path: '/book', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  { path: '/aboutus', changefreq: 'monthly', priority: '0.6' },
  { path: '/faq', changefreq: 'monthly', priority: '0.6' },
  { path: '/help', changefreq: 'monthly', priority: '0.6' },
  { path: '/returns', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/legal', changefreq: 'yearly', priority: '0.3' },
];

export function absoluteUrl(path = '/') {
  if (!path || path === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: 'GUZE',
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_URL,
      width: 512,
      height: 512,
    },
    image: DEFAULT_OG_IMAGE,
    description: DEFAULT_DESCRIPTION,
    email: CONTACT.email,
    telephone: CONTACT.phone,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kigali',
      addressCountry: 'RW',
    },
    sameAs: [
      'https://www.instagram.com/guzekustomz',
    ],
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: DEFAULT_DESCRIPTION,
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/store?search={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** Local business schema — helps Google understand location & contact. */
export function buildLocalBusinessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': `${SITE_URL}/#store`,
    name: SITE_NAME,
    image: DEFAULT_OG_IMAGE,
    url: SITE_URL,
    telephone: CONTACT.phone,
    email: CONTACT.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kigali',
      addressCountry: 'RW',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: -1.9441,
      longitude: 30.0619,
    },
    priceRange: '$$',
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:30',
        closes: '19:30',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: 'Saturday',
        opens: '10:00',
        closes: '18:00',
      },
    ],
  };
}

/** BreadcrumbList for search result breadcrumbs (Google SEO Starter Guide). */
export function buildBreadcrumbSchema(items = []) {
  if (!items.length) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: absoluteUrl(item.path) } : {}),
    })),
  };
}

/** FAQPage schema for rich FAQ results. */
export function buildFaqSchema(faqs = []) {
  if (!faqs.length) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHomeSchemas() {
  return [
    buildOrganizationSchema(),
    buildWebSiteSchema(),
    buildLocalBusinessSchema(),
    buildProductItemListSchema(),
  ];
}

/** Main catalog items shown on the homepage — each Product must include offers (Google requirement). */
export const CATALOG_PRODUCTS = [
  {
    name: 'Custom Sneakers',
    description:
      'Hand-painted and bespoke custom sneaker designs. Personalize your footwear with unique GUZE Kustomz artwork in Kigali, Rwanda.',
    url: '/custom-order',
    image: `${SITE_URL}/og-image.png`,
    lowPrice: '35000',
    highPrice: '250000',
  },
  {
    name: 'Fashion Design Services',
    description:
      'Custom fashion design and bespoke clothing services tailored to your style, size, and creative vision.',
    url: '/custom-order',
    image: `${SITE_URL}/og-image.png`,
    lowPrice: '50000',
    highPrice: '500000',
  },
  {
    name: 'Art Supplies',
    description:
      'Premium art supplies for beginners and professionals — paints, brushes, canvas, sketchbooks, and more from GUZE Kustomz.',
    url: '/store',
    image: `${SITE_URL}/og-image.png`,
    lowPrice: '5000',
    highPrice: '150000',
  },
  {
    name: 'Custom Art Services',
    description:
      'Original artwork, creative commissions, gallery pieces, and custom art projects from GUZE Kustomz artists.',
    url: '/artgallery',
    image: `${SITE_URL}/og-image.png`,
    lowPrice: '25000',
    highPrice: '1000000',
  },
];

function buildProductOffer(product) {
  return {
    '@type': 'AggregateOffer',
    priceCurrency: 'RWF',
    lowPrice: product.lowPrice,
    highPrice: product.highPrice,
    offerCount: 1,
    availability: 'https://schema.org/InStock',
    url: absoluteUrl(product.url),
    seller: { '@id': `${SITE_URL}/#organization` },
  };
}

export function buildProductSchema(product) {
  return {
    '@type': 'Product',
    '@id': `${SITE_URL}/#product-${product.name.toLowerCase().replace(/\s+/g, '-')}`,
    name: product.name,
    description: product.description,
    image: product.image,
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    offers: buildProductOffer(product),
  };
}

/** ItemList of products/services for homepage rich results. */
export function buildProductItemListSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${SITE_NAME} Products & Services`,
    itemListElement: CATALOG_PRODUCTS.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: buildProductSchema(product),
    })),
  };
}

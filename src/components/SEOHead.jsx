import React, { useEffect } from 'react';

/**
 * Dynamic SEO & Schema.org Structured Data Component for Y.G Brand (yghing.com)
 */
export default function SEOHead({
  title = 'Y.G® | Best Asafoetida (Hing) & Health Mix Manufacturer Since 1932',
  description = 'Buy 100% pure Asafoetida (Hing Powder & Solid Cake) and Sprouted Multigrain Health Mix from Y.G® (Mayil Agro Foods). Heritage manufacturer in Tirunelveli since 1932. Free shipping across India!',
  canonicalUrl = 'https://yghing.com/',
  ogImage = 'https://yghing.com/images/asafoetida_cake.webp',
  pageType = 'website',
  product = null,
  breadcrumbs = null,
  faqItems = null,
  article = null
}) {
  useEffect(() => {
    // 1. Update Document Title
    if (title) {
      document.title = title;
    }

    // Helper to update or create meta tags dynamically
    const setMetaTag = (selector, attributeName, attributeValue, content) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attributeName, attributeValue);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 2. Update Meta Description & Keywords
    setMetaTag('meta[name="description"]', 'name', 'description', description);
    
    // 3. Update Canonical Tag
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    // 4. Update OpenGraph Tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage.startsWith('http') ? ogImage : `https://yghing.com${ogImage}`);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', product ? 'product' : pageType);

    // 5. Update Twitter Card Tags
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage.startsWith('http') ? ogImage : `https://yghing.com${ogImage}`);

    // 6. JSON-LD Structured Data Schema Generation
    const schemas = [];

    // Schema A: Organization & Heritage Brand Schema (E-E-A-T)
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': 'https://yghing.com/#organization',
      'name': 'Y.G Asafoetida (Mayil Agro Foods)',
      'legalName': 'Mayil Agro Foods',
      'url': 'https://yghing.com/',
      'logo': 'https://yghing.com/favicon.svg',
      'foundingDate': '1932',
      'founder': {
        '@type': 'Person',
        'name': 'Late Shri P. Subramanian'
      },
      'description': 'Pioneer manufacturer of authentic Asafoetida (Hing Powder & Solid Cake) and Sprouted Multigrain Health Mix in Tirunelveli, Tamil Nadu since 1932.',
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': '#1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti',
        'addressLocality': 'Tirunelveli',
        'addressRegion': 'Tamil Nadu',
        'postalCode': '627012',
        'addressCountry': 'IN'
      },
      'contactPoint': {
        '@type': 'ContactPoint',
        'telephone': '+91-72006-22221',
        'contactType': 'customer service',
        'areaServed': 'IN',
        'availableLanguage': ['English', 'Tamil']
      },
      'sameAs': [
        'https://facebook.com/yghing',
        'https://instagram.com/ygspices'
      ]
    });

    // Schema B: LocalBusiness / Food Manufacturer Schema
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FoodEstablishment',
      '@id': 'https://yghing.com/#localbusiness',
      'name': 'Y.G Brand Factory & Headquarters',
      'image': 'https://yghing.com/images/asafoetida_cake.webp',
      'telephone': '+91-94431-52269',
      'address': {
        '@type': 'PostalAddress',
        'streetAddress': '#1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti',
        'addressLocality': 'Tirunelveli',
        'addressRegion': 'Tamil Nadu',
        'postalCode': '627012',
        'addressCountry': 'IN'
      },
      'geo': {
        '@type': 'GeoCoordinates',
        'latitude': 8.7139,
        'longitude': 77.7567
      },
      'priceRange': '₹₹',
      'openingHours': 'Mo-Sa 09:00-19:00'
    });

    // Schema C: Product Schema (If viewing product)
    if (product) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Product',
        'name': product.name,
        'image': [
          product.image.startsWith('http') ? product.image : `https://yghing.com${product.image}`
        ],
        'description': product.description || `${product.name} crafted by Y.G Brand since 1932.`,
        'sku': product.id,
        'mpn': product.id,
        'brand': {
          '@type': 'Brand',
          'name': 'Y.G® Authentic'
        },
        'offers': {
          '@type': 'Offer',
          'url': canonicalUrl,
          'priceCurrency': 'INR',
          'price': product.price || product.sale_price || 165,
          'itemCondition': 'https://schema.org/NewCondition',
          'availability': (product.available > 0 || product.stock_quantity > 0) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          'seller': {
            '@type': 'Organization',
            'name': 'Mayil Agro Foods'
          }
        },
        'aggregateRating': {
          '@type': 'AggregateRating',
          'ratingValue': product.rating || 5.0,
          'reviewCount': product.reviewsCount || product.reviews_count || 14
        }
      });
    }

    // Schema C2: Article Schema (blog posts)
    if (article) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'Article',
        'headline': article.title,
        'image': [article.image ? (article.image.startsWith('http') ? article.image : `https://yghing.com${article.image}`) : ogImage],
        'datePublished': article.created_at,
        'dateModified': article.updated_at || article.created_at,
        'author': {
          '@type': 'Person',
          'name': article.author || 'Mayil Agro Culinary Team'
        },
        'publisher': {
          '@type': 'Organization',
          'name': 'Y.G Asafoetida (Mayil Agro Foods)',
          'logo': {
            '@type': 'ImageObject',
            'url': 'https://yghing.com/favicon.svg'
          }
        },
        'description': article.excerpt,
        'mainEntityOfPage': {
          '@type': 'WebPage',
          '@id': canonicalUrl
        }
      });
    }

    // Schema D: BreadcrumbList Schema
    if (breadcrumbs && breadcrumbs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': breadcrumbs.map((item, index) => ({
          '@type': 'ListItem',
          'position': index + 1,
          'name': item.name,
          'item': item.url
        }))
      });
    }

    // Schema E: FAQPage Schema
    if (faqItems && faqItems.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        'mainEntity': faqItems.map(faq => ({
          '@type': 'Question',
          'name': faq.q,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.a
          }
        }))
      });
    }

    // Inject JSON-LD Script tag into DOM
    let jsonLdScript = document.getElementById('yg-json-ld');
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.id = 'yg-json-ld';
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(schemas, null, 2);

  }, [title, description, canonicalUrl, ogImage, pageType, product, breadcrumbs, faqItems, article]);

  return null;
}

import sanitizeHtml from 'sanitize-html';

export function editorialHtml(html: string) {
  // Both the bundled guides and existing D1 rows retain their reference lists.
  const [body] = html.split(/<h[23]\b[^>]*>\s*Fuentes consultadas\s*<\/h[23]>/i, 1);
  return sanitizeHtml(body, {
    allowedTags: [
      'p', 'h2', 'h3', 'h4', 'a', 'strong', 'em', 'ul', 'ol', 'li', 'blockquote',
      'figure', 'figcaption', 'svg', 'use', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'dl', 'dt', 'dd', 'code', 'pre', 'hr', 'br', 'time',
    ],
    allowedAttributes: {
      'h2': ['id'], 'h3': ['id'], 'h4': ['id'],
      'a': ['href', 'title'], 'ol': ['start'],
      'figure': ['class', 'aria-hidden'],
      'svg': ['viewBox', 'focusable', 'aria-hidden'],
      'use': ['href'], 'th': ['scope'], 'time': ['datetime'],
      'img': ['src', 'alt', 'width', 'height', 'loading', 'decoding'],
    },
    allowedClasses: { figure: ['editorial-figure', 'editorial-cutout'] },
    allowedSchemes: ['https', 'http', 'mailto'],
    allowProtocolRelative: false,
    parser: { lowerCaseAttributeNames: false },
    transformTags: {
      img: (tagName, attributes) => ({
        tagName,
        attribs: /^\/images\/guides\/[a-z0-9-]+\.webp$/.test(attributes.src ?? '') ? attributes : {},
      }),
      use: (tagName, attributes) => ({
        tagName,
        attribs: /^\/icons\/guide-illustrations\.svg#[\w-]+$/.test(attributes.href ?? '')
          ? { href: attributes.href } : {},
      }),
    },
  });
}

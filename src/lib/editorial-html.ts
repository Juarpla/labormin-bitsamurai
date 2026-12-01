import sanitizeHtml from 'sanitize-html';

const illustratedTerms: Record<string, { text: string; icon: string }> = {
  'evidencia verificable': { text: 'Un documento, muestra o registro que permite comprobar lo que afirmas y reconocer tu aporte.', icon: 'evidence' },
  'trazabilidad': { text: 'La relación que permite seguir un dato o un material desde su origen y reconocer sus cambios.', icon: 'route' },
  'costo total': { text: 'La suma de los conceptos que debes comparar, como matrícula, materiales y emisión de la credencial.', icon: 'wallet' },
  'fecha de corte': { text: 'El momento hasta el que se incluyen los registros del informe. Permite saber qué periodo estás comparando.', icon: 'calendar' },
  'control de versiones': { text: 'Un registro de cambios que permite reconocer qué documento se utiliza y qué edición reemplaza.', icon: 'document' },
  'supuestos': { text: 'Condiciones que fijas para construir un ejercicio. Deben ser visibles para interpretar su resultado.', icon: 'checklist' },
  'datos personales': { text: 'Información relacionada con una persona identificada o identificable. Revisa qué necesitas compartir y por qué canal.', icon: 'shield' },
  'sistema de referencia': { text: 'La referencia espacial que da sentido a las coordenadas y permite ubicar los datos de un mapa.', icon: 'map' },
};

export function editorialHtml(html: string) {
  // Both the bundled guides and existing D1 rows retain their reference lists.
  const [body] = html.split(/<h[23]\b[^>]*>\s*Fuentes consultadas\s*<\/h[23]>/i, 1);
  const clean = sanitizeHtml(body, {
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
  const seen = new Set<string>();
  return clean.replace(/<strong>([^<]+)<\/strong>/g, (match, label: string) => {
    const key = label.toLocaleLowerCase('es');
    if (!Object.hasOwn(illustratedTerms, key) || seen.has(key) || seen.size >= 2) return match;
    const term = illustratedTerms[key];
    seen.add(key);
    const id = `guide-term-${seen.size}`;
    return `<span class="editorial-term"><button type="button" class="term-label" aria-describedby="${id}" aria-expanded="false">${match}<svg class="term-hint" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v6m0 3h.01M3 2h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z"/></svg></button><span class="term-preview" role="tooltip" id="${id}"><svg viewBox="0 0 112 112" aria-hidden="true" focusable="false"><use href="/icons/guide-illustrations.svg#${term.icon}"></use></svg><span>${term.text}</span></span></span>`;
  });
}

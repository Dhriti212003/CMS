import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
  "p",
  "br",
  "h2",
  "h3",
  "h4",
  "strong",
  "em",
  "u",
  "s",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "hr",
  "code",
  "pre",
];

/**
 * Sanitizes rich-text HTML produced by Tiptap to prevent XSS, inline event
 * handlers, and dangerous URL protocols (`javascript:`, `data:`).
 */
export function sanitizeArticleHtml(dirtyHtml: string): string {
  return sanitizeHtml(dirtyHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
      h2: ["id"],
      h3: ["id"],
      h4: ["id"],
    },
    allowedSchemes: ["http", "https"],
    allowedSchemesByTag: {
      img: ["http", "https"],
    },
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href || "";
        // Allow relative internal links or http(s) links
        const isRelative = href.startsWith("/") && !href.startsWith("//");
        const isHttp = /^https?:\/\//i.test(href);
        if (!isRelative && !isHttp) {
          return { tagName: "span", attribs: {} };
        }
        return {
          tagName,
          attribs: {
            href,
            ...(isHttp
              ? { target: "_blank", rel: "noopener noreferrer nofollow" }
              : {}),
          },
        };
      },
      img: (tagName, attribs) => {
        const src = attribs.src || "";
        const isLocalMedia = src.startsWith("/api/media/");
        const isHttp = /^https?:\/\//i.test(src);
        if (!isLocalMedia && !isHttp) {
          return { tagName: "span", attribs: {} };
        }
        return {
          tagName,
          attribs: {
            src,
            alt: attribs.alt || "",
            ...(attribs.title ? { title: attribs.title } : {}),
            ...(attribs.width ? { width: attribs.width } : {}),
            ...(attribs.height ? { height: attribs.height } : {}),
          },
        };
      },
    },
  });
}

/**
 * Extracts H2 and H3 headings from sanitized article HTML for Table of Contents
 * and injects deterministic anchor IDs.
 */
export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export function extractHeadingsAndInjectIds(html: string): {
  html: string;
  headings: TocHeading[];
} {
  const headings: TocHeading[] = [];
  const usedIds = new Map<string, number>();

  const processed = html.replace(
    /<h([23])(?:\s+[^>]*)?>([\s\S]*?)<\/h\1>/gi,
    (_match, levelStr: string, innerHtml: string) => {
      const level = Number(levelStr) as 2 | 3;
      const plainText = innerHtml.replace(/<[^>]+>/g, "").trim();
      if (!plainText) return `<h${level}>${innerHtml}</h${level}>`;

      const baseId =
        plainText
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || `section-${headings.length + 1}`;
      const count = usedIds.get(baseId) ?? 0;
      usedIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;

      headings.push({ id, text: plainText, level });
      return `<h${level} id="${id}">${innerHtml}</h${level}>`;
    }
  );

  return { html: processed, headings };
}

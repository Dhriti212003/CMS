import { describe, expect, it } from "vitest";
import {
  buildCanonicalUrl,
  escapeRegex,
  formatBytes,
  formatDate,
  isValidAmazonAffiliateUrl,
  isValidIsbn,
  isValidObjectId,
  parsePagination,
  slugify,
} from "@/lib/utils";
import { sanitizeArticleHtml, extractHeadingsAndInjectIds } from "@/lib/sanitize";
import { buildPageMetadata } from "@/lib/seo";

describe("utils", () => {
  it("slugifies titles predictably", () => {
    expect(slugify("Editor's Pick!")).toBe("editors-pick");
    expect(slugify("  Dream   Desk   Setup  ")).toBe("dream-desk-setup");
    expect(slugify("Café & Co.")).toBe("caf-co");
    expect(slugify("x".repeat(200)).length).toBe(120);
  });

  it("escapes regular-expression special characters for search", () => {
    expect(escapeRegex("a.b*c?")).toBe("a\\.b\\*c\\?");
  });

  it("validates MongoDB ObjectId strings", () => {
    expect(isValidObjectId("507f1f77bcf86cd799439011")).toBe(true);
    expect(isValidObjectId("not-an-id")).toBe(false);
  });

  it("parses pagination safely and clamps to maximum page size", () => {
    expect(parsePagination(undefined, undefined)).toEqual({ page: 1, pageSize: 12, skip: 0 });
    expect(parsePagination("3", "500")).toEqual({ page: 3, pageSize: 50, skip: 100 });
    expect(parsePagination("-2", "0")).toEqual({ page: 1, pageSize: 12, skip: 0 });
    expect(parsePagination("abc", "abc")).toEqual({ page: 1, pageSize: 12, skip: 0 });
  });

  it("validates Amazon affiliate URLs strictly", () => {
    expect(isValidAmazonAffiliateUrl("https://www.amazon.in/dp/B000000000?tag=demo-21")).toBe(true);
    expect(isValidAmazonAffiliateUrl("https://amazon.in/dp/B000000000")).toBe(true);
    expect(isValidAmazonAffiliateUrl("https://amzn.to/abc123")).toBe(true);
    expect(isValidAmazonAffiliateUrl("http://www.amazon.in/dp/B000000000")).toBe(false);
    expect(isValidAmazonAffiliateUrl("https://example.com/dp/B000000000")).toBe(false);
    expect(isValidAmazonAffiliateUrl("https://www.amazon.in.evil.com/x")).toBe(false);
    expect(isValidAmazonAffiliateUrl("javascript:alert(1)")).toBe(false);
    expect(isValidAmazonAffiliateUrl("")).toBe(false);
  });

  it("validates ISBN-10 and ISBN-13 checksums", () => {
    expect(isValidIsbn("0306406152")).toBe(true);
    expect(isValidIsbn("0-306-40615-2")).toBe(true);
    expect(isValidIsbn("0306406153")).toBe(false);
    expect(isValidIsbn("9780306406157")).toBe(true);
    expect(isValidIsbn("978-0-306-40615-7")).toBe(true);
    expect(isValidIsbn("9780306406158")).toBe(false);
    expect(isValidIsbn("12345")).toBe(false);
    expect(isValidIsbn("")).toBe(false);
  });

  it("builds canonical URLs without query params or tracking", () => {
    const canonical = buildCanonicalUrl("/products/lamp?utm_source=pinterest&utm_medium=social#top");
    expect(canonical).toMatch(/\/products\/lamp$/);
    expect(canonical).not.toContain("utm_");
    expect(buildCanonicalUrl("/").endsWith("localhost:3000")).toBe(true);
  });

  it("formats bytes and dates safely", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatDate(null)).toBe("—");
    expect(formatDate("not-a-date")).toBe("—");
    expect(formatDate("2026-01-15T00:00:00.000Z")).toContain("2026");
  });
});

describe("sanitization", () => {
  it("removes scripts, event handlers, and dangerous protocols from article HTML", () => {
    const cleaned = sanitizeArticleHtml(
      '<p onclick="alert(1)">Hello <strong>world</strong></p><script>alert(1)</script><a href="javascript:alert(1)">bad link</a><img src="data:image/svg+xml;base64,abc" alt="x">'
    );
    expect(cleaned).toContain("<strong>world</strong>");
    expect(cleaned).not.toContain("<script");
    expect(cleaned).not.toContain("onclick");
    expect(cleaned).not.toContain("javascript:");
    expect(cleaned).not.toContain("data:image");
  });

  it("keeps allowed external and internal links with safe rel attributes", () => {
    const cleaned = sanitizeArticleHtml(
      '<p><a href="https://example.com">external</a> <a href="/products/lamp">internal</a></p>'
    );
    expect(cleaned).toContain('href="https://example.com"');
    expect(cleaned).toContain('rel="noopener noreferrer nofollow"');
    expect(cleaned).toContain('href="/products/lamp"');
  });

  it("extracts headings and injects unique ids for table of contents", () => {
    const { html, headings } = extractHeadingsAndInjectIds(
      "<h2>First Section</h2><p>text</p><h3>First Section</h3>"
    );
    expect(headings).toEqual([
      { id: "first-section", text: "First Section", level: 2 },
      { id: "first-section-2", text: "First Section", level: 3 },
    ]);
    expect(html).toContain('<h2 id="first-section">First Section</h2>');
    expect(html).toContain('<h3 id="first-section-2">First Section</h3>');
  });
});

describe("SEO metadata", () => {
  it("builds complete metadata with canonical URL and Open Graph tags", () => {
    const metadata = buildPageMetadata({
      title: "Desk Essentials",
      description: "Useful desk products.",
      pathname: "/categories/desk-essentials?utm_source=pinterest",
      imageUrl: "/api/media/507f1f77bcf86cd799439011",
      siteName: "Nook & Note",
    });

    expect(metadata.title).toBe("Desk Essentials | Nook & Note");
    expect(metadata.description).toBe("Useful desk products.");
    expect(metadata.alternates?.canonical).toMatch(/\/categories\/desk-essentials$/);
    expect(metadata.alternates?.canonical).not.toContain("utm_");
    expect(metadata.openGraph?.title).toBe("Desk Essentials | Nook & Note");
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("supports noIndex pages", () => {
    const metadata = buildPageMetadata({
      title: "Search",
      description: "Search results",
      pathname: "/search",
      noIndex: true,
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});

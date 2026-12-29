import { describe, expect, it } from "vitest";
import {
  ADVERTISED_FOUNDATIONAL_VOLUME_TOTAL,
  FOUNDATIONAL_ISLAMIC_BOOKS,
} from "@/data/foundational-islamic-books";

describe("foundational Islamic library catalogue", () => {
  it("contains the complete 23-title collection and advertised 50-volume total", () => {
    expect(FOUNDATIONAL_ISLAMIC_BOOKS).toHaveLength(23);
    expect(ADVERTISED_FOUNDATIONAL_VOLUME_TOTAL).toBe(50);
  });

  it("uses unique stable identifiers and complete catalogue metadata", () => {
    const ids = FOUNDATIONAL_ISLAMIC_BOOKS.map((book) => book.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const book of FOUNDATIONAL_ISLAMIC_BOOKS) {
      expect(book.title.trim()).not.toBe("");
      expect(book.author.trim()).not.toBe("");
      expect(book.category.trim()).not.toBe("");
      expect(book.advertisedVolumes).toBeGreaterThan(0);
      if (book.sourceUrl) {
        expect(book.sourceUrl).toMatch(/^https:\/\//);
      }
    }
  });

  it("does not claim that advertised volume counts identify a digital edition", () => {
    const booksWithEditionCaveats = FOUNDATIONAL_ISLAMIC_BOOKS.filter(
      (book) => book.verificationNote,
    );
    expect(booksWithEditionCaveats.length).toBeGreaterThanOrEqual(20);
  });
});

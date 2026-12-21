import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { routing } from "./routing";

const MESSAGES_DIR = join(process.cwd(), "messages");

function load(locale: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(MESSAGES_DIR, `${locale}.json`), "utf8"));
}

/** "Home.tagline", "Theme.light"… */
function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === "object"
      ? flattenKeys(value as Record<string, unknown>, path)
      : [path];
  });
}

/** Tên biến ICU trong một chuỗi: "Học {language}" → ["language"] */
function icuArgs(message: string): string[] {
  return [...message.matchAll(/\{\s*(\w+)/g)].map((m) => m[1]).sort();
}

function get(obj: Record<string, unknown>, path: string): string {
  return path
    .split(".")
    .reduce<unknown>(
      (o, k) => (o as Record<string, unknown>)[k],
      obj,
    ) as string;
}

describe("thông điệp giao diện", () => {
  const base = load(routing.defaultLocale);
  const baseKeys = flattenKeys(base).sort();

  it("mỗi locale khai báo trong routing có một file thông điệp", () => {
    const files = readdirSync(MESSAGES_DIR)
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(/\.json$/, ""))
      .sort();
    expect(files).toEqual([...routing.locales].sort());
  });

  for (const locale of routing.locales) {
    it(`${locale}: có đúng bộ key như ${routing.defaultLocale}`, () => {
      expect(flattenKeys(load(locale)).sort()).toEqual(baseKeys);
    });

    it(`${locale}: không có chuỗi rỗng và giữ nguyên biến ICU`, () => {
      const messages = load(locale);
      for (const key of baseKeys) {
        const value = get(messages, key);
        expect(value, key).toBeTypeOf("string");
        expect(value.trim(), key).not.toBe("");
        expect(icuArgs(value), key).toEqual(icuArgs(get(base, key)));
      }
    });
  }
});

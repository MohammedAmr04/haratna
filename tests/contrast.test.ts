import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync("src/app/globals.css", "utf8");

function cssVariable(name: string) {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(match, `Expected ${name} to be defined as a six digit color`);
  return match[1];
}

function luminance(hex: string) {
  const channels = hex.slice(1).match(/../g);
  assert.ok(channels);
  const [red, green, blue] = channels.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(first: string, second: string) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("muted footer and form hints meet WCAG AA on dark surfaces", () => {
  const mutedText = cssVariable("--muted-on-night");
  assert.match(css, /\.page-footer[^}]*color:\s*var\(--muted-on-night\)/);
  assert.match(css, /\.form-field input::placeholder[^}]*color:\s*var\(--muted-on-night\)/);
  assert.ok(contrastRatio(mutedText, "#1b2941") >= 4.5);
  assert.ok(contrastRatio(mutedText, "#121d30") >= 4.5);
});

test("dialog helper and signature text meet WCAG AA on cream", () => {
  const mutedText = cssVariable("--text-on-cream-muted");
  assert.match(css, /\.dialog-kicker[^}]*color:\s*var\(--text-on-cream-muted\)/);
  assert.match(css, /\.message-signature[^}]*color:\s*var\(--text-on-cream-muted\)/);
  assert.match(css, /\.ornament-preview small, \.selected-slot[^}]*color:\s*var\(--text-on-cream-muted\)/);
  assert.match(css, /\.responsive-dialog \.form-field input::placeholder[^}]*color:\s*var\(--text-on-cream-muted\)/);
  assert.ok(contrastRatio(mutedText, "#fff4dc") >= 4.5);
});

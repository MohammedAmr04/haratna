import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const audioPlayer = readFileSync("src/components/product/RamadanAudioPlayer.tsx", "utf8");
const responsiveDialog = readFileSync("src/components/product/ResponsiveDialog.tsx", "utf8");

test("audio picker closes immediately on outside pointer down and Escape", () => {
  assert.match(audioPlayer, /document\.addEventListener\("pointerdown", dismissOutside\)/);
  assert.match(audioPlayer, /!rootRef\.current\?\.contains\(event\.target\)/);
  assert.match(audioPlayer, /document\.addEventListener\("keydown", dismissOnEscape\)/);
});

test("responsive dialogs dismiss on outside pointer down, including touch", () => {
  assert.match(responsiveDialog, /onPointerDown=\{\(event\) => \{ if \(event\.target === event\.currentTarget\) onCloseRef\.current\(\); \}\}/);
});

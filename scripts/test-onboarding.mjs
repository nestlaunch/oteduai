import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../src/lib/onboarding.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } });
const library = {};
new Function("exports", compiled.outputText)(library);
const { readOnboardingDraft, onboardingDraftKey, orientationProgrammes } = library;
const fixture = {
  version: 3, welcomeSeen: true, step: 12, answers: ["one", "two", "three", "four", "five"],
  selectedProgrammes: ["team-building", "empowerment"],
  programmeRationales: { "team-building": "Social participation", empowerment: "Routine building" },
  takeaway: "Stay curious", completedAt: "2026-08-26T01:00:00.000Z",
};
const storage = (value, profile = "student-a") => ({ getItem: (key) => key === onboardingDraftKey(profile) ? JSON.stringify(value) : null });

test("restores the completed orientation without changing answers or programme order", () => {
  assert.deepEqual(readOnboardingDraft(storage(fixture), "student-a"), fixture);
});
test("does not expose another account's original orientation", () => {
  assert.equal(readOnboardingDraft(storage(fixture), "student-b"), null);
});
test("missing, malformed, and unsupported drafts are unavailable rather than fabricated", () => {
  assert.equal(readOnboardingDraft(storage(null), "student-a"), null);
  assert.equal(readOnboardingDraft({ getItem: () => "broken json" }, "student-a"), null);
  assert.equal(readOnboardingDraft(storage({ ...fixture, version: 99 }), "student-a"), null);
});
test("normalises invalid values and unknown programme ids safely", () => {
  const result = readOnboardingDraft(storage({ ...fixture, step: 99, answers: [12, "two"], selectedProgrammes: ["crt", "unknown", "crt"], programmeRationales: { crt: 5 } }), "student-a");
  assert.equal(result.step, 12);
  assert.deepEqual(result.answers, ["", "two", "", "", ""]);
  assert.deepEqual(result.selectedProgrammes, ["crt"]);
  assert.deepEqual(result.programmeRationales, { crt: "" });
});
test("all programme cards have purpose, example and observation details", () => {
  assert.equal(orientationProgrammes.length, 6);
  for (const programme of orientationProgrammes) {
    for (const field of ["purpose", "example", "observe"]) assert.ok(programme[field].length > 30);
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_VOICE, SCRIPT, EPISODE, readJson, validateScript, validateEpisode, cuesFromAlignment, sceneFrames,
} from "./facts-common.mjs";
import {synthesize} from "./facts-tts.mjs";

const aligned = (text) => {
  const characters = [...text];
  return {characters, character_start_times_seconds: characters.map((_, i) => i / 10),
    character_end_times_seconds: characters.map((_, i) => (i + 1) / 10)};
};

test("silent demo is preview-only; stale text, overlap and traversal are rejected", async () => {
  const script = await readJson(SCRIPT);
  const edit = await readJson(EPISODE);
  assert.equal(validateEpisode(edit, script, {preview: true}), 354);
  assert.throws(() => validateEpisode(edit, script), /голос/u);
  const withOverlap = structuredClone(edit);
  withOverlap.scenes[0].cues[1].from = 55;
  assert.throws(() => validateEpisode(withOverlap, script, {preview: true}), /границы/u);
  edit.scenes[0].voice = "facts/voice/../../test.mp3";
  assert.throws(() => validateEpisode(edit, script, {preview: true}), /путь/u);
  script.scenes[0].lines[0] = "Другая реплика.";
  const original = await readJson(EPISODE);
  assert.throws(() => validateEpisode(original, script, {preview: true}), /текст/u);
  script.scenes[1].id = script.scenes[0].id;
  assert.throws(() => validateScript(script), /id/u);
});

test("speech alignment yields nonoverlapping scene-local frames and is not guessed", () => {
  const lines = ["А 🪐.", "Б!"];
  const timing = aligned(lines.join(" "));
  const cues = cuesFromAlignment(lines, timing);
  assert.deepEqual(cues, [{from: 0, to: 12, text: "А 🪐."}, {from: 15, to: 21, text: "Б!"}]);
  assert.equal(sceneFrames({}, 0.8, cues), 32);
  assert.equal(sceneFrames({pauseAfterSeconds: 0}, 0.5, cues), 21);
  assert.throws(() => cuesFromAlignment(lines, {...timing, characters: ["X"]}), /таймкоды/u);
});

test("synthesis requests configured voice and timestamps; never logs provider error body", async () => {
  const text = "Привет.";
  const response = await synthesize({voice: DEFAULT_VOICE, apiKey: "fake-test-value", text, fetcher: async (url, options) => {
    assert.equal(url.origin, "https://api.elevenlabs.io");
    assert.equal(url.pathname, `/v1/text-to-speech/${DEFAULT_VOICE}/with-timestamps`);
    assert.equal(url.searchParams.get("output_format"), "mp3_44100_128");
    assert.equal(options.headers["xi-api-key"], "fake-test-value");
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(options.body), {text, model_id: "eleven_multilingual_v2"});
    return Response.json({audio_base64: "YWJj", alignment: aligned(text)});
  }});
  assert.equal(response.audio.toString(), "abc");
  assert.deepEqual(cuesFromAlignment([text], response.alignment), [{from: 0, to: 21, text}]);
  await assert.rejects(synthesize({voice: DEFAULT_VOICE, apiKey: "fake-test-value", text,
    fetcher: async () => new Response("do not disclose this body", {status: 401})}),
  (error) => error.message.includes("401") && !error.message.includes("disclose"));
});

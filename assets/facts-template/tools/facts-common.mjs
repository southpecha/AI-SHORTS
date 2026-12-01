import {spawnSync} from "node:child_process";
import {randomUUID} from "node:crypto";
import {readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";

export const ROOT = fileURLToPath(new URL("../", import.meta.url));
export const FPS = 30;
export const DEFAULT_VOICE = "XuEV9VY3VUASYgJVNBh0";
export const SCRIPT = path.join(ROOT, "src/facts/script.json");
export const EPISODE = path.join(ROOT, "src/facts/episode.json");
const slug = /^[a-z][a-z0-9-]{0,47}$/;
const voiceFile = /^facts\/voice\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.(mp3|wav)$/;
export const demand = (condition, message) => { if (!condition) throw new Error(message); };
export const readJson = async (file) => JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));

export async function saveFile(file, data) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, data, {flag: "wx"});
    await rename(temporary, file);
  } finally {
    await rm(temporary, {force: true});
  }
}
export const saveJson = (file, data) => saveFile(file, `${JSON.stringify(data, null, 2)}\n`);

export function validateScript(script) {
  demand(Array.isArray(script?.scenes) && script.scenes.length >= 1 && script.scenes.length <= 40,
    "В script.json нужны 1–40 сцен.");
  const ids = new Set();
  for (const scene of script.scenes) {
    demand(typeof scene?.id === "string" && slug.test(scene.id) && !ids.has(scene.id), "Некорректный или повторный id сцены.");
    ids.add(scene.id);
    demand(Array.isArray(scene.lines) && scene.lines.length >= 1 && scene.lines.length <= 12 &&
      scene.lines.every((line) => typeof line === "string" && line.length > 0 && line.length <= 88 &&
        line.trim() === line && !/[\r\n\t]/u.test(line)), `${scene.id}: нужны 1–12 коротких чистых фраз (до 88 символов).`);
    const pause = scene.pauseAfterSeconds ?? 0.24;
    demand(Number.isFinite(pause) && pause >= 0 && pause <= 3, `${scene.id}: пауза должна быть числом от 0 до 3 секунд.`);
  }
}

export function validateEpisode(episode, script, {preview = false} = {}) {
  validateScript(script);
  demand(episode?.fps === FPS && Array.isArray(episode.scenes) && episode.scenes.length === script.scenes.length,
    "Таймлайн не соответствует сценарию или 30 fps.");
  let totalFrames = 0;
  for (const [i, scene] of episode.scenes.entries()) {
    const expected = script.scenes[i];
    demand(scene?.id === expected.id && Number.isSafeInteger(scene.frames) && scene.frames > 0 && scene.frames <= 18000,
      `${expected.id}: неправильный id или длительность.`);
    demand((preview && scene.voice === null) || (typeof scene.voice === "string" && voiceFile.test(scene.voice)),
      `${scene.id}: отсутствует голос или путь не в public/facts/voice/.`);
    demand(Array.isArray(scene.cues) && scene.cues.length === expected.lines.length, `${scene.id}: устаревшие субтитры.`);
    let previous = 0;
    for (const [j, cue] of scene.cues.entries()) {
      demand(cue?.text === expected.lines[j] && Number.isSafeInteger(cue.from) && Number.isSafeInteger(cue.to) &&
        cue.from >= previous && cue.to > cue.from && cue.to <= scene.frames,
      `${scene.id}: неверный текст или границы субтитра ${j + 1}.`);
      previous = cue.to;
    }
    totalFrames += scene.frames;
  }
  return totalFrames;
}

export function probeVoice(file) {
  const result = spawnSync("ffprobe", ["-v", "error", "-select_streams", "a:0", "-show_entries",
    "stream=codec_type:format=duration", "-of", "json", file], {encoding: "utf8", timeout: 15000, windowsHide: true});
  demand(result.error?.code !== "ENOENT", "Для проверки длительности нужен ffprobe в PATH.");
  demand(result.status === 0, `Не удалось прочитать аудио: ${path.basename(file)}.`);
  const info = JSON.parse(result.stdout);
  const seconds = Number(info.format?.duration);
  demand(info.streams?.[0]?.codec_type === "audio" && Number.isFinite(seconds) && seconds > 0,
    `Нет читаемого аудиопотока: ${path.basename(file)}.`);
  return seconds;
}

export function cuesFromAlignment(lines, alignment) {
  const text = lines.join(" ");
  const {characters, character_start_times_seconds: starts, character_end_times_seconds: ends} = alignment ?? {};
  demand(Array.isArray(characters) && characters.every((ch) => typeof ch === "string" && ch.length > 0) &&
    characters.join("") === text && Array.isArray(starts) && Array.isArray(ends) &&
    starts.length === characters.length && ends.length === characters.length &&
    starts.every((s, i) => Number.isFinite(s) && Number.isFinite(ends[i]) && s >= 0 && ends[i] >= s &&
      (i === 0 || (s >= starts[i - 1] && ends[i] >= ends[i - 1]))),
  "ElevenLabs вернул несовпадающие или неполные таймкоды; проверьте выравнивание вручную.");
  // Provider character entries may represent non-BMP text as one or multiple units.
  let offset = 0;
  let charIndex = 0;
  let previous = 0;
  return lines.map((line, i) => {
    if (i > 0) {
      demand(characters[charIndex] === " ", "Граница фразы не совпала с выравниванием.");
      charIndex += 1;
      offset += 1;
    }
    const stop = offset + line.length;
    const first = charIndex;
    while (charIndex < characters.length && offset < stop) offset += characters[charIndex++].length;
    demand(offset === stop && charIndex > first, "Граница фразы не совпала с выравниванием.");
    const from = Math.max(previous, Math.round(starts[first] * FPS));
    const to = Math.max(from + 1, Math.round(ends[charIndex - 1] * FPS));
    previous = to;
    return {text: line, from, to};
  });
}

export function sceneFrames(scene, audioSeconds, cues) {
  return Math.max(Math.ceil(audioSeconds * FPS), cues.at(-1).to) + Math.ceil((scene.pauseAfterSeconds ?? 0.24) * FPS);
}

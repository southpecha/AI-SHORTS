import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {
  ROOT, FPS, DEFAULT_VOICE, SCRIPT, EPISODE, demand, readJson, saveJson, saveFile,
  validateScript, validateEpisode, probeVoice, cuesFromAlignment, sceneFrames,
} from "./facts-common.mjs";

const MODEL = "eleven_multilingual_v2";
const OUTPUT = "mp3_44100_128";

export async function synthesize({voice, apiKey, text, fetcher = fetch}) {
  demand(/^[a-zA-Z0-9]{8,64}$/.test(voice), "Некорректный ELEVENLABS_VOICE_ID.");
  demand(typeof apiKey === "string" && /^[!-~]+$/.test(apiKey), "Нужен действующий ELEVENLABS_API_KEY в окружении.");
  const url = new URL(`https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps`);
  url.searchParams.set("output_format", OUTPUT);
  let response;
  try {
    response = await fetcher(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(90000),
      headers: {"xi-api-key": apiKey, "content-type": "application/json", accept: "application/json"},
      body: JSON.stringify({text, model_id: MODEL}),
    });
  } catch {
    throw new Error("Нет подтверждённого ответа ElevenLabs. Проверьте доступ/расходы перед повтором.");
  }
  if (!response.ok) {
    const hint = response.status === 401 || response.status === 403 ? " Проверьте ключ и доступ к выбранному голосу." :
      response.status === 429 ? " Проверьте лимит и квоту." : "";
    await response.body?.cancel().catch(() => {});
    throw new Error(`ElevenLabs: HTTP ${response.status}.${hint}`);
  }
  const data = await response.json().catch(() => null);
  demand(typeof data?.audio_base64 === "string" && /^[a-zA-Z0-9+/]+={0,2}$/.test(data.audio_base64),
    "ElevenLabs не вернул читаемое аудио.");
  return {audio: Buffer.from(data.audio_base64, "base64"), alignment: data.alignment};
}

async function main() {
  const script = await readJson(SCRIPT);
  validateScript(script);
  const voice = process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE;
  demand(/^[a-zA-Z0-9]{8,64}$/.test(voice), "Некорректный ELEVENLABS_VOICE_ID.");
  const key = process.env.ELEVENLABS_API_KEY;
  const audioDir = path.join(ROOT, "public/facts/voice");
  const cacheDir = path.join(ROOT, ".facts-cache");
  // Check before any paid request, including on an empty cache.
  const probe = spawnSync("ffprobe", ["-version"], {stdio: "ignore", timeout: 10000, windowsHide: true});
  demand(probe.status === 0, "Перед синтезом установите ffprobe и добавьте его в PATH.");
  await mkdir(audioDir, {recursive: true});
  await mkdir(cacheDir, {recursive: true});
  const episode = {fps: FPS, scenes: []};

  for (const scene of script.scenes) {
    const text = scene.lines.join(" ");
    const id = createHash("sha256").update(JSON.stringify([voice, MODEL, OUTPUT, scene.lines])).digest("hex");
    const name = `${id}.mp3`;
    const audioPath = path.join(audioDir, name);
    const cachePath = path.join(cacheDir, `${id}.json`);
    let alignment, seconds, cues;
    try {
      ({alignment} = await readJson(cachePath));
      cues = cuesFromAlignment(scene.lines, alignment);
      seconds = probeVoice(audioPath);
      console.log(`${scene.id}: готовая озвучка из кэша`);
    } catch {
      const result = await synthesize({voice, apiKey: key, text});
      alignment = result.alignment;
      cues = cuesFromAlignment(scene.lines, alignment);
      await saveFile(audioPath, result.audio);
      seconds = probeVoice(audioPath);
      await saveJson(cachePath, {alignment});
      console.log(`${scene.id}: озвучка получена`);
    }
    demand(cues.at(-1).to <= Math.ceil((seconds + 0.1) * FPS), `${scene.id}: таймкоды выходят за аудиозапись.`);
    episode.scenes.push({id: scene.id, frames: sceneFrames(scene, seconds, cues), voice: `facts/voice/${name}`, cues});
  }

  const total = validateEpisode(episode, script);
  await saveJson(EPISODE, episode);
  console.log(`Таймлайн: ${total} кадров (${(total / FPS).toFixed(2)} с).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

import path from "node:path";
import {ROOT, SCRIPT, EPISODE, FPS, demand, probeVoice, readJson, validateEpisode} from "./facts-common.mjs";

try {
  const preview = process.argv.includes("--preview");
  const episode = await readJson(EPISODE);
  const total = validateEpisode(episode, await readJson(SCRIPT), {preview});
  for (const shot of episode.scenes.filter((scene) => scene.voice)) {
    const seconds = probeVoice(path.join(ROOT, "public", shot.voice));
    demand(seconds <= (shot.frames + 1) / FPS, `${shot.id}: речь не помещается в сцену.`);
    demand(shot.cues.at(-1).to <= Math.ceil((seconds + 0.1) * FPS), `${shot.id}: субтитры выходят за аудиозапись.`);
  }
  console.log(`${preview ? "Превью" : "Озвученный таймлайн"}: ${episode.scenes.length} сцен, ${total} кадров, ${(total / FPS).toFixed(2)} с.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

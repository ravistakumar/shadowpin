// Does the play work, on paper and on stage? Says in plain words what doesn't.
import { build } from "./puppet.js";
import { stagePlay, STAGE } from "./play.js";
import { pack } from "./pack.js";
export function judge(recipe) {
  const show = build(recipe), play = stagePlay(recipe, show), problems = [...show.problems, ...play.problems], tips = [];
  const says = recipe.play.some((s) => s.says); if (!says) problems.push('Nobody says anything. Give at least one step of the play some words in "says".');
  for (const p of show.puppets) {
    const idle = !recipe.play.some((s) => s.who === p.name); if (idle) tips.push(`The ${p.name} has nothing to do in the play.`);
    if (!p.parts.some((q) => q.windows.length)) tips.push(`The ${p.name} has no holes, so its shadow has no eyes.`);
    if (p.parts.length > 1 && p.parts[0].mass > p.mass * 0.97) tips.push(`The limbs of the ${p.name} are tiny.`);
    if (p.x + p.box[0] < -STAGE[0] / 2 - p.width * 0.4 || p.x + p.box[2] > STAGE[0] / 2 + p.width * 0.4) tips.push(`The ${p.name} stands half outside the theatre.`);
  }
  const pieces = show.puppets.reduce((n, p) => n + p.parts.length, 0) + show.scenery.length, pins = new Set(show.puppets.flatMap((p) => p.parts.map((q) => q.letter).filter(Boolean))).size;
  if (!problems.length) { const n = pack(show).length; if (n > 24) problems.push(`The pieces fill ${n} pages. That is a lot of cutting, so keep it to 24. Use fewer or smaller puppets.`); }
  return { works: problems.length === 0, name: recipe.name, problems: [...new Set(problems)].slice(0, 12), tips, mended: [...new Set(show.mended)], puppets: show.puppets.length, pieces, pins, seconds: Math.round(play.long), show, play };
}

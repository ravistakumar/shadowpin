---
name: shadowpin
description: Make a shadow puppet show with real jointed puppets. You write a short funny play and draw the puppets from simple shapes; the program checks joints, holes and sticks, performs the play on a page, and prints the parts in real size. Use when someone asks for shadow puppets, a shadow theatre, a jointed paper puppet, a puppet play to print, or a rainy day craft for children.
license: MIT
---

# shadowpin

You write the play and draw the puppets in a JSON recipe. The shadowpin program makes every joint line up, puts enough card around each hole, finds out how far limbs can swing and where the sticks go, and makes a page that performs the play and prints the puppets. Don't try to work out holes or sticks yourself.

## Steps

1. Write the recipe to a file such as `show.json`, following the guide below.
2. Run `node <shadowpin folder>/bin/shadowpin.mjs make show.json --picture`. The shadowpin folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG with all puppets and three moments of the play. Look at it if you can. Is every outline easy to recognize? Fix what isn't.
5. Give the user the HTML page. Tell them to print it at 100%, and that the first page explains everything. Children need a grown-up for the craft knife, and the lamp should be an LED lamp, never a candle.

## Recipe guide

shadowpin turns a design into a real shadow puppet show. You write a very short, funny play and draw the puppets from simple shapes. shadowpin works out the holes, the card around them, how far each limb can swing and where the sticks go, checks it all, performs the play on a page and prints the puppets in real size to cut out and pin together.

A SHADOW SHOWS ONLY OUTLINES AND HOLES. No colors inside, no lines on top. So:
- Draw from the side or from the front, whichever has the clearer outline. Exaggerate: long noses, big ears, tails, hats, horns. If you filled it with black, a child should still know what it is.
- Give every puppet in a play a very different outline: tall and thin, wide and low, round, spiky.
- Eyes, mouths and patterns are holes that light shines through.

THE RECIPE is one JSON object:
- "name": the title, up to 40 characters. "line": one funny line about it. "light": the color of the lamp, a warm bright one such as "#ffb84a". "music": jolly, sneaky, spooky, grand, dreamy, silly.
- "puppets": 1 to 4, best 2 or 3. "scenery": up to 5. "play": 4 to 8 steps.

MEASURES are in centimetres. x goes right, y goes up. The sheet is 36 wide and 24 high: x from -18 to 18, y = 0 is the ground.

A PUPPET: { "name", "height", "x", "voice", "parts" }
- "height": how tall it is, 5 to 20. Its parts can be drawn in any units, all parts of one puppet in the SAME drawing, just as it looks when it is put together. The whole drawing is then scaled to this height.
- "x": where it stands, from -13 to 13. "up": only for things in the air, how high above the ground.
- "voice": low, high, squeaky, growly, ghostly, old.
- "parts": 1 to 9. The first is the main part and has no pin. Every other part has "pin": { "to": the part it hangs on, "at": [x, y] of the hole, "swing": [least, most] }.
  - The pin must lie inside BOTH parts, so draw each limb so that its end overlaps the part it hangs on. shadowpin adds round card around the hole by itself.
  - "swing" is in degrees from how you drew it. Clockwise is above zero. For example [-30, 80].
  - Pins on the same part are at least 1.5 cm apart in real size. Two legs may share the very same spot: one goes in front, one behind.
  - "moves": "loose" swings by itself and hangs straight down from its pin (legs, tentacles, sleeves). "stick" has its own stick, for an arm that waves or a wing. "talk" is a jaw or head that flaps while the puppet talks. "tight" stays where you drew it and wobbles a little (tail, neck, ears). At most three parts of a puppet have "stick" or "talk".
- Every part has "shapes" (up to 24), which all have to overlap into one solid piece, and can have "holes" (up to 12).
- Nothing thinner than 0.5 cm in real size. Thin lines are made thicker.

HOLES are cut out. Each needs 0.5 cm of card around it and at least 0.5 cm in size. They can't touch each other, a pin, or a spot that another part covers.
- An eye: { "shape": "oval", "size": [1.6, 1.8], "at": [x, y], "look": [1, 0] }. "look" adds a dark pupil on the side it looks to: [1, 0] is right, [-1, 0] left, [0, 1] up. The eye must be at least 1 cm in real size for that. It makes puppets far funnier.
- "color" on a hole is optional, for tissue paper behind it: a red heart, a blue window.

SCENERY: { "name", "height", "x", "up", "shapes", "holes" }. It is taped to the sheet. Keep it at the sides (x beyond 12 or -12) or high up, so that the puppets stay easy to see. Each is one solid piece too.

SHAPES: oval, box, triangle, star, heart, drop, moon, half, polygon, blob, line.
- Most have "size": [width, height], "at": [x, y] of the middle, and maybe "turn" in degrees clockwise.
- half: the top half of an oval, flat side down. drop: round below, with its point up. moon: a crescent that is open on the right.
- polygon: "points": [[x, y], ...] instead of "size", with straight sides. blob: the same with a smooth round outline, best for bodies, heads, tails and hair.
- line: "points" and "thick", smooth through all points, for arms, legs, necks, tails and whiskers.

THE PLAY is a list of steps, one after the other: { "who", "says", "do", "to", "sound", "crowd", "with" }
- "who": the name of a puppet. "says": what it says, up to 60 characters. Short is funnier. Without "says" it only moves.
- "do": talk, wait, enter, leave, walk, sneak, run, fly, tumble, jump, shake, nod, wave, dance, bow, fall, pop, duck, turn, loom, shrink.
  - If a puppet's first step is "enter", "fly", "tumble", "pop" (up from below) or "loom", it starts out of sight.
  - "loom" holds the puppet near the lamp, so its shadow gets huge and soft. "shrink" brings it back. Great for a monster that turns out to be tiny.
  - "tumble" spins through the air. "fall" tips over with a crash. "turn" makes it look the other way.
- "to": where it goes, such as -6, or [4, 8] for a spot in the air. Works with walk, sneak, run, fly, tumble, jump.
- "sound": boing, crash, ding, trumpet, squeak, pop, thunder, drumroll, splat, rattle, honk. "crowd": laugh, gasp, aww, clap. "with": true starts this step together with the one before.
- The whole play lasts 12 to 21 seconds, so about 20 to 30 spoken words in all.

MAKE IT FUNNY
- One simple idea: somebody wants something, it goes wrong, and the last or second to last line turns it all around. The joke should also work as a picture.
- Use names and real details from the person's wish. Kind jokes only. Don't use sacred or traditional figures of any culture as a joke.

## Example

```json
{
  "name": "The Brave Duck",
  "line": "He is not afraid of anything. Almost.",
  "light": "#ffb84a",
  "music": "sneaky",
  "puppets": [
    { "name": "duck", "height": 11, "x": -7, "voice": "squeaky", "parts": [
      { "name": "body",
        "shapes": [
          { "shape": "blob", "points": [[-4.6, 5.4], [-2.6, 4.4], [0.4, 4.6], [2.4, 6.2], [3, 4], [1.6, 1.6], [-1.6, 1.4], [-3.8, 3]] },
          { "shape": "oval", "size": [3.8, 3.6], "at": [2.4, 7.6] },
          { "shape": "line", "points": [[1.2, 8.8], [0.6, 10.4]], "thick": 0.6 } ],
        "holes": [ { "shape": "oval", "size": [1.3, 1.4], "at": [2.6, 8], "look": [1, 0] } ] },
      { "name": "beak", "pin": { "to": "body", "at": [3.3, 6.9], "swing": [0, 30] }, "moves": "talk",
        "shapes": [ { "shape": "blob", "points": [[2.9, 7.4], [4.6, 7.4], [6.4, 6.9], [4.6, 6.3], [3, 6.4]] } ] },
      { "name": "wing", "pin": { "to": "body", "at": [0.4, 4.4], "swing": [-8, 80] }, "moves": "stick",
        "shapes": [ { "shape": "drop", "size": [2, 5.4], "at": [-1.8, 4.4], "turn": 100 }, { "shape": "blob", "points": [[-2.6, 5], [-5.8, 7.2], [-3.4, 3.8]] } ] },
      { "name": "left foot", "pin": { "to": "body", "at": [-1, 2.2], "swing": [-40, 40] }, "moves": "loose",
        "shapes": [ { "shape": "line", "points": [[-1, 2.2], [-1, 0.5]], "thick": 0.7 }, { "shape": "half", "size": [2.4, 0.8], "at": [-0.4, 0.4] } ] },
      { "name": "right foot", "pin": { "to": "body", "at": [1, 2.2], "swing": [-40, 40] }, "moves": "loose",
        "shapes": [ { "shape": "line", "points": [[1, 2.2], [1, 0.5]], "thick": 0.7 }, { "shape": "half", "size": [2.4, 0.8], "at": [1.6, 0.4] } ] } ] },
    { "name": "bee", "height": 7, "x": 7, "up": 8, "voice": "low", "parts": [
      { "name": "body",
        "shapes": [ { "shape": "oval", "size": [5, 3.4], "at": [0, 0] }, { "shape": "triangle", "size": [1.2, 1.6], "at": [2.9, 0], "turn": 90 }, { "shape": "line", "points": [[-1.6, 1.2], [-2.4, 2.8]], "thick": 0.5 } ],
        "holes": [ { "shape": "oval", "size": [1.1, 1.2], "at": [-1.3, 0.1], "look": [-1, 0] }, { "shape": "box", "size": [0.5, 1.8], "at": [1.4, 0], "color": "#ffd000" } ] },
      { "name": "wing", "pin": { "to": "body", "at": [0.4, 1], "swing": [-40, 40] }, "moves": "stick",
        "shapes": [ { "shape": "drop", "size": [2.4, 4], "at": [0.8, 2.6], "turn": 190 } ] } ] }
  ],
  "scenery": [
    { "name": "flower", "height": 9, "x": 15, "shapes": [ { "shape": "line", "points": [[0, 0], [0.4, 3], [0, 6]], "thick": 0.7 }, { "shape": "star", "size": [5, 5], "at": [0, 7] }, { "shape": "half", "size": [4, 0.9], "at": [0, 0.4] } ],
      "holes": [ { "shape": "oval", "size": [1.4, 1.4], "at": [0, 7], "color": "#ff5fa2" } ] }
  ],
  "play": [
    { "who": "duck", "do": "enter", "says": "I am afraid of nothing!", "sound": "trumpet" },
    { "who": "bee", "do": "fly", "to": [6, 7], "says": "Bzzz. Hello." },
    { "who": "duck", "do": "jump", "says": "AAAAAAH!", "sound": "boing", "crowd": "gasp" },
    { "who": "duck", "do": "leave" },
    { "who": "bee", "do": "wait", "says": "But... I brought him honey.", "crowd": "aww" }
  ]
}
```

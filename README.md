# shadowpin

**Make a shadow puppet show and send it to a friend. Or ask any AI for new puppets, and print them to pin together.**

**[Open shadowpin](https://ravistakumar.github.io/shadowpin/)** on your phone or computer. Nothing to install, no account.

[![Someone presses Make your own, puts a T. rex and a cat in the show, makes the cat go huge and writes what it says. They press Send it, and a friend opens the link, sees a closed curtain and starts the show. Then someone asks an AI for a skeleton who waits for a slow pizza, copies its answer and pastes it back, and the new show plays. They press Print the puppets, and the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>53 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chats are mock-ups, and the AI's answer is [one of the examples](examples/pizza.json).</sub>

Your AI is good at jokes and bad at joints. So shadowpin splits the job. The AI writes a short play and draws the puppets from simple shapes. shadowpin puts a hole in the right spot of both parts, with enough card around it. It finds out how far every arm can swing before it hits something, and where the sticks go. Then it performs the play for you.

Six shows are included. A dinosaur who can't reach his ice cream. A skeleton who ordered pizza in 1742. An octopus who gets a sweater with two sleeves.

## Make a show by hand, in a minute

Press **Make your own**. Pick puppets from any of the shows, write what they say, and choose how they say it: jump, shiver, fall over or go huge. Every line plays as soon as you write it. Press **Done**, then **Send it**: your friend gets a link to a closed curtain. No AI needed, and you can print these puppets too.

## Ask an AI for new puppets

1. [Open shadowpin](https://ravistakumar.github.io/shadowpin/).
2. Say what the show is about and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back and press **Paste the answer**, and the curtain opens. Grab a puppet by the arm and shake it. Press **Make it huge** to hold it close to the lamp.
4. Press **Print the puppets**. The first page shows how to make them.

The whole app is one file, so you can also keep it: open [`shadowpin.html`](shadowpin.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. shadowpin itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![A knight with a big sword trembles in front of a huge blurry monster. The monster comes closer to the sheet, shrinks, and turns out to be tiny and asks for cheese. The knight faints](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[shadowpin<br/>puts the joints in the right place]
    C -->|good| D[Watch the show, print the puppets]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Making it for real

You need stiff card (a cereal box is perfect), scissors, glue, tape, paper fasteners or thick thread, and some wooden sticks. For the theatre: a cardboard box, baking paper and an LED lamp.

- Print at **100%**. A4 and Letter both work. The first page has a line of 5 cm to check.
- Every hole has a letter. Put A on A and B on B, and push a pin through.
- Red stripes are windows, such as eyes. A grown-up cuts them with a craft knife. You can also leave them closed: the outline alone tells the story.
- Dots show where to tape the sticks, and a page tells you how long they should be.
- The last page is the play to read aloud, with who moves what.

Scissors and craft knives are sharp, and small parts are not for children under 3. Use a cool LED lamp, and never a candle near paper.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "shadowpin": { "command": "node", "args": ["/path/to/shadowpin/bin/shadowpin.mjs", "mcp"] }
  }
}
```

Then say "make a shadow puppet show about our cat and the vacuum cleaner". The AI gets a picture of the puppets and of three moments of the play, so it can look at its own design and improve it. The page lands in a `shadowpin` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/shadowpin/SKILL.md`](skills/shadowpin/SKILL.md).

**Scripts:**

```bash
node bin/shadowpin.mjs make examples/rex.json --picture
```

It writes the page and a picture, and exits with 0 when the show is ready. If the recipe needs changes, it lists them and exits with 1. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

All parts of a puppet are drawn in one picture, just as it looks when it is put together. A pin is one point in that picture. This is a complete show:

```json
{
  "name": "Boo",
  "music": "spooky",
  "puppets": [
    { "name": "ghost", "height": 12, "x": 0, "voice": "squeaky", "parts": [
      { "name": "sheet",
        "shapes": [{ "shape": "blob", "points": [[0, 12], [3.5, 9], [4, 1], [2, 2], [0, 0.6], [-2, 2], [-4, 1], [-3.5, 9]] }],
        "holes": [
          { "shape": "oval", "size": [1.5, 2], "at": [-1.3, 8.8], "look": [1, 0] },
          { "shape": "oval", "size": [1.5, 2], "at": [1.3, 8.8], "look": [1, 0] }
        ] },
      { "name": "arm", "pin": { "to": "sheet", "at": [2.4, 6], "swing": [-50, 40] }, "moves": "stick",
        "shapes": [{ "shape": "line", "points": [[2.4, 6], [4.6, 6.4], [6.6, 8.4]], "thick": 1.3 }] }
    ] }
  ],
  "play": [
    { "who": "ghost", "do": "pop", "says": "Boo!", "sound": "boing", "crowd": "gasp" },
    { "who": "ghost", "do": "wave", "says": "Sorry. Boo, please.", "crowd": "aww" }
  ]
}
```

The full format is in the [guide the AI reads](skills/shadowpin/SKILL.md), and there are six shows to start from in [`examples`](examples).

</details>

## Good to know

- **Do the puppets on the page move like the real ones?** They have the same parts, pins and limits, and every part has the weight of its piece of card. Real card rubs a bit more, so a loose pin helps.
- **What if a puppet can't work?** The page says what is wrong, such as an arm that nobody would ever see because it lies in front of the belly. It also writes a fix request for your AI.
- **What gets fixed by itself?** Thin necks get thicker, almost-touching shapes get joined, and an arm stops before it runs into another pin.
- **How sure is it?** The pins and the print are checked by software. Nobody has built the puppets from real card yet. If yours goes wrong, please [open an issue](https://github.com/ravistakumar/shadowpin/issues) with a photo.

## Licence

[MIT](LICENSE). The shows you make are yours.

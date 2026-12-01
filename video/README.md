# EdTech overview film

A 90-second product film (1920×1080, 30 fps, H.264 + AAC) made with [Remotion](https://www.remotion.dev). It plays on `/coaching`.

It's a separate project with its own `package.json`, so the app's dependencies and build are untouched. The app's lint, unit tests and type checks ignore this folder.

## What's in it

| Time | Scene | Shows |
| --- | --- | --- |
| 0–8 s | Opening | Logo and tagline |
| 8–18 s | Problem | Lesson links buried in a generic group chat (no messaging-app branding) |
| 18–30 s | Solution | The owner's dashboard of the demo centre |
| 30–60 s | Features | Members and invitations, the course editor, the lesson player, the Learners table |
| 60–75 s | Architecture | How the app is built, and the two layers that keep each centre's data separate |
| 75–90 s | Closing | "Start a free 4-week pilot" and the `/coaching` URL |

Every screen is a real screenshot of the app running the "Sharma Classes" demo centre, and every number comes from that demo data. No mock UI.

## Layout

- `src/Root.tsx`: the `EdTechOverview` composition. `src/Video.tsx` chains the scenes with `TransitionSeries` cross-fades.
- `src/scenes/`: one file per scene.
- `src/components/`: Background, AnimatedText, ScreenshotCard (with Highlight, Callout and Pointer), Logo, LightSweep, ProgressChart, ArchitectureDiagram.
- `src/lib/`: timing (scene lengths, easing), theme (the app's colours and fonts), fonts.
- `src/SoundDesign.tsx`: the score and sound effects, placed by frame.
- `public/shots/`: 2560×1600 screenshots. `public/audio/`: the original score and effects. `public/fonts/`: Source Serif 4 and Inter (SIL Open Font License).

## Commands

```bash
npm install
npm run studio       # preview and scrub in Remotion Studio
npm run render       # out/edtech-overview.mp4
npm run typecheck
```

To render with a Chrome you already have, set `REMOTION_BROWSER_EXECUTABLE` to its path.

### Regenerating assets

- **Screenshots:** create the demo centre in the backend (`DEMO_CENTRE_PASSWORD=… npm run demo:centre`), start the app against that database, then run `DEMO_CENTRE_PASSWORD=… node scripts/capture-shots.mjs` here. It uses the app's Playwright install.
- **Audio:** `npm run audio`. Everything is synthesised in code by `scripts/make-audio.mjs` (needs ffmpeg), so there are no third-party licences. To use a licensed track instead, replace `public/audio/score.mp3`.

### Publishing to the site

The site serves a smaller web encode of the render:

```bash
ffmpeg -i out/edtech-overview.mp4 -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k ../public/coaching/overview.mp4
```

```bash
ffmpeg -ss 57.4 -i out/edtech-overview.mp4 -frames:v 1 -vf scale=1280:-1 -c:v libwebp -quality 82 ../public/coaching/overview-poster.webp
```

## Licence

Remotion is free for individuals and companies of up to three people; larger companies need a [company licence](https://www.remotion.dev/license).

# Taylor Engagement Arcade

This is a Vite + React + Tailwind project that recreates a retro-arcade-style interactive recreation of a proposal scene.

Flow implemented:
1) Start scene: "Press Enter to Walk to Recreate Something!".
2) Walking Scene: each Enter key advances Taylor one step along a path.
3) Proposal Trigger: when Taylor reaches the garden spot the boyfriend appears.
4) Engagement Moment: BF speech shows, ring appears and question "Will you marry me?" with a single YES button.
5) After YES: confetti + ring animation + custom message. A looping 'waw' audio plays during proposal area (can be replaced later).

## Run locally
1. `npm install`
2. `npm run dev`

## Deployment
- Push to GitHub and import to Vercel. Vercel detects Vite.
- Ensure Node 18 is selected in Vercel (or the `engines` field in package.json will guide it).

Notes: Audio playback starts after a user gesture (pressing Enter) to comply with browser autoplay policies. Replace the placeholder audio logic with a real audio file if you wish.

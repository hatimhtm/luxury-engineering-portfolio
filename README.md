<p align="center">
  <img src="assets-readme/home.jpg" alt="The home page: I build apps, open a few. A phone with every app of the portfolio on its screen" width="100%" />
</p>

# hatimelhassak.is-a.dev

The portfolio of Hatim El Hassak, a product engineer who builds native apps for iPhone, Mac and Android, the websites and servers behind them, and films.

**Live:** [hatimelhassak.is-a.dev](https://hatimelhassak.is-a.dev)

## What's on it

- **Home**: one phone with every app on it. Press an icon and that app opens. Scroll, and the apps come out of the phone.
- **A page per project**, each with its own world and something to try: pull a scarf, ride a scooter, light a night market, take a wheel.
- **Films, About, Services, Stack and Contact**, each built around one idea of its own.
- **A phone version of its own**: its own layouts and its own movements, made for touch.

## How it's built

| | |
|---|---|
| **3D without a library** | Small WebGL2 engines written for this site: one draws the landscapes and the phone, another the solid figures of Services, Stack and Contact with real shadows. No three.js. |
| **Scroll** | Every scene is a function of the scroll position. Values go only to the elements that use them, sizes are read once and kept, and pictures go to the graphics card a strip per frame, so a phone keeps 60 frames a second. |
| **Moves between pages** | View Transitions: a pressed icon grows into its project, the name and the device travel from one project to the next. |
| **Blender** | The phone, the scooter, the perfume bottle and the lit stage are modelled and rendered in Cycles, then packed as layers with depth. |
| **Less motion** | With reduced motion on, every scene stands still in its best moment, and everything can still be read and pressed. |

**Stack:** Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Framer Motion, WebGL2, Phosphor icons, Satoshi and Clash Display (self-hosted), Blender (Cycles). Deployed on Vercel.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # what Vercel runs
```

## Credits

Satoshi and Clash Display by Indian Type Foundry, used under the ITF Free Font License. App screens belong to their apps' owners. Names and figures shown inside private tools are invented.

© 2026 Hatim El Hassak

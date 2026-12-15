# Redline

[Open the interactive night drive ↗](https://faizangit123.github.io/Redline_Car_Animation/)

A React and Three.js portfolio that takes visitors along a road at night. Scroll to move through the drive and move the pointer to explore the scene.

## Run locally

With Node.js and npm installed, run the following in a terminal.

```sh
git clone https://github.com/faizangit123/Redline_Car_Animation.git
cd Redline_Car_Animation/redline
npm ci
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` in the same directory to create the production files in `dist/`.

## Inside the drive

Start with [the React entry point](redline/src.jsx), which passes the scroll position to [the drive controller](redline/src/drive.js). The [road](redline/src/road.js), [surface materials](redline/src/surface.js), [effects](redline/src/effects.js) and [title](redline/src/title.js) are separate modules.

The browser review script lives in [redline/tests](redline/tests/).

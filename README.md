# InXpire Animator

**Turn flyers and finished designs into animated videos, right in your browser.**

Drop in a design, pick a style, download the video. There is no timeline to learn first, no account, and nothing is uploaded: your designs are opened, animated and exported on your own device.

**[Try it here](https://inxpireanimator.vercel.app)**. The Windows, Mac, Android and Figma plugin code is all here too.

![Twelve presets, moving](docs/presets.gif)

## What it does

- **Opens your real files:** PSD, PSB, PDF, AI, PixelLab, SVG and Figma, with their layers.
- **Reads the design:** a small AI model on your device works out which layer is the headline, the product, the logo or the button, and animates each one to suit.
- **Showcase:** more than 100 ways to present many flyers in 3D, such as rings, walls, folders and card decks.
- **Design:** more than 50 animation styles for one finished design.
- **Presets:** new styles as single files, each with its own settings.
- **Full control when you want it:** keyframes, easing curves, effects, backdrops, animated text and sound effects.
- **Exports** MP4 up to 4K and 60 fps, GIF, and see-through PNGs for After Effects.
- **Works offline** after the first visit, on a computer or a phone.

![The app](docs/app.webp)

## What is in here

| Folder | What it holds |
| --- | --- |
| `app` | The app itself: plain JavaScript, WebGL2 and CSS, with no framework |
| `build` | `build.py`, which makes the website, desktop and Android versions |
| `desktop` | The Windows, Mac and Linux app (Electron) |
| `android` | The Android app |
| `figma-plugin` | "Animate with InXpire", which sends a Figma design to the app |
| `presets` | The source of the presets and the tool that packs them |
| `vendor` | Libraries the app uses |

## Run it

You need Python 3 and Node.js.

```bash
cd build/fonts && npm ci && cd ../..
python3 build/build.py web site
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000. To put it online, upload the `site` folder to any static host.

## Desktop

```bash
cd desktop
npm ci
npm run build
npm run windows     # or: mac, mac-intel, linux
```

The app lands in `desktop/out`. `win.nsi` makes a Windows installer with NSIS. Mac builds are not signed.

## Android

```bash
bash android/build.sh
```

The notes at the top of that file say which tools it needs. The first run makes your own signing key in `android/key`. Keep it safe and private.

## Make a preset

A preset is `<id>.json` and `<id>.js`, with optional tile pictures. Look at `presets/rolodex.js` for a short example.

The app only opens presets that carry a matching stamp, and the InspiredDZN stamp is private. To use your own:

```bash
cd presets
node pack.mjs newkey        # makes signing-key.pem and prints the public half
```

Put the printed text in `KEY` in `app/packs.js`, build the app, then pack a preset with `node pack.mjs rolodex`. Never share `signing-key.pem`.

## Help out

Found a bug or have an idea for a style? Open an issue and attach a picture or a short video of it. For a change to the code, open a pull request and say what it does and how you tested it.

## Licence

InXpire Animator is open source under the [GNU AGPL, version 3](LICENSE). In short: you may use it, study it, change it and share it, also for paid work. If you share a changed version, or run one as a website for other people, you must share its code under the same licence.

The videos and pictures you make with it are yours.

Copyright (C) 2026 InspiredDZN

The libraries, fonts, sounds and AI model have their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md). The InXpire Animator and InspiredDZN names and logos belong to InspiredDZN.

## Made by

**InspiredDZN**, a creative designer and director from Nigeria.
[Instagram](https://instagram.com/inspireddzn) · [X](https://x.com/inspiredDZN) · [Behance](https://behance.net/inspireddzn) · [YouTube](https://youtube.com/@Inspireddesigner)

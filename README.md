# Find The Sound

**Too many tabs, and one of them is playing music. Which one?**

A free Chrome extension that puts a glowing, pulsing neon border around the page making noise, and jumps you straight to it with one shortcut.

![A music page with a glowing neon border that pulses and changes color](docs/glow.gif)

## What it does

- **Glowing border** around any page that is playing sound. It disappears when the sound stops.
- **Jump to the sound** from any Chrome window, or from another app. Press again for the next noisy tab.
- **Silence everything** at once. Press again to unmute.
- **🔊 in the tab's name**, so it is easier to spot in the tab row.
- **A count on the icon** showing how many tabs are making sound.

| Action | Mac | Windows / Linux |
|---|---|---|
| Jump to the playing tab | `Cmd+Shift+9`, or click the icon | `Ctrl+Shift+9`, or click the icon |
| Mute / unmute all noisy tabs | `Cmd+Shift+0` | `Ctrl+Shift+0` |

Change the shortcuts at `chrome://extensions/shortcuts`.

## Install

It is not in the Chrome Web Store, so you load it yourself:

1. On this page, click **Code**, then **Download ZIP**, and unzip it.
2. Put the folder somewhere permanent. Chrome runs the extension from there, so moving or deleting it breaks the extension.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and choose the unzipped folder (the one with `manifest.json` in it).
6. Click the puzzle piece in the toolbar and pin **Find The Sound**.

If you use several Chrome profiles, install it in each one.

## Privacy

No tracking, no accounts, no network requests. Nothing leaves your browser.

Chrome will warn that it can "read and change all your data on all websites". It needs that to draw the border and add the 🔊 on whichever page is playing. The code is short and has no dependencies: read [`background.js`](background.js).

## Good to know

- It mutes tabs; it does not pause them. A muted song keeps running silently.
- The border can't appear on Chrome's own pages, such as Settings or the Web Store. Jump and mute still work there.
- The border may not show over full-screen video.
- If your system is set to reduce motion, the border stays still instead of pulsing.
- Built and tested on a Mac. Windows and Linux should work but have not been tested.

## License

[MIT](LICENSE). Free to use, change and share.

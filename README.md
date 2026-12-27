# Essential: a calmer Spotify

**A minimal Spicetify theme that keeps what you need to play music and quietly removes the rest.** Inspired by Apple Music, with soft glass panels, a warm light mode and a dark mode.

![Essential in light and dark mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/preview.png)

## What you get

- **Light and dark mode:** switch any time with the button next to search.
- **One-click like:** the heart saves a song straight to Liked Songs. No playlist picker.
- **Live lyrics:** always beside your music, highlighted as the song plays.
- **A tidy library:** your playlists, liked playlists and podcasts in one simple list.
- **A floating glass player:** only the controls you use.

## A quieter home

Pages fade softly into the top bar, and the clutter around them is gone: no colored banners, no friend feed, no footer links.

![The home page in dark mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/home.png)

## Library, lyrics and queue

Your library is on the left. On the right, switch between lyrics with the next songs and the full queue. Click a lyric line to jump to it, or a song to play it.

![The library, the lyrics panel and the queue](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/panels.png)

## More room when you want it

Collapse either sidebar to a slim strip of covers. Your playlists and the next songs stay one click away.

![Both sidebars collapsed, in light mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/collapsed.png)

## Like and switch devices from the player

The heart sits next to the song. The headphones open a small list of your speakers, headphones and other devices.

![The player with the heart and the device list](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/player.png)

## Install

### From Marketplace

1. Open **Marketplace** in Spotify and go to **Themes**.
2. Set **Sort by** to **Last Updated** if you don't see Essential.
3. Open it and click **Install**.
4. Fully quit Spotify and open it again. Essential only loads completely after a restart.

Still looks the same, or only partly changed? Run this in a terminal, then open Spotify again:

```bash
spicetify apply
```

### By hand (macOS)

You need the Spotify desktop app and [Spicetify](https://spicetify.app/docs/getting-started). Run these one at a time:

```bash
git clone https://github.com/VanHieuVu/Essential.git ~/.config/spicetify/Themes/Essential
spicetify config current_theme Essential color_scheme Paper
spicetify config inject_css 1 replace_colors 1 inject_theme_js 1
spicetify backup apply
```

If macOS blocks the last step, allow your terminal app under **System Settings > Privacy & Security > App Management**, then reopen it and try again.

## Questions

### How do I add a song to a certain playlist?

Right-click the song and choose **Add to playlist**.

### Spotify updated and the theme is gone or looks wrong.

Run "spicetify backup apply" in your terminal. If it still looks wrong, [open an issue](https://github.com/VanHieuVu/Essential/issues) with a screenshot and your Spotify version.

### How do I remove it?

Click **Remove** in Marketplace. If you installed it by hand, run "spicetify restore" to get the normal Spotify back.

### Are the lyrics timed word by word?

Spotify only shares when each line starts, so the timing of the words inside a line is estimated.

### What does the script do?

It runs inside Spotify and uses your own session to show lyrics, playlists and devices, and to update your Liked Songs. It sends nothing anywhere else.

## Compatibility

Built and used on Spotify 1.3.14 for macOS with Spicetify 2.46.7. The top bar also makes room for the Windows window buttons, but this has only been checked on a test page, not on a real Windows computer. Linux and other Spotify versions are untested.

The pictures show the real theme on a demo page with made-up music. Not affiliated with Spotify or Apple.

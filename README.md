# Essential: a calmer Spotify

**A minimal Spicetify theme that keeps what you need to play music and quietly removes the rest.** Inspired by Apple Music, with soft glass panels, a warm light mode and a dark mode.

![Essential in light and dark mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/preview.png)

## What you get

- **Light and dark mode:** click the sun or moon at the bottom left to switch. Hold it to choose your colors.
- **One-click like:** the heart saves a song straight to Liked Songs. No playlist picker.
- **Live lyrics:** always beside your music, highlighted as the song plays.
- **A tidy library:** your playlists, liked playlists and podcasts in one simple list.
- **A floating glass player:** only the controls you use.
- **Your size:** three steps each for content size, font size and how clear the glass is.
- **A clean top bar:** your profile, Marketplace and the settings sit at the bottom left.
- **Your colors:** six sets that go together, or drag the triangle in the palette to make your own.

## A quieter home

Pages fade softly into the top bar, and the clutter around them is gone: no colored banners, no friend feed, no footer links.

![The home page in dark mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/home.png)

## Library, lyrics and queue

Your library is on the left. On the right, switch between lyrics with the next songs and the full queue. Click a lyric line to jump to it, or a song to play it. Drag the songs up and down to change what plays next. You can arrange your playlists and podcasts the same way.

![The library, the lyrics panel and the queue](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/panels.png)

## More room when you want it

Collapse either sidebar to a slim strip of covers. Your playlists and the next songs stay one click away. Or drag the inner edge of a sidebar to make it wider or narrower, and double-click the edge to reset it. Drag it small enough and it becomes the strip.

![Both sidebars collapsed, in light mode](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/collapsed.png)

## Your colors

Hold the light/dark button at the bottom left. Pick a set, or drag the triangle to choose your own background, sidebars and highlights.

![Video: switching between light and dark, picking a color set and dragging the triangle](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/colors-demo.webp)

![The color palette and the six color sets](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/colors.png)

## Your size and glass

Three steps each for the content size, the font size and how clear the glass is.

![The settings pop-up at the bottom left](https://raw.githubusercontent.com/VanHieuVu/Essential/main/images/settings.png)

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

### Everything is too small or too big. Can I change it?

Click the settings button at the bottom left. Each setting has three choices, and the middle one is the normal look. **Content size** changes the top bar, both sidebars and the player. **Font size** changes the text everywhere. **Glass** sets how much shines through the player, sidebars and pop-ups. To make the covers and pages in the middle bigger too, use Spotify's own zoom.

### Can I change the colors?

Yes. Hold the light/dark button at the bottom left, or right-click it. Pick one of six sets: Black, Dark blue or Green for dark mode, and Paper, Light blue or Rose for light mode.

To make your own, drag the three points of the triangle: background, sidebars and highlights. Around the palette the color changes, and towards the edge it gets stronger. If a color would make text hard to read, Essential adjusts it a little.

Light and dark mode each remember their own colors. Click a set again to go back to its recommended colors.

### Where did the lyrics or shuffle go?

When there is little room, in a small window or zoomed in, Essential shrinks both sidebars to covers first. Then it hides shuffle and repeat. If it gets really tight, the volume becomes just an icon: click it to mute, or scroll on it to change the volume. The button at the top of each sidebar opens it again.

### Does arranging my playlists change them in Spotify?

No. Your order is saved on this computer, inside the theme. It doesn't change your account or your other devices. New playlists appear at the top.

### Spotify updated and the theme is gone or looks wrong.

Run "spicetify backup apply" in your terminal. If it still looks wrong, [open an issue](https://github.com/VanHieuVu/Essential/issues) with a screenshot and your Spotify version.

### How do I remove it?

Click **Remove** in Marketplace. If you installed it by hand, run "spicetify restore" to get the normal Spotify back.

### Are the lyrics timed word by word?

Spotify only shares when each line starts, so the timing of the words inside a line is estimated.

### What does the script do?

It runs inside Spotify and uses your own session to show lyrics, playlists and devices, and to update your queue and Liked Songs. It sends nothing anywhere else.

## Compatibility

Built and used on Spotify 1.3.14 for macOS with Spicetify 2.46.7. People also use it on Windows, but I can only check Windows on a test page. In light mode, the box behind the Windows window buttons stays gray. Linux and other Spotify versions are untested.

The pictures show the real theme on a demo page with made-up music. Not affiliated with Spotify or Apple. Dark blue and Light blue use the Mocha and Latte colors from [Catppuccin](https://github.com/catppuccin/catppuccin) ([MIT license](https://github.com/VanHieuVu/Essential/blob/main/LICENSE-catppuccin)).

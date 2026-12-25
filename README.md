# PaperGlass

A minimal [Spicetify](https://spicetify.app) theme for the Spotify desktop app, inspired by Apple Music, with frosted glass panels.

- Dimmed paper light theme and a dark theme, with a switch next to search
- Left sidebar with Liked Songs on top and one list with covers, switched between your playlists, liked playlists and podcasts; collapses to a strip of covers
- One-click heart that adds a song straight to Liked Songs, without the playlist picker
- Right panel with lyrics and up next, or the full queue; collapses to a strip of covers
- Floating glass player and a small device pop-up

Built for Spotify 1.3.14 on macOS with Spicetify 2.46.7. Other versions may need small fixes, because some rules use Spotify's internal class names.

## Install (macOS)

You need the Spotify desktop app and [Spicetify](https://spicetify.app/docs/getting-started).

```bash
git clone https://github.com/VanHieuVu/PaperGlass.git ~/.config/spicetify/Themes/PaperGlass
spicetify config current_theme PaperGlass color_scheme Paper inject_css 1 replace_colors 1 inject_theme_js 1
spicetify backup apply
```

If macOS blocks the last step, allow your terminal app under System Settings > Privacy & Security > App Management, reopen it and run the step again.

After a Spotify update, run `spicetify backup apply` again. To go back to normal Spotify, run `spicetify restore`.

## Good to know

- Lyrics highlight word by word, but the timing within a line is estimated: Spotify only provides the start of each line.
- `theme.js` runs inside Spotify. It uses your own Spotify session to load lyrics, playlists and devices and to update your Liked Songs, and sends nothing anywhere else.

Not affiliated with Spotify or Apple.

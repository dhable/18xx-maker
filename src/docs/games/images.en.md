# Custom Images

You can add your own images to a game and use them by name in the game's JSON:

- **Icons** and **logos** are [SVG](https://developer.mozilla.org/en-US/docs/Web/SVG)
  files. An icon is used wherever the built-in icons are (the `icon` of a token
  or the `type` of an icon or terrain element), a logo as the `logo` of a token,
  such as a company token in a city.

An image is used as `custom/<name>`, for example `"icon": "custom/star"` or
`"logo": "custom/crest"`. The name is the name of the file without its
extension. There are built-in icons but no built-in logos. Your images never
replace a built-in one, and they are not part of the game's JSON file, so they
do not travel with it when you share the file.

## Names

A name starts with a letter or digit and then has letters, digits, dots,
dashes and underscores, at most 64 characters. Names that Windows reserves
(`con`, `nul`, `com1` and so on) cannot be used, and two names that only differ
in upper and lower case count as the same name.

## Where the images are kept

Put the files in the folder `<game>.assets` next to the game file, in the
folders `icons` and `logos`. A game `my-game.json` has its images in
`my-game.assets/icons/star.svg`.

- **Desktop app** and **command line** read that folder. The app watches it,
  so a changed image shows up at once. `maker export --assets <folder>` reads
  another folder, and `--no-assets` none.
- **Web app**: it shows the images it kept in your browser's storage for a
  game, but cannot add new ones. Use the desktop app or the command line for a
  game with custom images.
- **Bundled games** cannot take images. Save a copy of the game first.

Up to 200 images per game, 10 MB together and 512 KB for an SVG.

## SVG files

SVG files are cleaned up before they are shown: scripts, animations, links to
other files and external images are removed. The `color-*` classes of the
built-in icons work in your SVGs too, so they follow the theme colors. Draw
icons and logos in a square, centered on the middle of the image.

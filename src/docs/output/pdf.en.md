# PDF Output

Every export is a PDF of the map of a game.

## Application

On the 18xx Maker application you can browse to the map of a game and then
click on the export button:

![Toolbar of a game page with the export button circled](/images/export-button-light.png "The export button in the app's toolbar.")

> [!NOTE]
> If you are using 18xx Maker in a web browser please note that this button
> doesn't exist and instead shows a print icon. It only opens your browser's
> print menu.

![Toolbar of a game page in a web browser with the print button circled](/images/print-button-light.png "In a web browser the same spot shows the print button.")

This will expose a menu with export options: export the game as PDF documents.
Exporting this way _will_ respect any config options you have set in the app.
The _Export options_ entry opens a panel where you choose the map variation and
the folder, then exports them all at once. The panel starts with the options of
the game's `exports` field if it has one (see [Export
options](/docs/games/exports)), and what you change there wins. Press _Cancel
export_ in the panel to stop an export that is running; the files that are done
stay.

If you choose to export a game you are asked to pick a folder, and the app
remembers it: the next export opens in the same folder (or in the default one if
it no longer exists). The files go in a folder named after the game id, with a
`pdf` folder in it, the same as the command line. When the export is complete
the app will open the resulting folder if the _Open the folder after exporting_
setting is on.

## Command Line

> [!IMPORTANT]
> This workflow requires you to have the source code for the app and have
> followed the instructions for [local
> development](https://github.com/18xx-maker/18xx-maker/blob/main/DEVELOPMENT.md).

You can output straight to PDF files by running:

```bash
pnpm build && pnpm maker export <game>
```

where `<game>` is the id of a bundled game, or the path to a game file (it is
checked against the game schema first, and the folder is named after the file).
For example, here is the test game:

```bash
pnpm build && pnpm maker export 18Test
```

The map also comes as a paginated pdf (`-paginated`) when it does not fit on one
page of your paper.

`pnpm maker print 18Test` is the same thing (the game defaults to `18Test`).
Other useful options are `--variation 1` for one map variation,
`--config my-config.json` for your config file, `--out <folder>` for another
folder than `render` and `--jobs 3` to capture three files at the same time.
`pnpm maker help export` lists them all.

The map variation can also be set in the game file, in its `exports` field (see
[Export options](/docs/games/exports)). The game file has the default for that
game, and what you give on the command line wins over it. For example, with
`"exports": { "variation": 1 }` in the game, `pnpm maker export my-game.json`
exports only the second map, and `pnpm maker export my-game.json --variation all`
exports every one. The _Export options_ panel has the same option as a control,
starting with the game file's, and a button to go back to it.

Remember that this will not use the options setup in the browser config page. In
order to make your printed output identical to what you see in the browser, open
the [config](?config=true) panel and use "Download config.json" (or copy the json
found at the bottom) into a file, then pass it with `--config`:

```bash
pnpm maker export 18Test --config my-config.json
```

A config in `src/config.json` is used too, with `--config` on top of it.

This will build the app, then output the files into the `render/18Test` folder:

```
render
└── 18Test
    └── pdf
        └── 18test-map.pdf
```

The PDFs are in the `pdf` folder of the game folder. The files are named after
the game's title (the same names the app uses), the folder after the game id you
typed. PDFs are printed with their backgrounds, like the app does. The command
exits with code 1 if some documents could not be printed (the others are still
written) and with code 2 if it was used wrong, a game does not exist or the site
has not been built.

If you want to build all games at once you can run:

```bash
pnpm build && pnpm maker export --all
```

## Print Scale

If your printer prints a little too big or too small, set `printScale` in your
config (or in the _Layout_ section of the [config](?config=true) panel) to a
percentage from 50 to 200. 100 is the real size, 95 prints everything 5% smaller
and 105 prints everything 5% bigger, in both directions. The paper size and
margins stay the same, so a paginated map is laid out again: at a smaller scale
fewer pages are needed, at a bigger scale more. It scales what you see in the
app and in your browser's print menu. Exports (from the app or the command line)
always use the real size and ignore it. It is a setting of your printer, so a
game file cannot set it.

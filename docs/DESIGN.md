# Design

Getup is a closet, so the clothes are the design. They bring the color, the pattern and the shape.
The interface stays quiet around them, and everything below follows from that.

## Layout

The closet is laid out like a good shop's page: large pictures, small captions, and gaps thin enough that
the grid reads as one surface. Pieces are drawn to a rough scale (`styles/browse.css`), so a cap never
looks as big as a coat.

- **Phone:** pages and the one main action sit under the thumb. Panels rise from the bottom.
- **Desktop:** filters stand beside the grid. Panels slide in from the right, so the closet stays in view.
  The outfit maker puts the picture and the clothes side by side.

## Color

There is one accent, called the mark, after the chalk a tailor uses on cloth. It shows what is chosen, what
is focused, and today's date. It is never decoration, and never a button. Buttons are ink.

| Colorway        | Ground     | Tile           | Ink         | Mark       |
| --------------- | ---------- | -------------- | ----------- | ---------- |
| Chalk (default) | white      | cool off-white | near black  | chalk blue |
| Flannel         | warm gray  | pale gray      | brown black | oxblood    |
| Midnight        | blue black | mid gray       | off-white   | pale blue  |

Clothes always sit on a tile that is light enough for black pieces and dark enough for white ones. That is
why the tiles in Midnight are not dark.

## Type

One typeface, Jost, in two weights. It is drawn after the geometric type of the 1920s that fashion has used
ever since. Size and space show what matters, not weight or color. Labels are in sentence case.

## Shape

Tiles, buttons and panels have square corners, like cut cloth. The only round things are the add button and
the switches. In the outfit maker, the chosen piece gets a dashed line, like a chalk mark.

## Rules

- One solid button per screen. Other actions are outlined, and the least likely one is a plain link.
- Every color, size and duration comes from `src/styles/tokens.css`. A new colorway is one block there and
  one line in `src/lib/colorway.ts`.
- Text meets 4.5:1 contrast. Anything you tap is at least 44px on phones.
- Motion only explains where a panel came from. The one exception is the opening screen, where
  fabric swatches slide over one another and the name, cut from cloth, turns over letter by letter. It stays
  for 2.6 seconds so it can finish, and a tap skips it. All motion turns off with the system's reduced motion
  setting, and so does that wait.
- The opening screen's fabrics are random and have their own colors, in `src/opening/cloth.ts`. Letters are
  always dark with a cream edge and never share a color with the swatch, so the name reads on all of them.

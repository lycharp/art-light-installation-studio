<img src="poquitoware.png" alt="PoquitoWare" width="72">

# Light Installation Studio

A PoquitoWare app.

A live 3D studio for laser-cut light installations. Load a panel design, choose the bulb and colors, and walk around the room as the shadows, bounced color and floor reflections change.

![A cube with the garden medallion panel, lit from inside](preview.jpg)

## Use it

Open `index.html` through a web server, or use the GitHub Pages site for this repository. It needs a browser with WebGL2, such as a current Chrome, Edge, Firefox or Safari.

- **Look:** drag with the left mouse button.
- **Walk:** double-click to go forward, or hold the right mouse button and push the mouse the way you want to go. The arrow keys work too.
- **Walk around the art:** the button at the top circles the piece for you.
- **On a phone:** tap Panel, Light, Color or Room to slide the controls up, and drag them down to put them away. Push the round button to walk.
- **Panel designs:** one face of the piece, drawn flat. Black is metal, white is cut away. SVG, DXF, PNG and JPG files work.

Designs you load and versions you keep stay in your browser. Nothing is uploaded. A copied link holds the design itself, in the part of the address that browsers don't send to the web server.

## Run it on your computer

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is nothing to install or build.

## Versions

The number in the bottom right corner of the page (`#ver` in `index.html`) goes up with each release, so you can tell which one you are looking at.

- **Version 11:** A layout for phones. The art fills the screen, the controls slide up and away, and saving and sharing sit behind one button. The computer layout is the same.
- **Version 10:** Smoother videos, without black flashes and at 60 pictures a second. Choose the name of each file you save. Set how far the walk stays from the art. The piece now hangs square with the walls.
- **Version 9:** Fine patterns no longer flicker in videos or while anything moves. The walk around the art stays farther back, so you see more of the room.
- **Version 8:** Realistic visitors, who can stand or walk around and look at the art.
- **Version 7:** Copy a link that opens your exact design, and save the walk around the art as a video.
- **Version 6:** White balance. Colors now adjust to the bulb about the way eyes do, and you can change it.
- **Version 5:** Copy a color from any surface to any other.
- **Version 4:** Dark and shaded colors are truer. They used to come out too dark and too brown.
- **Version 3:** A Help tab that explains every option and how to make panel files. PoquitoWare branding.
- **Version 2:** The picture no longer freezes while you walk in a large window. Short pauses no longer make it blocky.
- **Version 1:** First release.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The page, its styles, and the WebGL2 shaders that trace the light |
| `studio.js` | Scene geometry, drawing, walking, controls, links, videos, and 4K stills |
| `design.js` | Built-in patterns, file loading, and checks for loose pieces and thin lines |
| `help.js` | The words in the Help tab |
| `visitors.js` | Poses the visitors, walks them around the art, and prepares them for the shader |
| `people.js` | The visitors' shapes, clothes and movements, written by `people/make_people.py` from four [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, MIT license |
| `mp4-muxer.js` | [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) 5.2.2, MIT license, unchanged. It packs the video file |
| `panels.js` | The sample panels as data, written by `panels/make_panels.py` |
| `panels/` | The sample panels as SVG files, and the script that draws them |

To redraw the samples, run `python3 make_panels.py` inside `panels/`. It needs `numpy` and `shapely`.

## What it doesn't model yet

Refraction through clear materials, light thrown onto walls by mirrored steel, panel thickness, and a different design on each face.

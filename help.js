// The Help tab. Each section is [title, HTML]. Control names match the labels in studio.js.
const HELP = (() => {
  const list = rows => `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const steps = rows => `<ol>${rows.map(r => `<li>${r}</li>`).join('')}</ol>`;
  const points = rows => `<ul>${rows.map(r => `<li>${r}</li>`).join('')}</ul>`;
  // Two small panels: every piece joined, and three pieces that would fall out
  const petals = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => `<ellipse cx="${cx + r}" cy="${cy}" rx="${r * .62}" ry="${r * .27}" transform="rotate(${i * 45} ${cx} ${cy})"/>`).join('');
  const frame = '<path fill-rule="evenodd" d="M0 0H100V100H0ZM8 8V92H92V8Z"/>';
  const good = `<svg viewBox="0 0 100 100" role="img" aria-label="A good panel: a flower joined to the border by stems"><rect width="100" height="100" fill="#fff"/>${frame}<path d="M47 5h6v90h-6zM5 47h90v6H5z"/><circle cx="50" cy="50" r="9"/>${petals(50, 50, 17)}</svg>`;
  const bad = `<svg viewBox="0 0 100 100" role="img" aria-label="A panel with a problem: three flowers float in the opening, joined to nothing"><rect width="100" height="100" fill="#fff"/>${frame}<g fill="#d3202f">${[[34, 34], [68, 44], [42, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>${petals(x, y, 8)}`).join('')}</g></svg>`;

  return [
    ['Quick start', steps([
      'In <b>Panel</b>, pick a shape and a pattern, or load your own panel design.',
      'In <b>Light</b>, choose the bulb and its watts.',
      'In <b>Color</b> and <b>Room</b>, set the paint colors and the size of the room.',
      'Click <b>Walk around the art</b> at the top, or walk around yourself.',
      'Click <b>Keep version</b> to compare ideas, <b>Save 4K still</b> or <b>Save video</b> to share a picture or a walk, or <b>Copy link</b> to let someone else walk around it.'
    ])],
    ['Moving around', list([
      ['Look', 'Drag with the left mouse button.'],
      ['Walk forward', 'Double-click. Keep clicking to keep going.'],
      ['Walk any direction', 'Hold the right mouse button and push the mouse the way you want to go. The arrow keys, W A S D and the arrow buttons do the same. The mouse wheel moves you forward and back.'],
      ['Walk around the art', 'Circles the piece slowly from well back in the room and keeps facing it. Lens width in the Room tab shows more or less of the room. For a flat panel it sweeps from side to side in front. Click in the room or press Esc to stop.'],
      ['Walk distance', 'Sets how close or far the walk stays from the art, also in a saved video. You can move it while you walk. The walk never goes through a wall, so to go farther back, make the room larger or raise Lens width in the Room tab.'],
      ['Entrance, Corner, Close, Beneath', 'Jump to a set place in the room.'],
      ['Cutaway', 'Shows the room from outside. Drag to turn it, and use the wheel to move closer.'],
      ['Touch screen', 'Drag to look, and pinch to move forward and back.']
    ])],
    ['On a phone', list([
      ['Controls', 'Tap Panel, Light, Color or Room to slide its controls up. Drag the grey bar down to put them away, or up for more room.'],
      ['Hide the buttons', 'Tap the art once. Tap again to bring them back.'],
      ['Walk', 'Push the round button the way you want to go, or tap the room twice to step forward.'],
      ['Places', 'The menu at the top left holds Entrance, Corner, Close, Beneath, Cutaway and Walk around the art.'],
      ['The three dots', 'Keep a version, copy a link, save a picture, redo, and this help.'],
      ['Save picture', 'Saves what you see, in the shape of your screen. Hold the phone sideways for a wide picture.'],
      ['Use the whole screen', 'On an iPhone, open the studio in Safari, tap Share, then Add to Home Screen. Versions you kept in Safari stay in Safari, so use Copy link to bring a design over.'],
      ['Movies', 'Saving a video works on a computer only. Copy the link and open it there.']
    ])],
    ['Panel options', list([
      ['Shape', 'Cube, pyramid, diamond, house or flat panel. Picking one also sets a typical size and height. The diamond has eight triangular faces.'],
      ['Pattern', 'The built-in designs. The same design goes on every face.'],
      ['Load your panel design', 'Uses your own file. See Making panel files below.'],
      ['How to read the file', 'Appears after you load a file. Change it if the studio guessed wrong about which parts are metal.'],
      ['Swap metal and openings', 'Also appears after you load a file. Tick it if the design looks inside out.'],
      ['Size', 'The width of the piece, or the height for a house. A larger piece in the same room gives sharper shadows that are enlarged less.'],
      ['Bottom edge above floor', 'How high the piece hangs. At zero it stands on the floor.'],
      ['Turn or Rotation', 'Turns the piece on its cable. A flat panel turns like a clock hand. At 0 the piece hangs square with the walls.'],
      ['Distance from wall', 'Flat panel only. Farther from the wall makes a larger, softer shadow.'],
      ['Pattern repeat', 'How many copies fill each face. Once is one large copy, and 4 × 4 is sixteen small ones. Smaller copies have finer lines, which blur sooner.'],
      ['Solid border', 'Adds plain metal around each face. It goes to zero when you load a file, because your file should include its own border.']
    ])],
    ['Light options', list([
      ['Bulb', 'Sets a typical brightness, color and glowing size for that kind of bulb.'],
      ['Watts', 'The power the bulb uses. The studio estimates lumens from it.'],
      ['Lumens', 'The light the bulb gives. If the box lists lumens, enter that figure, because it is more reliable than watts.'],
      ['Size of the glowing part', 'The most important setting for shadows. A small filament gives crisp edges, and a frosted globe gives soft ones. Use only the part that lights up, not the clear glass around it.'],
      ['Color temperature', 'Lower is warmer and more golden. Higher is cooler and bluer.'],
      ['Dimmer', 'Lowers the light. Halogen and incandescent bulbs also turn warmer as they dim.'],
      ['Bulb height inside', 'Moves the bulb up or down inside the piece, which stretches the pattern on the walls, ceiling and floor.'],
      ['Number of lamps, Lamps in front of panel, Lamp spread', 'Flat panel only. How many lamps shine on the panel, how far away they are, and how far apart. Each lamp adds its own shadow.'],
      ['Camera exposure', 'Brightens or darkens the picture, not the room. Leave it alone when you compare wattages.']
    ])],
    ['Color options', list([
      ['Palettes', 'Set all the colors at once.'],
      ['Panel outside, Panel inside', 'The paint on each side of the metal. The inside color matters more than you might expect, because light bounces off it into the room.'],
      ['Walls, Floor, Ceiling', 'Pale colors show the pattern best and bounce more light. Dark colors absorb it.'],
      ['Copy and Paste', 'Click Copy beside a color, then Paste beside each surface that should match it. All walls and Whole room fill several at once. Click Done when you finish. The undo arrow takes back a paste.'],
      ['Panel finish', 'Matte, gloss lacquer or mirror steel. It changes the reflections you see in the metal.'],
      ['White balance', 'How far the picture adjusts to the bulb\'s color. In a real room your eyes get used to most of a warm bulb\'s orange tint, and the standard choice copies that. Warm shows the full tint. Fully matched makes white paint look white under any bulb.']
    ])],
    ['Room options', list([
      ['Width, Depth, Ceiling height', 'A larger room makes the pattern bigger, softer and dimmer where it lands.'],
      ['Floor shine', 'From matte to polished. A polished floor mirrors the piece.'],
      ['Visitors', 'Adds up to four people for scale. The pattern falls on them, and they cast shadows.'],
      ['What visitors do', 'They can stand and look at the art, or walk around it and stop to look from different sides. They step aside for you and for each other. The picture is a little softer while they walk. They also walk in a saved video.'],
      ['Lens width', 'How much of the room you see at once. A wide lens stretches things near the edges.']
    ])],
    ['Saving and versions', list([
      ['Keep version', 'Stores the design with a small picture in the Versions tab. Opening one leaves you standing where you are.'],
      ['Save 4K still', 'Makes a large, clean picture of what you see now. It can take a while on a modest computer. You choose the file name when it is done. Click the button again to cancel.'],
      ['Copy link', 'Makes a web address that opens this exact design on the website, seen from where you are standing. Anyone with the link can open it, walk around and change their own copy. It never changes yours. Your own panel drawing is too large for a link, so send a scene file instead.'],
      ['Save video', 'Films one walk around the art as an MP4 of up to 30 seconds. It usually takes about five minutes, so keep the page in front until it finishes. Then you can watch it, name it and save it. Click the button again to cancel.'],
      ['Save scene file, Open scene', 'A scene file holds the whole setup, including your panel design. You choose the file name when you save it. Use it as a backup, to move to another computer, or to send to someone.'],
      ['Start over', 'Goes back to the starting scene. The undo arrow at the top brings yours back.']
    ])],
    ['Making panel files', `<p>Draw one face of the piece, flat, in solid black on white. Black is metal and white is cut away.</p>
      <div class="two"><figure>${good}<figcaption>Good: every piece is joined to the border.</figcaption></figure><figure>${bad}<figcaption>Problem: the red pieces touch nothing and would fall out.</figcaption></figure></div>` + steps([
      'Ask for the laser cutter\'s file first. DXF or SVG works best. An Illustrator file can be saved as SVG.',
      'To draw a new one, use Illustrator, or Inkscape, which is free. Make a square page for a cube or flat panel. For the diamond, draw a triangle as wide as the page.',
      'Draw the solid border first, right to the edges. The file is used as the whole face.',
      'Fill the metal with black and leave the openings white. Join every black piece to the border or to another black piece.',
      'Save as SVG. For a PNG or JPG, make it at least 1,000 pixels wide.',
      'If you only have a photo, take it straight on in even light. Make it pure black and white, and crop it to the panel\'s edges.'
    ]) + `<p>On a pyramid or house, each face trims off whatever falls outside its outline. The studio warns you about loose pieces and lines too thin to show.</p>
      <p>Start from a sample if you like. Each one opens in Illustrator or Inkscape.</p>
      <div class="samples">${Object.entries(PANELS).map(([k, p]) => `<button data-sample="${k}">Save ${p.name}, ${p.form === 'octa' ? 'diamond' : 'cube'}</button>`).join('')}</div>`],
    ['The numbers at the bottom', list([
      ['Crisp, Soft or Haze', 'Compares the blur at a shadow\'s edge with the thinnest lines in the shadow. Under 90% of the line width is Crisp, up to 200% is Soft, and above that is Haze. These cutoffs are a rule of thumb.'],
      ['Pattern growth', 'How much larger the pattern is on the wall than on the panel.'],
      ['Edge blur', 'How wide the fade from light to dark is at the edge of a shadow.'],
      ['Lux', 'How bright the wall is where light passes straight through an opening. Bounced light isn\'t counted.']
    ]) + '<p>Click <b>What these mean</b> in the room to see them worked out for your design.</p>'],
    ['What to keep in mind', points([
      '<b>This is a design guide, not a safety check.</b> Have a professional check heat, wiring, weight and how the piece hangs. A strong halogen bulb in a closed metal form gets very hot.',
      'Lumens are estimated from watts unless you enter the figure from the box.',
      'The studio treats the glowing part as round. A long filament is only approximate.',
      'It doesn\'t model clear or refracting materials, light thrown onto walls by mirrored steel, the thickness of the metal, or a different design on each face.',
      'Paint looks different on screen than on a wall. Test real samples under the real bulb.',
      'Thin lines that look fine here may still be too thin to cut. Ask your fabricator for their smallest size.',
      'Your designs and kept versions stay in this browser. Clearing its data removes them, so save a scene file as a backup.'
    ])],
    ['If something goes wrong', list([
      ['The room is blank', 'Quit the browser completely and open it again. If that doesn\'t help, try a current version of Chrome or Edge.'],
      ['The picture is soft or slow', 'It is softer while you move and sharpens when you stop. Close other copies of the studio, and pause video or screen recording. A smaller window also helps.'],
      ['Metal and openings are reversed', 'In Panel, tick Swap metal and openings.'],
      ['My design has gaps at its corners', 'The file has no border. Add one with Solid border, or draw it into the file.'],
      ['The shadows are too blurry', 'Make the glowing part smaller, make the piece larger, or use heavier lines.'],
      ['Save video doesn\'t work', 'Use a current version of Chrome or Edge on a computer. If it is very slow, close other tabs and programs that use video.'],
      ['The picture is too dark or washed out', 'Change Camera exposure in the Light tab.']
    ])]
  ];
})();

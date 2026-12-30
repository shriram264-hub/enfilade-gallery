const ROOMS = [
  { id: 'weather', name: 'Weather', wall: '#8f1f2b', ink: '#fff3e6', say: 'Air, water and light, each painted by the rule that moves it.' },
  { id: 'rules', name: 'Rules', wall: '#1c3f94', ink: '#fff6e6', say: 'What happens when a simple instruction is taken completely seriously.' },
  { id: 'creatures', name: 'Creatures', wall: '#f08a76', ink: '#2a1016', say: 'Nobody here was drawn from life. They all turned up anyway.' },
  { id: 'cities', name: 'Cities', wall: '#0f5c50', ink: '#f6f3dc', say: 'Built one window at a time, by a planner with no plan.' },
  { id: 'handmade', name: 'Handmade', wall: '#b3431b', ink: '#fff4e2', say: 'Woodblock, leaded glass, tile and wall painting. Old hands, borrowed with thanks.' },
  { id: 'printed', name: 'Printed', wall: '#9ccbd6', ink: '#141a2c', say: 'Pixels, pop, brush and ink, and one very confident skyscraper.' },
  { id: 'skies', name: 'Skies', wall: '#251732', ink: '#fbead2', say: 'The furthest things in the building. Bring a coat.' },
  { id: 'allhours', name: 'Allhours', wall: '#ece3d2', ink: '#1d1416', say: 'A style made up for this gallery. One place, broken into pieces, each piece painted at a different hour, all of it mended with gold.' },
  { id: 'garden', name: 'Garden', wall: '#e9ab22', ink: '#2a1808', say: 'The last room, and the one you could see from the front door.' }
];
const r90 = Math.PI / 2;
// slot: FL and FR face you beside the doorway, L and R hang on the side walls, E is the far wall
const WORKS = [
  ['orchard', 'Orchard, remembered', 'Branching trees, then thousands of brush strokes', 'Each limb splits into smaller limbs until it runs out of nerve, and the tips flower. A second pass forgets the drawing and paints it again from colour alone.', 0, 'FL', 2.2, 2.7, 4],
  ['moon', 'Night fishing', 'Moonlight, then brush strokes that orbit it', 'Strokes in the sky bend around the moon. Strokes in the water lie flat. That one difference is all that separates air from lake.', 0, 'FR', 2.2, 2.7, 3],
  ['dunes', 'Four walkers, late', 'Folded noise in five layers, with grain', 'Random hills are folded at the middle, which turns soft bumps into sharp crests. The walkers are eight shapes in total, and they carry the whole scale.', 0, 'L', 3.6, 2.4, 7],
  ['tide', 'Undertow', '6,200 lines released into a current', 'Five hidden whirlpools pull at a steady current. Each line is dropped in and followed for 24 steps. A few, in coral, went in late.', 0, 'R', 3.6, 2.4, 2],
  ['swarm', 'One point, travelling', 'A strange attractor, millions of steps long', 'A single dot jumps around the paper following two lines of trigonometry. It never settles. The ink is darker wherever it kept coming back.', 1, 'FL', 2.5, 2.5, 5],
  ['tiles', 'Thirty-six decisions', 'Seven shapes, six colours, four rotations', 'Each square chooses for itself and ignores its neighbours. Any face, bird or sailing boat you find in it is your own contribution.', 1, 'FR', 2.5, 2.5, 11],
  ['nobody', 'Portrait of nobody', '104 lines, pushed by an invisible face', 'No line here draws a face. They are level rows, lifted where a nose or brow would be. Repaint it and somebody else fails to exist.', 1, 'L', 2.3, 2.9, 1],
  ['bulge', 'Something under the cloth', 'A checkerboard and three lenses', 'The board is perfectly regular. Three round lenses bend it, and your eye would rather believe in a ball than in arithmetic.', 1, 'R', 2.7, 2.7, 6],
  ['cat', 'Cat, reconsidering', 'Cut shapes on patterned paper', 'The wallpaper, the rug, the coat and the direction of the stare are all left to chance. The attitude is not.', 2, 'FL', 2.2, 2.7, 3],
  ['moth', 'Specimen that never was', 'Two wing outlines, mirrored, then combed with fur', 'One side is grown at random and the other is its reflection. The catalogue number belongs to no catalogue.', 2, 'FR', 2.5, 2.4, 3],
  ['koi', 'Koi, no hurry', 'Bent spines, dropped shadows, a ring of lilies', 'Each fish is a curved line wearing a body. They are placed so that none crowds another, which is more than most ponds manage.', 2, 'L', 3.4, 2.4, 3],
  ['peacock', 'Peacock arithmetic', 'Nine rows of feathers, evenly shared out', 'One feather, repeated a few hundred times around a half circle, with each row shifted by half a step. Vanity turns out to be mostly division.', 2, 'R', 3.4, 2.5, 3],
  ['hill', 'Hill town, noon', 'Houses stacked from back to front', 'Every house picks its own height, colour and shutters, and none of them asked permission. The church got the top because it was built first.', 3, 'FL', 2.2, 2.7, 3],
  ['stepwell', 'The way down to the water', 'One staircase, repeated in seven tiers', 'A tribute to the stepwells of western India. The stone cools as it goes down, and a few people in bright cloth show you how deep it is.', 3, 'FR', 2.5, 2.5, 8],
  ['city', 'City, still awake', 'Four layers of towers and their reflection', 'Whether each window is lit is a coin toss, weighted differently for every building. The river simply repeats what it is told, badly.', 3, 'L', 3.6, 2.4, 3],
  ['harbour', 'Harbour, five o’clock', 'Up to nine boats, painted wet', 'The boats are drawn flat and clean, then the whole harbour is repainted in strokes that run level across the water and drift in the sky.', 3, 'R', 3.6, 2.4, 3],
  ['eclipse', 'Four minutes of night', '9,000 hairs of light', 'Every streak starts at the edge of the disc and is combed outwards by noise. The bright bead is the last of the sun getting through.', 6, 'FL', 2.2, 2.7, 3],
  ['orrery', 'A model of somewhere else', 'Seven orbits, no known system', 'The planets, their moons and the distances are invented on the spot. The sun looks as though it knows.', 6, 'FR', 2.5, 2.5, 3],
  ['planet', 'Planet with bad weather', 'Bands of noise wrapped round a ball', 'The stripes are straight until a second layer of noise stirs them. There is one large storm, and it moves whenever you repaint.', 6, 'L', 3.5, 2.4, 8],
  ['spiral', 'Spiral, unhurried', '62,000 stars on winding arms', 'Each star is given an arm, a distance and a small mistake. Without the mistakes it is a diagram. With them it is a galaxy.', 6, 'R', 2.6, 2.6, 8],
  ['wave', 'Big water, small boats', 'A printed wave, after the Japanese woodblock', 'Fourteen bands of blue run up the wave and meet at its tip, where every claw of foam grows two smaller claws. The rowers have seen it.', 4, 'L', 3.6, 2.4, 3],
  ['rose', 'Rose for a north wall', 'A leaded window, folded into petals', 'One petal is designed at random, then turned around the centre until it closes. Changing a single pane changes the whole window.', 4, 'FL', 2.5, 2.5, 8],
  ['octopus', 'Octopus, thinking in eights', 'Several thousand tiles', 'The octopus is painted quickly, then rebuilt in small squares, each cut slightly wrong on purpose. The wobble is what makes it look laid by hand.', 4, 'FR', 2.3, 2.6, 3],
  ['dance', 'The spiral dance', 'White figures on earth, after Warli painting', 'Warli painters of Maharashtra build whole villages from circles, triangles and lines. This is a small homage: one dancer, following the next, around the drummer.', 4, 'R', 2.8, 2.6, 3],
  ['camp', 'Last one awake', 'Drawn at about 180 pixels across', 'Six sky colours are made to look like dozens by a pattern of sixteen thresholds, the trick old computers used for every sunset they ever showed.', 5, 'L', 3.6, 2.4, 3],
  ['deco', 'The confident building', 'Straight lines, five setbacks, one sunrise', 'Each tower steps back five times and gets thinner by the same amount. Do that anywhere and people will call it an era.', 5, 'FL', 2.2, 2.7, 3],
  ['ink', 'Rain leaving the valley', 'Washes of a single ink, and one red seal', 'Every range is the same mountain rule, paler with distance. The mist is simply where the ink was told to stop.', 5, 'FR', 2.2, 2.7, 3],
  ['pop', 'Pineapple, repeatedly', 'One fruit, misprinted in many colours', 'The fruit never changes. Only the ink does, chosen so that no two neighbours in a row share a background.', 5, 'R', 2.7, 2.7, 3],
  ['hlight', 'The keeper’s day', 'Allhours: thirty pieces, dawn to night', 'Read it from left to right. The sun rises over the boats, crosses the bay and sets behind the lighthouse, and by the last few pieces the lamp is lit.', 7, 'L', 3.6, 2.4, 9],
  ['hoak', 'One tree, one day', 'Allhours: thirty pieces, dawn to night', 'The tree is drawn once for each piece and lit again each time. Birds have the morning. The fireflies get the rest.', 7, 'FL', 2.5, 2.5, 3],
  ['hvalley', 'Several suns over a lake', 'Allhours: thirty pieces, dawn to night', 'There is only one sun. You are seeing it at every hour it was asked to pose.', 7, 'FR', 2.6, 2.4, 9],
  ['hcanal', 'Everyone comes home', 'Allhours: thirty pieces, dawn to night', 'The windows on the left are waiting for morning, and the windows on the right have their lamps on. Same street, same day.', 7, 'R', 3.6, 2.4, 3],
  ['strata', 'Slow stone', 'Noise, bent by noise', 'One field of noise pushes a second out of place, much as pressure folds rock. The gold seams follow lines of equal height.', 8, 'L', 3.5, 2.5, 8],
  ['vessels', 'Three vessels and a few oranges', 'Turned profiles, then brush strokes', 'The pots are thrown as a potter would throw them: one outline, spun. The flowers are different every time. The oranges insist on staying put.', 8, 'R', 2.4, 2.9, 2],
  ['garden', 'The garden at the end', 'Thousands of flowers, planted at random', 'The flowers grow in drifts because each looks to a slow map of colour underneath, and the path was kept clear so you could get in.', 8, 'E', 5.6, 2.8, 5]
].map(([p, t, m, d, room, slot, w, h, s]) => {
  const far = -10 * (room + 1), side = room ? far + 5 : far + 6, at = { FL: [-3.9, far, 0], FR: [3.9, far, 0], L: [-6, side, r90], R: [6, side, -r90], E: [0, far, 0] }[slot];
  return { p, t, m, d, room, w, h, s, s0: s, x: at[0], z: at[1], r: at[2] };
}).sort((a, b) => a.room - b.room);
const PX = 370;
const NAMES = { orchard: 'Orchard', moon: 'Moonlit lake', dunes: 'Dunes', tide: 'Current', swarm: 'Travelling point', tiles: 'Tiles', nobody: 'Portrait', bulge: 'Lenses', cat: 'Cat', moth: 'Moth', koi: 'Koi', peacock: 'Peacock', hill: 'Hill town', stepwell: 'Stepwell', city: 'City', harbour: 'Harbour', eclipse: 'Eclipse', orrery: 'Orrery', planet: 'Planet', spiral: 'Galaxy', wave: 'Wave', rose: 'Rose window', octopus: 'Octopus', dance: 'Spiral dance', camp: 'Campfire', deco: 'Tower', ink: 'Ink mountains', pop: 'Pineapple', hlight: 'Lighthouse', hoak: 'Tree', hvalley: 'Valley', hcanal: 'Canal street', strata: 'Stone', vessels: 'Still life', garden: 'Garden' };

// The daily picture. The date alone decides it, so everyone sees the same one and old days never change.
// Do not reorder or extend these two lists: past pictures depend on them. For new painters, start a second list from a future date.
const DAY1 = Date.UTC(2026, 11, 30), DAILY = ['koi', 'hcanal', 'wave', 'cat', 'planet', 'orchard', 'deco', 'moth', 'hlight', 'city', 'garden', 'octopus', 'dunes', 'peacock', 'ink', 'harbour', 'rose', 'swarm', 'hill', 'eclipse', 'vessels', 'camp', 'tide', 'hvalley', 'stepwell', 'pop', 'moon', 'nobody', 'dance', 'spiral', 'hoak', 'tiles', 'orrery', 'bulge', 'strata'], WEAR = ['hours', 'plain', 'stitch', 'dots', 'plain', 'mosaic', 'engrave', 'pixel'];
const WORN = { plain: ['freshly painted', 'Painted once, on its own day, and never changed.'], hours: ['at all hours', 'Finished in Allhours: broken into thirty pieces, each at its own time of day, and mended with gold.'], mosaic: ['in small tiles', 'Finished as a mosaic, each tile cut a little wrong on purpose.'], stitch: ['in cross-stitch', 'Finished in cross-stitch, two threads to every square.'], dots: ['in halftone', 'Finished in four inks, as dots that only agree from a distance.'], engrave: ['engraved', 'Finished as an engraving: one ink, one direction, and lines that swell in the shadows.'], pixel: ['in pixels', 'Finished in pixels, with a very short list of colours.'] };
function daily(n) {
  const i = n - 1, c = i / DAILY.length | 0, R = rng(40 + c), l = [...DAILY]; if (c) for (let k = l.length - 1; k > 0; k--) { const j = R() * (k + 1) | 0; [l[k], l[j]] = [l[j], l[k]]; }
  const p = l[i % l.length]; let f = WEAR[(i + c * 3) % WEAR.length]; if ((f === 'hours' && p[0] === 'h' && p !== 'hill') || (f === 'mosaic' && p === 'octopus') || (f === 'pixel' && p === 'camp') || (f === 'dots' && p === 'pop')) f = 'plain';
  const k = WORKS.find(k => k.p === p), when = new Date(DAY1 + i * 864e5), date = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { p, f, n, when, date, t: `${NAMES[p]}, ${WORN[f][0]}`, m: `Daily picture no. ${n}, ${date}`, d: WORN[f][1], room: k.room, w: k.w, h: k.h, s: 5000 + n * 37, s0: 5000 + n * 37 };
}
const dayNumber = (d = new Date()) => Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY1) / 864e5) + 1);

// Box models for the cars and the player, built facing -Z.
// (Keep imports out of this file: the single-file exporter inlines it.)

const linear = (c) => Math.round(((c / 255) ** 2.2) * 65535);

function boxes(list) {
  const positions = [];
  const normals = [];
  const colours = [];
  const indices = [];
  for (const [x0, y0, z0, x1, y1, z1, rgb, glow] of list) {
    const faces = [
      [[0, 1, 0], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]],
      [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
      [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]],
      [[0, 0, -1], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]]],
      [[1, 0, 0], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]]],
      [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]],
    ];
    for (const [n, quad] of faces) {
      const base = positions.length / 3;
      for (const v of quad) {
        positions.push(...v);
        normals.push(...n);
        colours.push(linear(rgb[0]), linear(rgb[1]), linear(rgb[2]), glow ? 32768 : 65535); // alpha 0.5 = light
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), colours: new Uint16Array(colours), indices: new Uint32Array(indices) };
}

export const CAR_COLOURS = [[40, 90, 170], [200, 200, 205], [45, 45, 50], [40, 130, 80], [235, 235, 230], [225, 170, 30], [200, 35, 30]];

const GLASS = [55, 80, 105];
const TYRE = [20, 20, 22];
const TRIM = [60, 62, 66];
const LIGHTS = (front, back, y0, y1) => [
  [-0.78, y0, front - 0.03, -0.42, y1, front, [255, 250, 210], true], [0.42, y0, front - 0.03, 0.78, y1, front, [255, 250, 210], true],
  [-0.82, y0, back, -0.45, y1, back + 0.03, [230, 20, 20], true], [0.45, y0, back, 0.82, y1, back + 0.03, [230, 20, 20], true],
];
const WHEELS = (zs) => zs.flatMap((z) => [[-1.0, 0, z, -0.74, 0.68, z + 0.7, TYRE], [0.74, 0, z, 1.0, 0.68, z + 0.7, TYRE],
  [-1.02, 0.22, z + 0.22, -0.98, 0.46, z + 0.48, [170, 170, 175]], [0.98, 0.22, z + 0.22, 1.02, 0.46, z + 0.48, [170, 170, 175]]]);

/** Saloon car, 4.4 m long, facing -Z. */
export function carModel(paint) {
  return boxes([
    [-0.95, 0.35, -2.2, 0.95, 0.95, 2.2, paint],
    [-0.97, 0.3, -2.25, 0.97, 0.45, -2.05, TRIM], [-0.97, 0.3, 2.05, 0.97, 0.45, 2.25, TRIM],
    [-0.85, 0.95, -0.55, 0.85, 1.45, 1.25, GLASS],
    [-0.88, 1.45, -0.45, 0.88, 1.55, 1.15, paint],
    [-0.88, 0.95, -0.15, 0.88, 1.45, 0.05, paint], // door pillar
    [-1.08, 0.95, -0.75, 0.95, 1.05, -0.62, TRIM], [0.95, 0.95, -0.75, 1.08, 1.05, -0.62, TRIM], // mirrors
    ...LIGHTS(-2.2, 2.2, 0.6, 0.8), ...WHEELS([-1.75, 1.05]),
  ]);
}

/** Delivery van, taller and boxier. */
export function vanModel(paint) {
  return boxes([
    [-1.0, 0.35, -2.5, 1.0, 2.2, 2.5, paint],
    [-0.9, 1.2, -2.53, 0.9, 1.9, -2.5, GLASS],
    [-1.03, 1.2, -2.3, 1.03, 1.85, -1.4, GLASS],
    [-1.02, 0.3, -2.55, 1.02, 0.5, -2.3, TRIM], [-1.02, 0.3, 2.3, 1.02, 0.5, 2.55, TRIM],
    ...LIGHTS(-2.5, 2.5, 0.65, 0.95), ...WHEELS([-2.0, 1.3]),
  ]);
}

/** Pickup truck: cab and open bed. */
export function pickupModel(paint) {
  return boxes([
    [-1.0, 0.4, -2.6, 1.0, 1.05, -0.4, paint],
    [-0.95, 1.05, -1.5, 0.95, 1.75, -0.4, paint],
    [-0.9, 1.15, -1.53, 0.9, 1.65, -1.5, GLASS],
    [-0.97, 1.15, -1.4, 0.97, 1.65, -0.6, GLASS],
    [-1.0, 0.4, -0.4, 1.0, 0.6, 2.4, TRIM],
    [-1.0, 0.6, -0.4, -0.88, 1.15, 2.4, paint], [0.88, 0.6, -0.4, 1.0, 1.15, 2.4, paint], [-1.0, 0.6, 2.28, 1.0, 1.15, 2.4, paint],
    ...LIGHTS(-2.6, 2.4, 0.7, 0.95), ...WHEELS([-2.1, 1.25]),
  ]);
}

export const VEHICLES = [carModel, vanModel, pickupModel];

/** A puff of smoke: a unit cube, scaled when drawn. */
export const puffModel = (shade) => boxes([[-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, [shade, shade, shade]]]);

export const bodyModel = () => boxes([
  [-0.28, 0.82, -0.14, 0.28, 1.45, 0.14, [45, 60, 90]],
  [-0.42, 0.85, -0.09, -0.29, 1.42, 0.09, [45, 60, 90]],
  [0.29, 0.85, -0.09, 0.42, 1.42, 0.09, [45, 60, 90]],
  [-0.15, 1.48, -0.15, 0.15, 1.78, 0.15, [190, 140, 105]],
  [-0.16, 1.7, -0.14, 0.16, 1.82, 0.17, [45, 30, 20]],
]);
/** A leg hanging from the hip at the origin. */
export const legModel = () => boxes([[-0.11, -0.84, -0.11, 0.11, 0, 0.11, [35, 35, 40]]]);

/** Column-major translate * rotateY(heading) * rotateX(pitch). */
export function modelMatrix(x, y, z, heading, pitch = 0, k = 1) {
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  return new Float32Array([c * k, 0, -s * k, 0, s * sp * k, cp * k, c * sp * k, 0, s * cp * k, -sp * k, c * cp * k, 0, x, y, z, 1]);
}

export const SHIRTS = [[170, 50, 50], [60, 130, 90], [200, 170, 70], [120, 80, 150], [220, 220, 215], [50, 110, 160]];

/** A passer-by's torso and head (legs are legModel). */
export const personModel = (shirt) => boxes([
  [-0.26, 0.82, -0.13, 0.26, 1.42, 0.13, shirt],
  [-0.38, 0.88, -0.08, -0.27, 1.38, 0.08, shirt],
  [0.27, 0.88, -0.08, 0.38, 1.38, 0.08, shirt],
  [-0.14, 1.45, -0.14, 0.14, 1.73, 0.14, [175, 125, 95]],
]);
/** The same person lying on the ground. */
export const fallenModel = (shirt) => boxes([
  [-0.26, 0.05, -0.6, 0.26, 0.3, 0, shirt],
  [-0.14, 0.05, -0.92, 0.14, 0.32, -0.63, [175, 125, 95]],
  [-0.22, 0.05, 0, -0.02, 0.24, 0.84, [35, 35, 40]],
  [0.02, 0.05, 0, 0.22, 0.24, 0.84, [35, 35, 40]],
]);

export const policeModel = () => {
  const white = [235, 235, 235];
  const black = [25, 28, 35];
  const list = [
    [-0.95, 0.35, -2.2, 0.95, 0.95, 2.2, black],
    [-0.97, 0.45, -0.8, 0.97, 0.97, 1.2, white],
    [-0.85, 0.95, -0.7, 0.85, 1.45, 1.3, [70, 100, 130]],
    [-0.88, 1.45, -0.6, 0.88, 1.55, 1.2, white],
  ];
  for (const x of [-1.02, 0.77]) for (const z of [-1.75, 1.05]) list.push([x, 0, z, x + 0.25, 0.68, z + 0.7, [20, 20, 22]]);
  return boxes(list);
};
export const sirenModel = (red) => boxes([[red ? -0.65 : 0.05, 1.55, 0.1, red ? -0.05 : 0.65, 1.75, 0.45, red ? [255, 20, 20] : [30, 80, 255], true]]);
/** Tall beam marking a job destination. */
export const markerModel = (c = [255, 200, 20], height = 40) => boxes([
  [-0.35, 0, -0.35, 0.35, height, 0.35, c, true],
  [-3, 0.3, -3, 3, 0.45, -2.5, c, true], [-3, 0.3, 2.5, 3, 0.45, 3, c, true],
  [-3, 0.3, -2.5, -2.5, 0.45, 2.5, c, true], [2.5, 0.3, -2.5, 3, 0.45, 2.5, c, true],
]);

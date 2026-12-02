import numpy as np, sys
from PIL import Image
H = np.load('work/H.npy')[::-1]  # north-up
def shade(h, cell):
    gy, gx = np.gradient(h, cell)
    l = np.array([-0.6, 0.6, 0.55]); l /= np.linalg.norm(l)
    n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip(n @ l, 0, 1)
def img(h, cell, out):
    s = shade(h, cell)
    c = np.zeros(h.shape + (3,))
    t = np.clip(h / 4000, 0, 1)[..., None]
    land = np.array([0.35, 0.55, 0.3]) * (1 - t) + np.array([0.75, 0.65, 0.55]) * t
    c = np.where(h[..., None] > 0, land * (0.35 + 0.8 * s[..., None]), np.array([0.1, 0.3, 0.5]))
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(out)
step = int(sys.argv[1]) if len(sys.argv) > 1 else 8
img(H[::step, ::step], 62.5 * step, 'work/prev_all.png')
# Big Island close-up and Kauai/Oahu
def crop(x0, x1, y0, y1, name, st=2):
    X0, Y0 = -300000, -196000; NY = H.shape[0]
    c0 = int((x0 - X0) / 62.5); c1 = int((x1 - X0) / 62.5)
    r0 = NY - int((y1 - Y0) / 62.5); r1 = NY - int((y0 - Y0) / 62.5)
    img(H[r0:r1:st, c0:c1:st], 62.5 * st, name)
crop(130000, 290000, -190000, -30000, 'work/prev_big.png', 3)
crop(-275000, -200000, 120000, 185000, 'work/prev_kauai.png', 1)
crop(-125000, -40000, 60000, 130000, 'work/prev_oahu.png', 1)

"""United v2: one coherent stylized-cartoon environment set for "If United Go Down".

Run: blender --background --factory-startup --python build_united_v2.py
All coordinates in this file are THREE.JS axes (X right, Y up, +Z toward camera), metres.
Helpers/legacy hero props come from build_united_props.py (read only, never modified).
"""
import os, math, json, random
_here = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(_here, "build_united_props.py"), encoding="utf-8").read()
exec(compile(_src.replace("\nmain()\n", "\n"), "build_united_props.py", "exec"), globals())

ASSETS = os.path.normpath(os.path.join(HERE, "..", "web", "assets", "united_v2"))
PREVIEWS = os.path.join(HERE, "previews_v2")
BLEND = os.path.join(HERE, "united_v2.blend")

# ---------------------------------------------------------------- shared palette (role based)
PAL.update({
    "wood": ("#9a7556", .75, 0, 0), "wood_lt": ("#b08c68", .75, 0, 0), "wood_dk": ("#6d5345", .75, 0, 0),
    "navy": ("#2b3450", .80, 0, 0), "navy_lt": ("#39445f", .78, 0, 0), "navy_trim": ("#4b5875", .72, 0, 0),
    "floor_n": ("#353e57", .80, 0, 0), "seam": ("#242b40", .85, 0, 0),
    "party_wall": ("#a7b6c2", .82, 0, 0), "party_panel": ("#b7c4ce", .80, 0, 0), "party_trim": ("#e4d9c0", .70, 0, 0),
    "teal_wall": ("#24364c", .82, 0, 0), "teal_floor": ("#2f435c", .80, 0, 0), "locker": ("#3b5475", .65, .15, 0),
    "locker_dk": ("#2d405c", .68, .15, 0), "void": ("#151c2c", .85, 0, 0), "void2": ("#1e273b", .85, 0, 0),
    "plum": ("#342c46", .82, 0, 0), "plum_lt": ("#453a58", .78, 0, 0), "door_warm": ("#8a6647", .70, 0, 0),
    "door_plum": ("#4b4060", .70, 0, 0), "door_cool": ("#495a7a", .65, .10, 0), "door_cool_dk": ("#35425e", .68, .10, 0),
    "red_dk": ("#7c2f3b", .68, 0, 0), "rubber": ("#2c3244", .85, 0, 0), "screen_dk": ("#1d2740", .60, 0, 0),
    "screen_blue": ("#8fc4ee", .55, 0, .55), "exit_green": ("#79c79a", .60, 0, .35),
    "bottle": ("#2f6a4c", .55, .05, 0), "foil": ("#d9b45e", .55, .30, 0), "cork": ("#c39562", .85, 0, 0),
    "glass": ("#bfe3f7", .55, 0, 0), "glass_red": ("#e0485a", .55, 0, .25), "jar_glass": ("#b5d3e6", .55, 0, 0),
    "confetti_a": ("#d68c45", .7, 0, 0), "confetti_b": ("#5899b8", .7, 0, 0), "confetti_c": ("#d45b66", .7, 0, 0),
    "confetti_d": ("#cfa846", .7, 0, 0), "canopy_a": ("#526b8e", .70, 0, 0), "canopy_b": ("#6a82a6", .70, 0, 0),
    "manila": ("#d8c290", .80, 0, 0),
})
ALPHA = {"glass": .38, "glass_red": .72, "jar_glass": .34}
_base_mat = mat


def mat(key):
    fresh = key not in MATS
    m = _base_mat(key)
    if fresh and key in ALPHA:
        m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = ALPHA[key]
        m.surface_render_method = 'BLENDED'
        m.use_backface_culling = False
    return m


# ---------------------------------------------------------------- node helper (three.js axes)
def V3(x, y, z):
    return Vector((x, -z, y))


def prism_geo(pts, z0, z1, bev=0.0):
    n = len(pts)
    v = [V3(x, y, z0) for x, y in pts] + [V3(x, y, z1) for x, y in pts]
    f = [list(range(n)), list(range(n, 2 * n))] + [[i, (i + 1) % n, (i + 1) % n + n, i + n] for i in range(n)]
    geo = _from_lists(v, f)
    if bev <= 0:
        return geo
    bm = bmesh.new()
    bv = [bm.verts.new(q) for q in geo[0]]
    for face in geo[1]:
        bm.faces.new([bv[i] for i in face])
    bm.normal_update()
    _bevel(bm, bev, 2)
    return _extract(bm)


class N:
    """One named glTF node. `at` is its pivot; geometry is given in the file's coordinates."""

    def __init__(self, name, at=(0, 0, 0), parent=None, smooth=True):
        self.name, self.parent = name, parent
        self.part = Part(name, V3(*at), smooth)

    def add(self, geo, m):
        self.part.add(geo, m)
        return self

    def B(self, x, y, z, w, h, d, m, bev=None, seg=2, rx=0.0):
        bev = min(.03, .22 * min(w, h, d)) if bev is None else bev
        return self.add(box((w, d, h), V3(x, y, z), bev, seg, rx), m)

    def Cy(self, x, y, z, r, l, axis, m, r2=None, bev=None, seg=20):
        bev = min(.012, .22 * min(r, l)) if bev is None else bev
        return self.add(cyl(r, l, V3(x, y, z), {'x': 'X', 'y': 'Z', 'z': 'Y'}[axis], seg, bev, r2), m)

    def R(self, p0, p1, r, m, seg=10):
        return self.add(rod(V3(*p0), V3(*p1), r, seg), m)

    def Pl(self, cx, cy, w, h, rad, z0, z1, m, bev=.008):
        return self.add(slab_xz((w, h, rad), None, -z1, -z0, (cx, cy), bev), m)

    def Fr(self, cx, cy, w, h, rad, iw, ih, irad, z0, z1, m, bev=.008):
        return self.add(slab_xz((w, h, rad), (iw, ih, irad), -z1, -z0, (cx, cy), bev), m)

    def La(self, x, y, z, profile, m, seg=28):
        return self.add(lathe(profile, V3(x, y, z), seg), m)

    def ring(self, x, y, z, R, r, m, seg=32):
        v, f = torus(R, r, (0, 0, 0), seg, 8)
        return self.add(([Vector((q.x, -q.z, q.y)) + V3(x, y, z) for q in v], f), m)

    def vring(self, x, y, z, R, r, m, seg=28):
        return self.add(torus(R, r, V3(x, y, z), seg, 8), m)

    def screw(self, x, y, z, r=.016, m="cream_gold"):
        """Shared fastener motif: a soft domed brass head on a +Z face."""
        return self.Cy(x, y, z + r * .25, r, r * .7, 'z', m, bev=r * .3, seg=14)


# ---------------------------------------------------------------- shared architecture
def floor_tiles(name, back, m_a, m_b, tw=1.5, td=1.2, gap=.012):
    f = N(name, smooth=False)
    f.B(0, -.112, 0, 28, .198, 16, "seam", bev=0)
    z, j = back, 0
    while z < 7.0:
        for i in range(int(25 / tw) + 1):
            x = -12.5 + i * tw + (tw / 2 if j % 2 else 0)
            f.B(x, -.010, z + td / 2, tw - gap, .009, td - gap, m_a if (i + j) % 3 else m_b, bev=0)
        z += td
        j += 1
    return f


def planks(name, back):
    f = N(name, smooth=False)
    f.B(0, -.112, 0, 28, .198, 16, "wood_dk", bev=0)
    rnd = random.Random(11)
    z, j = back, 0
    while z < 7.0:
        x = -12.5 - rnd.random() * 1.5
        while x < 12.5:
            w = rnd.uniform(1.6, 3.0)
            f.B(x + w / 2, -.010, z + .13, w - .012, .009, .248, ("wood", "wood_lt", "wood")[rnd.randrange(3)], bev=0)
            x += w
        z += .26
        j += 1
    return f


def walls(prefix, back, wall, side=None, split=None):
    w = N(prefix + "Walls")
    if split:
        w.B(-7, 2.9, back - .15, 14, 6.2, .30, split, bev=0)
        w.B(7, 2.9, back - .15, 14, 6.2, .30, wall, bev=0)
    else:
        w.B(0, 2.9, back - .15, 28, 6.2, .30, wall, bev=0)
    for s in (-1, 1):
        w.B(s * 12.5, 2.9, 2.4, .30, 6.2, 11.2, side or wall, bev=.03)
    return w


def mouldings(prefix, back, panel, trim, wainscot=True, rail=True, crown=True):
    t = N(prefix + "Mouldings")
    t.B(0, .085, back + .035, 24.8, .17, .07, trim, bev=.022)
    t.B(0, .19, back + .022, 24.8, .045, .044, panel, bev=.012)
    if rail:
        t.B(0, .885, back + .040, 24.8, .085, .08, trim, bev=.024)
        t.B(0, .830, back + .022, 24.8, .030, .044, panel, bev=.008)
    if crown:
        t.B(0, 3.19, back + .055, 24.8, .10, .11, trim, bev=.028)
        t.B(0, 3.11, back + .030, 24.8, .055, .06, panel, bev=.014)
    if wainscot:
        for i in range(-12, 13):
            t.Fr(i * 1.0, .50, .84, .50, .05, .70, .36, .03, back, back + .034, trim, .010)
            t.Pl(i * 1.0, .50, .62, .28, .025, back, back + .018, panel, .006)
    return t


def upper_panels(prefix, back, trim, inner, quiet=3.0, step=1.9):
    u = N(prefix + "UpperPanels")
    for s in (-1, 1):
        for i in range(5):
            x = s * (quiet + .95 + i * step)
            u.Fr(x, 2.02, 1.50, 1.90, .07, 1.30, 1.70, .05, back, back + .046, trim, .014)
            u.Pl(x, 2.02, 1.18, 1.58, .04, back, back + .022, inner, .008)
    return u


def pilasters(prefix, back, xs, m, cap):
    q = N(prefix + "Pilasters")
    for x in xs:
        q.B(x, 1.68, back + .05, .24, 3.02, .10, m, bev=.03)
        for y, h in ((.13, .26), (3.14, .16), (.885, .12)):
            q.B(x, y, back + .068, .34, h, .136, cap, bev=.028)
        for dx in (-.055, .055):
            q.B(x + dx, 2.0, back + .103, .028, 1.90, .016, cap, bev=.006)
    return q


# ---------------------------------------------------------------- file registry
FILES = []


def place(pos=(0, 0, 0), rot=(0, 0, 0), scale=1.0, *parents):
    """Three.js transform chain, outermost first: parents..., then this one."""
    return list(parents) + [(pos, rot, scale)]


def asset(name, scene, at=None, replaces="", hide=(), text=(), anim=None, ink=True, notes="", legacy=None, where=""):
    def reg(fn):
        FILES.append(dict(file=name, scene=scene, at=at or [place()], replaces=replaces, hide=list(hide),
                          text=list(text), anim=anim or {}, ink=ink, notes=notes, fn=fn, legacy=legacy, where=where))
        return fn
    return reg


def surf(name, center, size, u=(1, 0, 0), v=(0, 1, 0)):
    return dict(name=name, center=list(center), size=list(size), u=list(u), v=list(v))


# ================================================================ SCENE 1
@asset("scene01_room", "s1", replaces="sets/room_table", ink=False, where="buildScene1: g (0,0,0)")
def f_s1room():
    z = -2.45
    r = [floor_tiles("S1Floor", z, "floor_n", "navy"), walls("S1", z, "navy"),
         mouldings("S1", z, "navy_lt", "navy_trim"), upper_panels("S1", z, "navy_trim", "navy_lt", 3.2),
         pilasters("S1", z, (-3.3, 3.3, -11.3, 11.3), "navy_lt", "navy_trim")]
    d = N("S1WallDecor")
    for x in (-3.3, 3.3):
        d.Pl(x, 2.30, .16, .30, .06, z + .10, z + .135, "cream_gold")
        d.R((x, 2.30, z + .13), (x, 2.36, z + .27), .018, "cream_gold")
        d.La(x, 2.34, z + .28, [(0, 0), (.055, 0), (.115, .16), (.100, .165), (.045, .02), (0, .02)], "paper")
    d.R((-5.6, 2.92, z + .06), (-1.45, 2.92, z + .06), .028, "steel_dk")
    d.R((-1.45, 2.92, z + .06), (-1.14, 2.60, z + .06), .028, "steel_dk")
    for x in (-5.2, -4.0, -2.6, -1.6):
        d.B(x, 2.92, z + .055, .07, .10, .11, "steel", bev=.012)
    return r + [d]


@asset("scene01_scoreboard", "s1", [place((.22, 1.54, -2.10))], "sets/score_frame", where="buildScene1: group tbl",
       text=[surf("tableTex", (0, 0, .115), (1.78, 1.48))])
def f_score():
    c = N("ScoreCabinet")
    c.Pl(0, 0, 1.98, 1.68, .09, -.17, .05, "steel_dk", .025)
    c.B(0, .905, .0, 1.46, .07, .26, "steel_dk", bev=.025)
    for x in (-.62, .62):
        for y in (-.60, .60):
            c.B(x, y, -.26, .12, .12, .19, "steel_dk", bev=.02)
    scr = N("ScoreScreen").Pl(0, 0, 1.82, 1.52, .03, .05, .104, "screen_dk", .006)
    b = N("ScoreBezel")
    b.Fr(0, 0, 2.08, 1.78, .12, 1.83, 1.53, .045, .02, .165, "steel", .030)
    b.Fr(0, 0, 1.86, 1.56, .055, 1.795, 1.495, .025, .10, .178, "steel_lt", .010)
    for x in (-.975, 0, .975):
        for y in (-.825, .825):
            b.screw(x, y, .165, .024)
    for x in (-.975, .975):
        b.screw(x, 0, .165, .024)
    h = N("ScoreHinges")
    for y in (-.50, .50):
        h.Cy(-1.052, y, .07, .032, .22, 'y', "cream_gold")
        h.B(-1.028, y, .07, .05, .16, .06, "steel_dk")
    s = N("ScoreStand")
    for x in (-.70, .70):
        s.B(x, -1.19, -.07, .11, .66, .11, "steel_dk", bev=.028)
        s.B(x, -1.515, -.05, .30, .05, .34, "steel", bev=.020)
        s.B(x, -.90, -.07, .18, .07, .17, "steel", bev=.018)
    s.R((-.70, -1.28, -.07), (.70, -1.28, -.07), .032, "steel")
    return [c, scr, b, h, s]


@asset("scene01_nameplate", "s1", [place((-.11, -.022, .13), (0, 0, -.030), 1, ((.22, 1.54, -2.10), (0, 0, 0), 1))],
       "rbx plate body inside muPlate", where="buildScene1: group muPlate (keeps drop/tremble animation)",
       text=[surf("muCleanTex/muCrackTex", (0, 0, .046), (.91, .168))],
       anim={"PlateHalf_L": "optional: move -x by up to .012 after t=2.16", "PlateHalf_R": "optional: move +x"},
       notes="Seam follows the zigzag drawn in muCrackTex. Keep both canvas planes.")
def f_plate():
    seam = [((px - 320) / 640 * .91, (60 - py) / 120 * .168) for px, py in ((308, 38), (284, 70), (326, 98))]
    top, bot = (-.0454, .0925), (.0, -.0925)
    line = [top] + seam + [bot]
    out = []
    for name, sx in (("PlateHalf_L", -1), ("PlateHalf_R", 1)):
        pts = ([(-.48, .0925)] + line + [(-.48, -.0925)]) if sx < 0 else ([(.48, -.0925)] + line[::-1] + [(.48, .0925)])
        h = N(name, (sx * .22, 0, 0))
        h.add(prism_geo(pts, -.040, .040, .006), "red_dk")
        xa, xb = sorted((sx * .48, sx * .06))
        for y in (-.0887, .0887):
            h.B((xa + xb) / 2, y, .0415, xb - xa, .0085, .010, "cream_gold", bev=.002, seg=1)
        h.B(sx * .4685, 0, .0415, .023, .170, .010, "cream_gold", bev=.003, seg=1)
        for y in (-.062, .062):
            h.screw(sx * .4685, y, .046, .0085, "paper")
        h.Cy(sx * .34, 0, -.058, .018, .04, 'z', "steel_dk")
        out.append(h)
    return out


@asset("scene01_siren", "s1", [place((-.92, 2.38, -2.14))], "sets/siren_body", where="buildScene1: group sirenGrp",
       anim={"SirenReflector": "rotation.y = absT * 6.2 (same as sirenRot)"},
       notes="SirenDome is translucent (material M_glass_red): set transparent after toon conversion.")
def f_siren():
    b = N("SirenMount")
    b.Pl(0, -.02, .30, .34, .07, -.31, -.268, "steel_dk")
    for x in (-.10, .10):
        for y in (-.14, .10):
            b.screw(x, y, -.268, .018)
    b.B(0, -.072, -.07, .09, .06, .42, "steel_dk", bev=.018)
    b.R((0, -.17, -.27), (0, -.085, .06), .022, "steel")
    base = N("SirenBase")
    base.La(0, -.050, .15, [(0, 0), (.120, 0), (.138, .020), (.138, .050), (.118, .062), (0, .062)], "steel")
    base.ring(0, .018, .15, .116, .011, "cream_gold")
    ref = N("SirenReflector", (0, .08, .15))
    ref.Cy(0, .040, .15, .020, .056, 'y', "steel_lt")
    ref.B(0, .092, .122, .10, .085, .012, "cream_gold", bev=.004)
    ref.La(0, .066, .162, [(0, 0), (.020, .006), (.026, .028), (.018, .050), (0, .058)], "lamp", 16)
    dome = N("SirenDome", (0, .08, .15))
    dome.La(0, .013, .15, [(0, .176), (.050, .166), (.086, .135), (.100, .09), (.103, 0), (.096, 0), (.093, .09),
                           (.080, .130), (.046, .159), (0, .169)], "glass_red")
    cage = N("SirenGuard")
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        pts = [(.114, .012), (.112, .115), (.075, .185), (0, .212)]
        for (r0, y0), (r1, y1) in zip(pts, pts[1:]):
            cage.R((r0 * math.cos(a), y0, .15 + r0 * math.sin(a)), (r1 * math.cos(a), y1, .15 + r1 * math.sin(a)),
                   .0075, "steel_lt", 8)
    cage.La(0, .200, .15, [(0, 0), (.028, 0), (.020, .026), (0, .030)], "cream_gold", 16)
    return [b, base, ref, dome, cage]


@asset("scene01_calendar", "s1", [place((2.05, 1.52, -2.14))], "sets/calendar_frame", where="buildScene1: group cal",
       text=[surf("calTex", (0, -.03, .088), (.96, 1.14))],
       anim={"CalendarTopSheet": "optional tear-off; move the calTex plane with it"})
def f_cal():
    b = N("CalendarBoard")
    b.Pl(0, 0, 1.14, 1.38, .06, -.07, .022, "wood", .016)
    b.Fr(0, 0, 1.18, 1.42, .08, 1.04, 1.28, .04, -.03, .058, "wood_dk", .016)
    for x in (-.555, .555):
        for y in (-.675, .675):
            b.screw(x, y, .058, .018)
        for y in (-.5, .5):
            b.B(x * .82, y, -.19, .09, .09, .24, "wood_dk", bev=.018)
    pages = N("CalendarPages")
    for i in range(5):
        pages.Pl((i % 2) * .008 - .004, -.03 - .008 * (4 - i), .99, 1.175, .018, .022 + i * .0088, .0298 + i * .0088,
                 "paper" if i % 2 else "cream_gray", .002)
    top = N("CalendarTopSheet", (0, .56, .07))
    top.Pl(0, -.03, .975, 1.162, .016, .067, .079, "paper", .003)
    bind = N("CalendarBinder")
    bind.B(0, .598, .075, 1.02, .092, .075, "steel", bev=.022)
    bind.B(0, .598, .115, .94, .030, .012, "steel_lt", bev=.005)
    for x in (-.30, .30):
        bind.vring(x, .625, .128, .044, .010, "cream_gold")
        bind.screw(x * 1.5, .598, .112, .017)
    hang = N("CalendarHanger")
    for x in (-.30, .30):
        hang.R((x, .70, -.02), (0, .875, -.02), .007, "steel_lt", 8)
        hang.Cy(x, .705, -.02, .016, .035, 'z', "cream_gold")
    hang.Cy(0, .875, -.16, .022, .31, 'z', "steel_dk")
    hang.screw(0, .875, -.005, .034)
    return [b, pages, top, bind, hang]


# ================================================================ SCENE 2
@asset("scene02_room", "s2", replaces="sets/room_party", ink=False, where="buildScene2: g (0,0,0)",
       hide=["main.js bunting loop (ConeGeometry flags, lines 335-340)"])
def f_s2room():
    z = -2.45
    r = [planks("S2Floor", z), walls("S2", z, "party_wall"), mouldings("S2", z, "party_panel", "party_trim"),
         upper_panels("S2", z, "party_trim", "party_panel", 2.7),
         pilasters("S2", z, (-2.55, 2.55, -10.9, 10.9), "party_panel", "party_trim")]
    b = N("S2Bunting")
    cols = ["confetti_a", "confetti_b", "confetti_c", "confetti_d"]
    span_x = lambda i: -6.9 + i * .46
    sag = lambda x: 2.93 - .085 * abs(math.sin((x + 6.9) * math.pi / 2.76))
    for i in range(30):
        x0, x1 = span_x(i), span_x(i + 1)
        b.R((x0, sag(x0), -2.25), (x1, sag(x1), -2.25), .008, "wood_dk", 6)
        xm = (x0 + x1) / 2
        y = (sag(x0) + sag(x1)) / 2 - .006
        b.add(prism_geo([(xm - .15, y), (xm + .15, y), (xm, y - .27)], -2.257, -2.243, .004), cols[i % 4])
        b.Cy(xm, y, -2.243, .018, .012, 'z', "paper", seg=10)
    for x in (-6.9, -4.14, -1.38, 1.38, 4.14, 6.9):
        b.Cy(x, sag(x), -2.35, .022, .22, 'z', "cream_gold")
    return r + [b]


@asset("team_plaque", "s2", [place((x, 1.98, -2.22)) for x in (-1.58, 0, 1.58)], "sets/team_plaque (x3)",
       where="buildScene2: teams loop", text=[surf("tTex", (0, 0, .05), (.90, .25))])
def f_plaque():
    b = N("PlaqueBack")
    b.Pl(0, 0, .97, .32, .06, -.045, .022, "wood_dk", .012)
    for x in (-.34, .34):
        b.Cy(x, 0, -.137, .032, .19, 'z', "steel_dk")
    f = N("PlaqueFace").Pl(0, 0, .92, .27, .025, .022, .042, "navy", .004)
    fr = N("PlaqueFrame").Fr(0, 0, 1.00, .345, .07, .915, .265, .025, .015, .064, "cream_gold", .012)
    for x in (-.479, .479):
        for y in (-.15, .15):
            fr.screw(x, y * .97, .064, .012, "paper")
    return [b, f, fr]


@asset("party_table", "s2", [place((1.12, 0, -.46))], "sets/party_table", where="buildScene2",
       notes="Table top stays at y=0.785.")
def f_table():
    t = N("TableFrame")
    t.La(0, 0, 0, [(0, 0), (.185, 0), (.195, .018), (.175, .038), (.080, .052), (.058, .085), (.044, .12),
                   (.040, .40), (.052, .43), (.040, .46), (.040, .67), (.085, .715), (.10, .735), (0, .735)], "wood_dk")
    t.ring(0, .43, 0, .052, .009, "cream_gold")
    t.ring(0, .085, 0, .060, .009, "cream_gold")
    top = N("TableTop", (0, .785, 0))
    top.La(0, .732, 0, [(0, 0), (.225, 0), (.247, .016), (.250, .040), (.236, .053), (0, .053)], "wood", 40)
    top.ring(0, .757, 0, .249, .008, "cream_gold", 48)
    return [t, top]


@asset("champagne_bottle", "s2", [place((-1.24, 1.06, -.44), (0, 0, -.22))], "sets/champagne",
       where="buildScene2: group bottleGrp", notes="No cork inside: use champagne_cork.glb. Mouth at local (0,0.342,0).")
def f_bottle():
    body = N("BottleBody")
    body.La(0, -.145, 0, [(0, .016), (.045, .002), (.064, 0), (.072, .012), (.072, .225), (.068, .262), (.052, .306),
                          (.034, .352), (.028, .395), (.028, .462), (.036, .466), (.037, .484), (.031, .488), (0, .488)],
            "bottle", 32)
    foil = N("BottleFoil")
    foil.La(0, .175, 0, [(0, 0), (.0415, 0), (.0345, .030), (.031, .072), (.031, .146), (0, .146)], "foil", 32)
    foil.ring(0, .178, 0, .041, .0045, "cream_gold")
    foil.ring(0, .318, 0, .0355, .005, "cream_gold")
    lab = N("BottleLabel")
    lab.La(0, -.085, 0, [(0, 0), (.0738, 0), (.0745, .006), (.0745, .134), (.0738, .14), (0, .14)], "paper", 32)
    lab.ring(0, -.074, 0, .0748, .0035, "foil", 40)
    lab.ring(0, .044, 0, .0748, .0035, "foil", 40)
    lab.add(prism_geo([(0, .022), (.026, -.015), (0, -.052), (-.026, -.015)], .071, .078, .002), "red")
    return [body, foil, lab]


@asset("champagne_cork", "s2", [place((-1.14, 1.42, -.44))], "cy() cork in buildScene2", where="buildScene2: cork",
       anim={"BottleCork": "fly-out; same position/visibility code as old cork"})
def f_cork():
    c = N("BottleCork")
    c.La(0, -.033, 0, [(0, 0), (.022, 0), (.025, .006), (.025, .030), (.031, .040), (.033, .054), (.027, .064), (0, .066)], "cork")
    c.ring(0, .004, 0, .0262, .0032, "steel_lt", 24)
    c.Cy(0, .034, 0, .018, .005, 'y', "foil")
    return [c]


@asset("smartphone", "s2", [place((.36, 1.16, -.45), (-.04, -.14, -.06))], "sets/phone",
       where="buildScene2: group memePhone", text=[surf("memeTex", (0, 0, .035), (.27, .49))])
def f_phone():
    b = N("PhoneBody")
    b.Pl(0, 0, .322, .562, .05, -.025, .022, "slate", .012)
    for y in (.11, .02):
        b.B(-.164, y, -.002, .012, .066, .022, "steel_lt", bev=.004)
    b.B(.164, .08, -.002, .012, .095, .022, "steel_lt", bev=.004)
    scr = N("PhoneScreen").Pl(0, -.004, .280, .500, .022, .018, .030, "screen_dk", .003)
    bz = N("PhoneBezel").Fr(0, 0, .316, .556, .048, .275, .495, .022, .016, .0375, "steel_lt", .006)
    bz.B(0, .262, .037, .070, .007, .004, "rubber", bev=.0015)
    bz.Cy(.062, .262, .037, .0065, .004, 'z', "void", seg=12)
    cam = N("PhoneCameraBack")
    cam.Pl(-.075, .18, .12, .135, .03, -.038, -.022, "steel", .006)
    for y in (.212, .150):
        cam.Cy(-.075, y, -.042, .025, .012, 'z', "steel_lt")
        cam.Cy(-.075, y, -.049, .014, .006, 'z', "void", seg=16)
    cam.Cy(-.032, .212, -.040, .009, .008, 'z', "lamp", seg=12)
    return [b, scr, bz, cam]


@asset("points_jar", "s2", [place((1.14, 1.18, -.46), (0, 0, .16))], "sets/jar", ink=False,
       where="buildScene2: group jarGrp", text=[surf("jarLblTex", (0, .02, .142), (.22, .12))],
       notes="Jar is modelled upside down (mouth at bottom, y=-0.17). JarGlass needs transparent=true, depthWrite=false (material M_jar_glass).")
def f_jar():
    g = N("JarGlass")
    g.La(0, 0, 0, [(0, .175), (.100, .175), (.130, .160), (.137, .128), (.137, -.105), (.120, -.140), (.120, -.172),
                   (.108, -.172), (.108, -.138), (.128, -.102), (.128, .126), (.120, .152), (.095, .165), (0, .165)],
         "jar_glass", 36)
    rim = N("JarRim")
    for y, r in ((-.170, .116), (-.150, .1215), (.150, .132)):
        rim.ring(0, y, 0, r, .0065, "steel_lt", 40)
    lab = N("JarLabel")
    lab.Pl(0, .02, .246, .142, .02, .126, .139, "paper", .003)
    lab.Fr(0, .02, .254, .150, .024, .224, .124, .012, .134, .1435, "red", .002)
    return [g, rim, lab]


@asset("jar_lid", "s2", [place((.86, 0, -.30))], "(new, optional)", where="buildScene2: floor beside the table")
def f_lid():
    l = N("JarLid")
    l.La(0, 0, 0, [(0, 0), (.118, 0), (.127, .008), (.127, .040), (.115, .048), (.070, .050), (0, .052)], "red", 36)
    for k in range(24):
        a = k * math.tau / 24
        l.B(.126 * math.cos(a), .022, .126 * math.sin(a), .010, .030, .010, "red_dk", bev=.003, seg=1)
    l.ring(0, .050, 0, .082, .005, "cream_gold")
    return [l]


@asset("coin", "s2", [place((1.14, 1.02, -.46))], "cy() coinCyl in lastCoin", where="buildScene2: group lastCoin",
       anim={"Coin": "lastCoin group animation unchanged; faces +Z"})
def f_coin():
    c = N("Coin")
    c.Cy(0, 0, 0, .046, .014, 'z', "gold", bev=.003, seg=32)
    for z in (-.0075, .0075):
        c.vring(0, 0, z, .0425, .0048, "cream_gold", 36)
    star = [((.026 if k % 2 == 0 else .011) * math.sin(k * math.pi / 5), (.026 if k % 2 == 0 else .011) * math.cos(k * math.pi / 5))
            for k in range(10)]
    c.add(prism_geo(star, -.0105, .0105, .0012), "cream_gold")
    return [c]


# ================================================================ SCENE 3
def legacy_asset(name, scene, at, fn, replaces, where, anim=None, notes="", drop=()):
    asset(name, scene, at, replaces, where=where, anim=anim, notes=notes, legacy=(fn, drop))(None)


@asset("scene03_vault_room", "s3", replaces="sets/room_vault", ink=False, where="buildScene3: g (0,0,0)")
def f_s3room():
    z = -2.45
    r = [floor_tiles("S3Floor", z, "teal_floor", "teal_wall", 1.6, 1.3), walls("S3", z, "teal_wall"),
         mouldings("S3", z, "navy_lt", "steel_dk", wainscot=False)]
    p = N("S3WallPlates")
    for i in range(-11, 12):
        x = i * 1.1
        for y, h in ((.50, .62), (1.58, 1.24), (2.65, .78)):
            p.Pl(x, y, 1.04, h, .05, z, z + .030, "steel_dk", .010)
            p.Pl(x, y, .90, h - .14, .03, z + .02, z + .042, "navy_lt", .006)
            for dx in (-.485, .485):
                for dy in (-h / 2 + .045, h / 2 - .045):
                    p.screw(x + dx, y + dy, z + .030, .013, "steel")
    return r + [p]


legacy_asset("bank_vault", "s3", [place((-1.78, 0, -1.46))], build_vault, "bank_vault", "buildScene3: placeProp bank_vault")
legacy_asset("money_counter", "s3", [place((-.78, .72, -.90))], build_counter, "money_counter", "buildScene3: placeProp money_counter",
             anim={"CounterRoller_A": "rotation.x = rollerAngle", "CounterRoller_B": "rotation.x = rollerAngle"})
legacy_asset("stadium_roof", "s3", [place((1.36 - .15225 * .74, 1.58, -.58 - .342 * .74), scale=.74)], build_roof, "stadium_roof",
             "buildScene3: placeProp stadium_roof", drop=("DripBucket", "LeakPuddle", "LeakDrop", "LeakDrop_Falling"),
             notes="Bucket, puddle and drops removed from this copy.")


def desk(name, w, d):
    top = N("DeskTop_" + name).B(0, .690, 0, w, .060, d, "wood", bev=.018)
    top.B(0, .652, 0, w - .06, .018, d - .06, "cream_gold", bev=.005)
    b = N("DeskBody_" + name)
    b.B(0, .355, -.02, w - .08, .575, d - .10, "navy_lt", bev=.022)
    for y in (.50, .24):
        b.Fr(0, y, w - .18, .21, .025, w - .24, .15, .015, d / 2 - .075, d / 2 - .050, "steel_dk", .007)
        b.Cy(0, y, d / 2 - .048, .022, .036, 'z', "cream_gold")
    for x in (-w / 2 + .07, w / 2 - .07):
        for zz in (-d / 2 + .08, d / 2 - .10):
            b.B(x, .045, zz, .085, .09, .085, "wood_dk", bev=.018)
    return [top, b]


@asset("money_desk", "s3", [place((-.78, 0, -.92))], "rbx 0.90x0.72x0.54 '#38425c'", where="buildScene3: left desk")
def f_mdesk():
    return desk("Money", .90, .54)


@asset("stamp_desk", "s3", [place((1.00, 0, -.58))], "rbx 0.78x0.72x0.52 '#3b445e'", where="buildScene3: right desk",
       notes="Desk top stays at y=0.72.")
def f_sdesk():
    return desk("Stamp", .78, .52)


@asset("desk_papers", "s3", [place((1.00, .72, -.54))], "(new)", where="on stamp desk, under folderTex/stampedTex planes")
def f_papers():
    f = N("RepairFolder")
    f.B(0, .002, 0, .445, .004, .325, "manila", bev=.0012, seg=1)
    f.B(-.13, .0015, -.175, .13, .003, .045, "manila", bev=.001, seg=1)
    s = N("PaperStack")
    for i in range(3):
        s.B(-.29 + i * .004, .005 + i * .007, -.11 - i * .003, .15, .006, .20, "paper", bev=.0015, seg=1)
    return [f, s]


@asset("chart_board", "s3", [place((-.18, 1.48, -1.94))], "sets/chart_frame", where="buildScene3: group chart",
       text=[surf("chartTex", (0, 0, .055), (1.66, 1.06))])
def f_chart():
    b = N("ChartBacking").Pl(0, 0, 1.80, 1.20, .06, -.055, .040, "steel_dk", .016)
    b.Pl(0, 0, 1.70, 1.10, .03, .030, .050, "screen_dk", .004)
    f = N("ChartFrame").Fr(0, 0, 1.86, 1.26, .09, 1.68, 1.08, .035, .000, .105, "steel", .022)
    for x in (-.885, .885):
        for y in (-.585, .585):
            f.screw(x, y, .105, .022)
    m = N("ChartWallMounts")
    for x in (-.62, .62):
        for y in (-.40, .40):
            m.Cy(x, y, -.28, .035, .46, 'z', "steel_dk")
            m.Cy(x, y, -.495, .085, .03, 'z', "steel")
    return [b, f, m]


@asset("roof_bracket", "s3", [place((1.36, 1.52, -1.52))], "rbx 0.10x0.10x1.85 '#47526e'", where="buildScene3: wall bracket")
def f_bracket():
    b = N("RoofBracket")
    b.B(0, 0, 0, .10, .08, 1.85, "steel_dk", bev=.020)
    b.B(0, -.21, -.915, .24, .58, .030, "steel", bev=.010)
    b.R((0, -.45, -.90), (0, -.03, -.35), .030, "steel")
    for y in (-.45, .03):
        for x in (-.08, .08):
            b.screw(x, y, -.900, .017)
    return [b]


@asset("red_stamp", "s3+s5", [place((1.00, .90, -.50), scale=.55)], "sets/red_stamp",
       where="buildScene3: stampGrp (scale .55); buildScene5: redStamp inside boardTilt (scale 1)")
def f_stamp():
    base = N("StampBase")
    base.B(0, .012, 0, .40, .024, .22, "red", bev=.006)
    base.B(0, .057, 0, .39, .070, .21, "wood", bev=.018)
    base.B(0, .097, 0, .31, .016, .15, "cream_gold", bev=.005)
    h = N("StampHandle", (0, .105, 0))
    h.La(0, .104, 0, [(0, 0), (.060, 0), (.062, .018), (.036, .045), (.030, .14), (.046, .17), (.084, .20),
                      (.090, .235), (.070, .265), (0, .275)], "wood_dk")
    h.ring(0, .124, 0, .058, .008, "cream_gold")
    return [base, h]


@asset("bucket", "s3", [place((1.36, .94, -.58))], "sets/bucket", where="buildScene3: bucketGrp (moves with accountant)")
def f_bucket():
    b = N("BucketBody")
    b.La(0, 0, 0, [(0, -.134), (.108, -.134), (.117, -.126), (.151, .128), (.139, .128), (.107, -.114), (0, -.114)], "bucket", 32)
    b.ring(0, .130, 0, .147, .010, "steel_lt", 40)
    for y, r in ((-.090, .122), (.060, .142)):
        b.ring(0, y, 0, r, .0055, "steel_dk", 40)
    for x in (-.150, .150):
        b.Cy(x, .095, 0, .022, .020, 'x', "steel_dk")
    water = N("BucketWater").La(0, 0, 0, [(0, .040), (.130, .040), (.130, .045), (0, .045)], "water", 32)
    h = N("BucketHandle", (0, .095, 0))
    pts = [(.163 * math.cos(math.pi * i / 16), .095 + .180 * math.sin(math.pi * i / 16), 0) for i in range(17)]
    for p0, p1 in zip(pts, pts[1:]):
        h.R(p0, p1, .009, "steel_lt", 8)
    h.Cy(0, .275, 0, .020, .10, 'x', "wood")
    return [b, water, h]


# ================================================================ SCENE 4
@asset("scene04_locker_room", "s4", replaces="sets/room_locker", ink=False, where="buildScene4: g (0,0,0)")
def f_s4room():
    z = -3.10
    r = [floor_tiles("S4Floor", z, "teal_floor", "teal_wall", 1.2, .9), walls("S4", z, "teal_wall"),
         mouldings("S4", z, "navy_lt", "steel_dk", wainscot=False, rail=False)]
    body, doors, hw = N("LockerBodies"), N("LockerDoors"), N("LockerHardware")
    for i in range(-13, 14):
        x = i * .90
        if .35 < x < 2.95:
            continue
        body.B(x, 1.31, -2.83, .86, 2.62, .46, "locker_dk", bev=.030)
        body.B(x, 2.65, -2.81, .90, .07, .52, "steel_dk", bev=.020)
        doors.Pl(x, 1.36, .74, 2.30, .04, -2.62, -2.575, "locker", .012)
        doors.Fr(x, 1.62, .60, .92, .035, .48, .80, .022, -2.58, -2.555, "locker_dk", .008)
        for y in (2.22, 2.31, 2.40):
            hw.B(x, y, -2.565, .40, .030, .024, "void", bev=.008)
        hw.B(x, 2.08, -2.565, .22, .08, .016, "cream_gold", bev=.006)
        hw.B(x + .27, 1.12, -2.545, .050, .22, .050, "steel_lt", bev=.016)
        for y in (.55, 2.05):
            hw.Cy(x - .375, y, -2.565, .022, .16, 'y', "steel")
    d = N("CorridorDoorway")
    d.B(1.65, 1.60, -3.06, 2.04, 3.20, .06, "void", bev=0)
    d.B(1.65, .012, -2.90, 2.04, .024, .34, "void2", bev=.004)
    for x in (.55, 2.75):
        d.B(x, 1.68, -2.88, .22, 3.36, .42, "steel_dk", bev=.035)
    d.B(1.65, 3.33, -2.88, 2.42, .22, .42, "steel_dk", bev=.035)
    leaf = N("CorridorDoorLeaf", (2.62, 0, -2.80))
    leaf.B(2.45, 1.59, -2.80, .34, 3.14, .07, "door_cool", bev=.018)
    leaf.B(2.36, 1.45, -2.745, .05, .28, .045, "cream_gold", bev=.012)
    sign = N("ExitSign").Pl(1.65, 3.33, .52, .15, .03, -2.68, -2.64, "exit_green", .008)
    return r + [body, doors, hw, d, leaf, sign]


@asset("locker_bench", "s4", [place((1.35, 0, -.30))], "(bench in sets/room_locker)", where="buildScene4: floor")
def f_bench():
    b = N("BenchSeat")
    for zz in (-.145, 0, .145):
        b.B(0, .405, zz, 2.95, .070, .135, "wood", bev=.018)
    l = N("BenchLegs")
    for x in (-1.32, 0, 1.32):
        l.B(x, .345, 0, .10, .05, .40, "steel_dk", bev=.012)
        for zz in (-.13, .13):
            l.B(x, .175, zz, .065, .32, .065, "steel", bev=.018)
        l.B(x, .018, 0, .14, .036, .40, "steel_dk", bev=.010)
    l.R((-1.32, .14, 0), (1.32, .14, 0), .022, "steel")
    return [b, l]


@asset("kit_bags", "s4", [place((0, 0, .12))], "(bags in sets/room_locker)", where="buildScene4: floor in front of bench")
def f_bags():
    out = []
    for i, x in enumerate((.24, .96, 1.68, 2.40)):
        b = N("KitBag_%02d" % i, (x, 0, 0))
        b.B(x, .12, 0, .44, .235, .25, ("navy_lt", "slate")[i % 2], bev=.075, seg=3)
        b.B(x, .245, 0, .34, .018, .034, "steel_lt", bev=.004)
        b.B(x, .13, .126, .26, .09, .016, "red", bev=.006)
        for dx in (-.10, .10):
            b.R((x + dx, .22, .06), (x + dx * .5, .31, 0), .012, "rubber", 8)
        b.R((x - .05, .31, 0), (x + .05, .31, 0), .014, "rubber", 8)
        out.append(b)
    return out


@asset("glass_sign", "s4", [place((-1.35, 1.42, -1.10))], "sets/sign_stand + 20 cone shards",
       where="buildScene4: signBase", text=[surf("glassTex", (0, 0, 0), (1.44, .72))],
       anim={"GlassPane": "visible = !broken", "Shard_00..19": "hidden until broken; same x0/y0/velocity as S4.shards"},
       notes="M_glass must be transparent, depthWrite=false. Shards start at the old shard grid.")
def f_glass():
    s = N("SignStand")
    for x in (-.77, .77):
        s.Cy(x, -.50, -.02, .032, 1.84, 'y', "steel")
        s.B(x, -1.395, -.02, .24, .05, .34, "steel_dk", bev=.018)
        for y in (-.375, .375):
            s.B(x * .965, y, -.01, .085, .095, .085, "cream_gold", bev=.020)
    for y in (-.392, .392):
        s.B(0, y, -.02, 1.54, .052, .075, "steel_dk", bev=.016)
    pane = N("GlassPane").Pl(0, 0, 1.45, .73, .025, -.016, -.004, "glass", .003)
    out = [s, pane]
    rnd = random.Random(404)
    for i in range(20):
        x, y = -.58 + (i % 5) * .29, -.22 + (i // 5) * .16
        pts = [(x + rnd.uniform(.08, .14) * math.cos(a), y + rnd.uniform(.08, .13) * math.sin(a))
               for a in (rnd.uniform(0, .6), 2.1 + rnd.uniform(0, .6), 4.2 + rnd.uniform(0, .6))]
        sh = N("Shard_%02d" % i, (x, y, -.01), smooth=False)
        sh.add(prism_geo(pts, -.016, -.004), "glass")
        out.append(sh)
    return out


def block(name, m):
    b = N(name).Pl(0, 0, .57, .35, .045, -.150, .150, m, .022)
    f = N(name + "Trim")
    f.Fr(0, 0, .585, .365, .05, .522, .302, .02, .130, .168, "steel", .009)
    for x in (-.16, .16):
        f.B(x, .183, 0, .055, .022, .31, "steel_dk", bev=.006)
        f.B(x, -.183, 0, .055, .022, .31, "steel_dk", bev=.006)
    f.vring(0, .235, 0, .048, .014, "steel_lt")
    return [b, f]


@asset("debt_block", "s4", [place((-1.62, 1.52, -.94), (0, 0, -.07))], "sets/debt_block", where="buildScene4: debtBlock",
       text=[surf("DEBT", (0, 0, .170), (.51, .29))], notes="Move canvas plane from z=0.155 to z=0.170.")
def f_debt():
    return block("DebtBlock", "red_dk")


@asset("pay_cut_block", "s4", [place((-1.06, 1.32, -.94), (0, 0, .06))], "sets/pay_block", where="buildScene4: payCutBlock",
       text=[surf("PAY CUT", (0, 0, .170), (.51, .29))], notes="Move canvas plane from z=0.155 to z=0.170.")
def f_pay():
    return block("PayCutBlock", "navy_lt")


@asset("player_phone", "s4", [place((.25 + i * .72, .90, -.66)) for i in range(4)], "(new, optional)",
       where="attach to each player's hand if the puppet does not already draw a phone")
def f_pphone():
    p = N("PlayerPhone").Pl(0, 0, .095, .175, .018, -.010, .008, "slate", .004)
    s = N("PlayerPhoneScreen").Pl(0, 0, .080, .150, .010, .006, .011, "screen_blue", .001)
    c = N("PlayerPhoneCamera").Pl(-.022, .050, .034, .048, .008, -.016, -.008, "steel", .002)
    c.Cy(-.022, .060, -.018, .008, .005, 'z', "void")
    return [p, s, c]


# ================================================================ SCENE 5
legacy_asset("rainy_stadium", "s5", [place((1.5, 0, -1.835), scale=(1, .70, 1))], build_stadium, "rainy_stadium",
             "buildScene5: placeProp rainy_stadium; keep scale.y=0.70")


def slab_tri(corners, t=.006):
    """Closed thin fabric panel from an outline given as (x,y,z) points."""
    n = len(corners)
    v = [V3(*p) for p in corners] + [V3(p[0], p[1] - t, p[2]) for p in corners]
    f = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)]
    return _from_lists(v, f)


@asset("torn_umbrella", "s5", [place((-.28, 1.06, -.46))], "sets/umbrella", where="buildScene5: umbGrp (origin = hand grip)",
       notes="UmbrellaCanopy pivot at the runner (y=0.90).")
def f_umbrella():
    s = N("UmbrellaShaft")
    s.R((0, -.03, 0), (0, .90, 0), .014, "steel_lt")
    s.Cy(0, .02, 0, .026, .12, 'y', "wood")
    pts = [(0, -.04, 0), (-.015, -.075, 0), (-.045, -.082, 0), (-.065, -.062, 0)]
    for a, b in zip(pts, pts[1:]):
        s.R(a, b, .022, "wood")
    c = N("UmbrellaCanopy", (0, .90, 0))
    c.La(0, .895, 0, [(0, 0), (.030, 0), (.022, .030), (.008, .070), (0, .072)], "steel_dk", 16)
    out = [s, c]
    for i in range(8):
        a, b = i * math.tau / 8, (i + 1) * math.tau / 8
        P = lambda ang, r, y: (r * math.cos(ang), y, r * math.sin(ang))
        rib = N("UmbrellaRib_%02d" % i, (0, .90, 0), "UmbrellaCanopy")
        rib.R((0, .895, 0), P(a, .27, .860), .007, "steel")
        rib.R(P(a, .27, .860), P(a, .50, .745), .007, "steel")
        rib.Cy(*P(a, .50, .745), .013, .022, 'y', "cream_gold")
        rib.R((0, .66, 0), P(a, .24, .860), .0055, "steel_dk")
        out.append(rib)
        m = "canopy_a" if i % 2 else "canopy_b"
        pan = N("UmbrellaPanel_%02d" % i, (0, .90, 0), "UmbrellaCanopy", smooth=False)
        inner = [(0, .918, 0), P(a, .27, .874)]
        if i == 1:
            pan.add(slab_tri([(0, .918, 0), P(b, .27, .874), P((a + b) / 2, .14, .888), P(a, .27, .874)]), m)
            flap = N("UmbrellaTornFlap", P(b, .50, .752), "UmbrellaCanopy", smooth=False)
            flap.add(slab_tri([P(b, .27, .874), P(b, .50, .752), P(b - .12, .47, .60), P(b - .22, .36, .70)]), m)
            out.append(flap)
        else:
            mid = (a + b) / 2
            pan.add(slab_tri([(0, .918, 0), P(b, .27, .874), P(mid, .25, .872), P(a, .27, .874)]), m)
            pan.add(slab_tri([P(a, .27, .874), P(mid, .25, .872), P(b, .27, .874), P(b, .50, .752),
                              P(mid, .44, .762), P(a, .50, .752)]), m)
        out.append(pan)
    return out


@asset("fixture_board", "s5", [place((.58, 0, -1.02), (0, -.14, 0))], "sets/fixture_stand", where="buildScene5: fixPed",
       text=[surf("fixTex", (0, 1.34, .175), (.95, 1.44))])
def f_fixture():
    base = N("FixturePlinth")
    base.B(0, .045, 0, 1.20, .09, .50, "steel_dk", bev=.022)
    base.B(0, .29, 0, 1.08, .40, .40, "slate", bev=.030)
    base.Fr(0, .29, .84, .26, .035, .76, .18, .02, .19, .215, "cream_gold", .007)
    base.B(0, .525, 0, 1.14, .07, .46, "steel", bev=.020)
    body = N("FixtureBlock").Pl(0, 1.34, 1.04, 1.56, .06, -.17, .170, "navy_lt", .025)
    fr = N("FixtureFrame").Fr(0, 1.34, 1.08, 1.60, .08, .965, 1.455, .02, .10, .200, "steel", .016)
    for x in (-.511, .511):
        for y in (.585, 1.34, 2.095):
            fr.screw(x, y, .200, .016)
    return [base, body, fr]


@asset("tactical_stand", "s5", [place((4.40, 0, -.85))], "sets/tactical_frame", where="buildScene5: tacArea")
def f_tstand():
    s = N("TacticalStand")
    for x in (-.56, .56):
        for zz, top in ((.30, .82), (-.30, 1.13)):
            s.R((x, .04, zz), (x, top, zz), .032, "steel")
            s.Cy(x, .025, zz, .068, .05, 'y', "rubber")
            s.B(x, top, zz, .10, .045, .09, "steel_dk", bev=.012)
        s.R((x, .82, .30), (x, 1.13, -.30), .028, "steel_dk")
        s.R((x, .42, .30), (x, .42, -.30), .022, "steel_dk")
    s.B(0, .42, 0, 1.14, .035, .50, "wood", bev=.012)
    return [s]


@asset("tactical_board", "s5", [place((0, 0, 0), (.55, 0, 0), 1, ((4.40, 1.04, -.85), (0, 0, 0), 1))], "sets/tactical_panel",
       where="buildScene5: boardTilt (tilt comes from the group)",
       text=[surf("tacTex", (0, .045, 0), (1.26, .88), (1, 0, 0), (0, 0, -1)),
             surf("redSealTex", (0, .050, .02), (.64, .285), (1, 0, 0), (0, 0, -1))])
def f_tboard():
    b = N("TacticalPanel").B(0, -.004, 0, 1.36, .072, .98, "steel_dk", bev=.022)
    b.B(0, .035, 0, 1.28, .010, .90, "cream_gray", bev=.002, seg=1)
    f = N("TacticalFrame")
    for zz in (-.468, .468):
        f.B(0, .040, zz, 1.36, .030, .044, "steel", bev=.009)
    for x in (-.660, .660):
        f.B(x, .040, 0, .040, .030, .894, "steel", bev=.009)
        for zz in (-.468, .468):
            f.Cy(x, .056, zz, .016, .010, 'y', "cream_gold")
    return [b, f]


# ================================================================ SCENE 6
@asset("scene06_choice_room", "s6", replaces="sets/room_choice", ink=False, where="buildScene6: g (0,0,0)")
def f_s6room():
    z = -2.45
    r = [floor_tiles("S6Floor", z, "void2", "void", 1.4, 1.1), walls("S6", z, "void2", split="plum"),
         mouldings("S6", z, "plum_lt", "slate", wainscot=True, rail=True),
         upper_panels("S6", z, "slate", "void2", 1.7), pilasters("S6", z, (-1.55, 1.55, -10.9, 10.9), "plum_lt", "slate")]
    c = N("LightningCrack", smooth=False)
    pts = [(0, 3.15), (.05, 2.72), (-.04, 2.36), (.06, 1.90), (-.05, 1.42), (.03, .95), (-.04, .52), (.02, .20)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c.add(prism_geo([(x0 - .024, y0), (x0 + .024, y0), (x1 + .012, y1), (x1 - .012, y1)], z - .005, z + .012), "void")
    return r + [c]


def door(frame_m, leaf_m, hs):
    cas = N("DoorCasing")
    for x in (-.465, .465):
        cas.B(x, 1.19, 0, .085, 2.38, .17, frame_m, bev=.022)
        cas.B(x, .09, .005, .11, .18, .19, "steel_dk", bev=.022)
    cas.B(0, 2.355, 0, 1.015, .085, .18, frame_m, bev=.022)
    cas.B(0, .016, .02, 1.01, .032, .22, "steel", bev=.009)
    leaf = N("DoorLeaf", (hs * .42, 0, 0))
    leaf.B(0, 1.17, .02, .84, 2.28, .12, leaf_m, bev=.014)
    leaf.Fr(0, 1.38, .80, 1.12, .035, .72, 1.04, .02, .07, .120, frame_m, .010)
    leaf.Fr(0, .42, .72, .52, .035, .60, .40, .02, .07, .110, frame_m, .010)
    leaf.Fr(0, 2.12, .72, .22, .03, .64, .14, .015, .07, .105, frame_m, .007)
    hx = -hs * .385
    handle = N("DoorHandle", (hx, .80, .10), "DoorLeaf")
    handle.Cy(hx, .80, .095, .030, .035, 'z', "cream_gold")
    handle.Cy(hx, .80, .135, .016, .060, 'z', "gold")
    handle.B(hx + hs * .045, .80, .170, .12, .032, .030, "cream_gold", bev=.012)
    hinge = N("DoorHinge")
    for y in (.35, 1.20, 2.05):
        hinge.Cy(hs * .428, y, .10, .022, .18, 'y', "cream_gold")
    head = N("DoorHeader").Pl(0, 2.52, .98, .32, .04, -.05, .100, "void", .012)
    head.Fr(0, 2.52, 1.01, .34, .05, .928, .278, .012, .07, .125, "cream_gold", .009)
    return [cas, leaf, handle, hinge, head]


def door_text(title):
    return [surf("hTex " + title, (0, 2.52, .11), (.92, .27)), surf("dTex " + title, (0, 1.38, .11), (.70, 1.02))]


@asset("door_back", "s6", [place((-.72, 0, -2.20))], "sets/door_left", where="buildScene6: mkDoor(-0.72)",
       text=door_text("BACK IN 1"), anim={"DoorLeaf": "optional rotation.y about hinge; parent the canvas planes to it"})
def f_door_back():
    return door("door_warm", "door_plum", -1)


@asset("door_leeds", "s6", [place((.72, 0, -2.20))], "sets/door_right", where="buildScene6: mkDoor(0.72)",
       text=door_text("NEXT LEEDS"), anim={"DoorLeaf": "optional rotation.y about hinge; parent the canvas planes to it"})
def f_door_leeds():
    return door("door_cool", "door_cool_dk", 1)


# ================================================================ BUILD / EXPORT / PREVIEW
def build_file(info):
    sc = bpy.data.scenes.new(info["file"])
    if info["legacy"]:
        fn, drop = info["legacy"]
        root = fn(sc)
        recentre(sc, root)
        for o in [o for o in sc.collection.all_objects if o.name in drop]:
            bpy.data.objects.remove(o)
    else:
        root = empty(sc, info["file"], (0, 0, 0))
        made = {}
        for n in info["fn"]():
            made[n.name] = make(sc, n.part, made[n.parent] if n.parent else root)
    activate(sc)
    bpy.context.view_layer.update()
    path = os.path.join(ASSETS, info["file"] + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_active_scene=True, export_apply=True,
                              export_yup=True, export_extras=True, export_texcoords=False,
                              export_animations=False, export_cameras=False, export_lights=False)
    holes = {}
    for o in sc.collection.all_objects:
        if o.type == 'MESH':
            bm = bmesh.new()
            bm.from_mesh(o.data)
            k = sum(1 for e in bm.edges if len(e.link_faces) != 2)
            bm.free()
            if k:
                holes[o.name] = k
    nodes = {}
    for o in sc.collection.all_objects:
        p = wpos(o)
        nodes[o.name] = [round(p.x, 4), round(p.z, 4), round(-p.y, 4)]
    objs = list(sc.collection.all_objects)
    tops = [o for o in objs if o.parent is None]
    for o in objs:
        o.name = info["file"] + "/" + o.name
    info.update(scene_obj=sc, tops=tops, nodes=nodes, holes=holes, stats=glb_info(path))


C3 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def chain_matrix(chain):
    M = Matrix()
    for pos, rot, scale in chain:
        s = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
        M = M @ (Matrix.Translation(pos) @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[1], 4, 'Y')
                 @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Diagonal((*s, 1)))
    return C3 @ M @ C3.inverted()


def instance(sc, objs, M):
    cp = {}
    for o in objs:
        c = o.copy()
        sc.collection.objects.link(c)
        cp[o] = c
    for o, c in cp.items():
        if o.parent in cp:
            c.parent = cp[o.parent]
        else:
            holder = bpy.data.objects.new("place", None)
            sc.collection.objects.link(holder)
            holder.matrix_world = M
            c.parent = holder


def mesh_obj(sc, name, geo, m, M=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(geo[0], [], geo[1])
    me.materials.append(mat(m))
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    if M:
        o.matrix_world = M
    return o


def text_dummy(sc, M, s):
    """Preview-only stand-in for the canvas text planes (not exported)."""
    u, v = Vector(s["u"]), Vector(s["v"])
    n = u.cross(v)
    c = Vector(s["center"]) + n * .002
    w, h = s["size"]
    q = [V3(*(c + u * a * w / 2 + v * b * h / 2)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    if s["name"] != "glassTex":
        mesh_obj(sc, "txtbg", (q, [[0, 1, 2, 3]]), "cream_gray", M)
    cu = bpy.data.curves.new("t", 'FONT')
    cu.body = s["name"].replace("Tex", "")
    cu.align_x, cu.align_y = 'CENTER', 'CENTER'
    cu.size = min(h * .6, w / max(len(cu.body), 1) * 1.6)
    cu.materials.append(mat("void"))
    o = bpy.data.objects.new("t", cu)
    sc.collection.objects.link(o)
    R = Matrix((u, v, n)).transposed().to_4x4()
    o.matrix_world = M @ C3 @ Matrix.Translation(c + n * .002) @ R


def person(sc, x, z):
    """Preview-only silhouette of a standing 2.5D character (head top about y=1.50)."""
    mesh_obj(sc, "body", lathe([(0, .02), (.13, .04), (.17, .60), (.20, .90), (.08, .96), (0, .97)], V3(x, 0, z), 16), "red")
    mesh_obj(sc, "head", lathe([(0, .0), (.17, .06), (.25, .25), (.17, .44), (0, .50)], V3(x, .98, z), 20), "cork")


SHOTS = [("scene01", ["s1"], (-.25, 1.50, 3.80), (-.25, 1.51, -1.80), [(-.90, -.80)]),
         ("scene02", ["s2"], (.10, 1.28, 2.55), (.10, 1.14, -.58), [(-1.58, -.58), (0, -.58), (1.58, -.58)]),
         ("scene03a", ["s3"], (-.55, 1.38, 3.25), (-.55, 1.33, -1.90), []),
         ("scene03b", ["s3"], (1.72, 1.28, 2.95), (1.72, 1.20, -.60), [(1.72, -.66)]),
         ("scene04a", ["s4"], (-1.35, 1.40, 2.75), (-1.35, 1.40, -1.10), []),
         ("scene04b", ["s4"], (1.28, 1.32, 2.92), (1.32, 1.16, -1.35), [(.25 + i * .72, -.82) for i in range(4)]),
         ("scene05a", ["s5"], (.10, 1.35, 3.18), (.11, 1.24, -.85), [(-.40, -.54)]),
         ("scene05b", ["s5"], (4.26, 1.88, .96), (4.40, 1.04, -.84), []),
         ("scene06", ["s6"], (0, 1.42, 3.38), (0, 1.37, -1.65), [(0, -.36)])]


SHOTS += [("scene01b", ["s1"], (2.04, 1.50, 1.18), (2.05, 1.51, -2.14), []),
          ("scene02a", ["s2"], (-1.48, 1.28, 2.55), (-1.48, 1.14, -.58), [(-1.58, -.58)]),
          ("scene02c", ["s2"], (1.42, 1.22, 2.38), (1.42, 1.08, -.54), [(1.58, -.58)]),
          ("scene03w", ["s3"], (-1.05, 1.44, 4.25), (-1.05, 1.38, -1.75), [])]
SHOTS.sort(key=lambda s: s[0])


def previews():
    paths = []
    for name, keys, pos, look, people in SHOTS:
        sc = bpy.data.scenes.new("PV_" + name)
        for info in FILES:
            if info["file"] == "jar_lid" or not any(k in info["scene"] for k in keys):
                continue
            chains = info["at"]
            if info["file"] == "red_stamp" and keys == ["s5"]:
                chains = [place((.34, .235, -.22), (0, 0, 0), 1, ((4.40, 1.04, -.85), (.55, 0, 0), 1))]
            for chain in chains:
                M = chain_matrix(chain)
                instance(sc, list(info["scene_obj"].collection.all_objects), M)
                for s in info["text"]:
                    text_dummy(sc, M, s)
        for x, z in people:
            person(sc, x, z)
        if keys == ["s5"]:
            mesh_obj(sc, "ground", box((38, 26, .2), V3(1.5, -.14, -2)), "grass_b")
        setup_preview(sc)
        for tag, res in (("9x16", (540, 960)), ("16x9", (960, 540))):
            sc.camera.data.sensor_fit = 'VERTICAL'
            co = sc.camera
            co.location = V3(*pos)
            co.rotation_euler = (V3(*look) - V3(*pos)).to_track_quat('-Z', 'Y').to_euler()
            co.data.angle = math.radians(44)
            sc.render.resolution_x, sc.render.resolution_y = res
            p = os.path.join(PREVIEWS, "%s_%s.png" % (name, tag))
            sc.render.filepath = p
            activate(sc)
            bpy.ops.render.render(write_still=True, scene=sc.name)
            paths.append(p)
    contact_sheet(paths[0::2], os.path.join(PREVIEWS, "contact_sheet.png"), (540, 960), 5)
    contact_sheet(paths[1::2], os.path.join(PREVIEWS, "contact_sheet_16x9.png"), (960, 540), 3)


def manifest():
    out = {"axes": "three.js: X right, Y up, +Z toward camera; metres; rotations are Euler XYZ radians",
           "integration": [
               "Load from ./assets/united_v2/<file>.glb; node names are unique inside each file.",
               "toonPropMaterial drops opacity: set transparent/opacity/depthWrite=false for M_glass (.38), M_glass_red (.72), M_jar_glass (.34).",
               "Skip the PropInk shell for files with ink=false, and for transparent meshes.",
               "toonPropMaterial copies emissive colour but not emissiveIntensity: set it from the GLB material for lamps and screens.",
               "Preview camera assumes vertical FOV 44 deg (engine.js was not read)."],
           "assets": []}
    for i in FILES:
        st = i["stats"]
        out["assets"].append(dict(
            file=i["file"] + ".glb", scene=i["scene"], size_xyz=st["size_xyz"], bbox_min=st["min"], bbox_max=st["max"],
            bytes=st["bytes"], triangles=st["tris"],
            placements=[[dict(position=list(p), rotation=list(r), scale=s) for p, r, s in c] for c in i["at"]],
            placement_note="each placement is a transform chain, outermost group first", where=i["where"],
            origin="file origin (0,0,0); node pivots listed in nodes", nodes=i["nodes"], animated=i["anim"],
            text_surfaces=i["text"], replaces=i["replaces"], hide_or_delete=i["hide"], ink=i["ink"], notes=i["notes"],
            open_or_nonmanifold_edges=i["holes"]))
    with open(os.path.join(ASSETS, "manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=1, ensure_ascii=False)


def build_all():
    os.makedirs(ASSETS, exist_ok=True)
    os.makedirs(PREVIEWS, exist_ok=True)
    bpy.data.batch_remove(list(bpy.data.objects) + list(bpy.data.meshes) + list(bpy.data.materials)
                          + list(bpy.data.cameras) + list(bpy.data.lights))
    MATS.clear()
    for info in FILES:
        build_file(info)
        print("BUILT", info["file"], info["stats"]["bytes"], info["stats"]["size_xyz"], info["holes"])
    manifest()
    previews()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    print("BUILD_OK", len(FILES))


build_all()

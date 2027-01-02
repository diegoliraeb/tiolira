"""Build the private keychain index's glyphs from Manrope Bold.

Run with Python 3.12, fonttools, numpy, shapely 2 and manifold3d 4.
Input and output are uncompressed JSON indexes. Only glyphs and the
format tag change. Preview contours and solids come from one section.
"""
import json
import sys
from pathlib import Path

import manifold3d as md
import numpy as np
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from shapely import get_parts
from shapely.affinity import translate
from shapely.geometry import LineString
from shapely.geometry.polygon import orient
from shapely.ops import polygonize, unary_union

FONT = Path(__file__).resolve().parents[1] / "public/assets/fonts/manrope-700.ttf"
FORMAT = "manrope-nonzero-1"


class Outlines(BasePen):
    def __init__(self, glyph_set):
        super().__init__(glyph_set)
        self.paths = []

    def _moveTo(self, p):
        self.points = [p]

    def _lineTo(self, p):
        self.points.append(p)

    def _qCurveToOne(self, control, end):
        a, b, c = map(np.array, (self.points[-1], control, end))
        for t in np.linspace(0, 1, 9)[1:]:
            self.points.append(tuple((1-t)**2*a + 2*t*(1-t)*b + t**2*c))

    def _closePath(self):
        if self.points[-1] != self.points[0]:
            self.points.append(self.points[0])
        self.paths.append(self.points)


def filled(paths):
    # Split at intersections, then apply the TrueType nonzero winding rule.
    # Overlapping strokes add ink, while opposite-wound counters stay empty.
    segments = [(a, b) for path in paths for a, b in zip(path, path[1:])]
    faces = polygonize(unary_union([LineString(p) for p in paths]))
    inside = []
    for face in faces:
        x, y = face.representative_point().coords[0]
        winding = 0
        for (x1, y1), (x2, y2) in segments:
            if (y1 > y) == (y2 > y):
                continue
            if x1 + (y-y1) * (x2-x1) / (y2-y1) > x:
                winding += 1 if y2 > y1 else -1
        if winding:
            inside.append(face)
    return unary_union(inside)


def glyph(ch, glyph_set, cmap):
    pen = Outlines(glyph_set)
    glyph_set[cmap[ord(ch)]].draw(pen)
    ink = filled(pen.paths).buffer(17, quad_segs=4).simplify(4)
    left, bottom, right, top = ink.bounds
    rings = []
    for poly in get_parts(translate(ink, -left, 0)):
        poly = orient(poly, sign=1)
        for ring in [poly.exterior, *poly.interiors]:
            rings.append(np.round(np.array(ring.coords[:-1])/1450, 5))
    section = md.CrossSection(rings)
    solid = section.extrude(1).simplify(.001)
    if solid.is_empty() or solid.status() != md.Error.NoError:
        raise ValueError(f"Invalid solid for {ch}")
    # Every exterior creates one connected solid. Interior rings are holes.
    parts = solid.decompose()
    if (len(parts) != len(get_parts(ink)) or
            sum(1 + part.genus() for part in parts) != len(rings)):
        raise ValueError(f"Solid differs from outline for {ch}")
    mesh = solid.to_mesh()
    d = "".join("M"+"L".join(f"{x:.5f} {y:.5f}" for x,y in path)+"Z"
                for path in section.to_polygons())
    return dict(d=d, mesh=dict(v=mesh.vert_properties[:, :3].astype(float).round(5).tolist(),
                               t=mesh.tri_verts.tolist()),
                w=round((right-left)/1450, 5), b=round(bottom/1450, 5), t=round(top/1450, 5))


def rebuild(index):
    with TTFont(FONT) as font:
        glyph_set, cmap = font.getGlyphSet(), font.getBestCmap()
        glyphs = {ch: glyph(ch, glyph_set, cmap) for ch in index["glyphs"]}
    # Regression check for Manrope Bold. Count outer paths, counters,
    # detached accents and dots after stroke overlaps have been merged.
    expected = [
        "123457'-.CEFGHIJKLMNSTUVWXYZcfhklmnrstuvwxyzÇßçĘħĮıŁłŊŋŞşŢţŦŧŲų’",
        "069ADOPQRabdegijopqÆÈÉÊÌÍÎÐÑÙÚÛÝÞìíîðñùúûýþĄąĆćĈĉĊċČčĐđĒĖęĚĜĞĠĢ"
        "ĤĥĦĨĩĪīįİĴĵĶķĹĺĻļĽľŃńŅņŇňŒŕŗřŚśŜŝŠšŤťŨũŪūŬŭŴŵŶŷŹźŻżŽž",
        "8BÀÁÂÃËÏÒÓÔÕØÜàáâãæèéêïòóôõøüÿĀāĂăĎďēėěĝğġģŌōœŔŖŘŮůŰűŸ",
        "ÄÅÖäåëöŐő",
    ]
    for contours, chars in enumerate(expected, start=1):
        for ch in chars:
            if glyphs[ch]["d"].count("M") != contours:
                raise ValueError(f"Unexpected number of outlines for {ch}")
    return {**index, "glyphs": glyphs, "glyphFormat": FORMAT}


if __name__ == "__main__":
    source, output = map(Path, sys.argv[1:])
    revised = rebuild(json.loads(source.read_text()))
    output.write_text(json.dumps(revised, separators=(",", ":")))

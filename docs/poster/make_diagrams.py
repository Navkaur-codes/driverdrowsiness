"""Generates the poster flowcharts as SVG (A3 = detailed, A4 = fewer words, bigger text)."""
import html
import os
import sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

C = {
    'input': ('#e6f3fb', '#1e88c7'),
    'percep': ('#eceefb', '#4f5bb5'),
    'drowsy': ('#fde7e4', '#cf3b2b'),
    'yawn': ('#fff3d6', '#c98a00'),
    'attn': ('#e4f4e8', '#2b8a52'),
    'phone': ('#f0e6fb', '#7a3db3'),
    'speed': ('#e5eefb', '#2d64b5'),
    'risk': ('#ffffff', '#1f2329'),
    'warn': ('#fde7e4', '#c62828'),
    'dash': ('#e3f4f2', '#00796b'),
    'log': ('#f1f1f1', '#55595f'),
    'start': ('#1e9bd7', '#1e9bd7'),
    'crit': ('#d1311f', '#d1311f'),
    'high': ('#e2661a', '#e2661a'),
    'low': ('#2e9a5c', '#2e9a5c'),
}
LEVELS = [('LOW', '#2e9a5c'), ('MEDIUM', '#d99e00'), ('HIGH', '#e2661a'), ('CRITICAL', '#d1311f')]


def esc(t):
    return html.escape(t, quote=False)


class Diagram:
    def __init__(self, w, h, variant):
        self.w, self.h, self.variant = w, h, variant
        self.parts = []
        a4 = variant == 'a4'
        self.ts = 30 if a4 else 24  # box title size
        self.ds = 24 if a4 else 19  # detail size

    def title(self, text):
        size = 40 if self.variant == 'a4' else 34
        self.parts.append(f'<text x="{self.w/2}" y="52" text-anchor="middle" font-size="{size}" font-weight="700" fill="#14325c">{esc(text)}</text>')

    def box(self, x, y, w, h, kind, title, a3=(), a4=(), shape='rect', white=False):
        fill, stroke = C[kind]
        details = list(a4 if self.variant == 'a4' else a3)
        if shape == 'rect':
            self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fill}" stroke="{stroke}" stroke-width="3"/>')
        elif shape == 'oval':
            self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" fill="{fill}" stroke="{stroke}" stroke-width="3"/>')
        elif shape == 'diamond':
            cx, cy = x + w / 2, y + h / 2
            self.parts.append(f'<polygon points="{cx},{y} {x+w},{cy} {cx},{y+h} {x},{cy}" fill="{fill}" stroke="{stroke}" stroke-width="3"/>')
        titles = title.split('\n')
        lh_t, lh_d = self.ts * 1.22, self.ds * 1.3
        total = len(titles) * lh_t + len(details) * lh_d + (6 if details else 0)
        cy = y + h / 2 - total / 2
        color = '#ffffff' if white else '#1f2329'
        for t in titles:
            cy += lh_t
            self.parts.append(f'<text x="{x+w/2}" y="{cy - lh_t*0.25:.1f}" text-anchor="middle" font-size="{self.ts}" font-weight="700" fill="{color}">{esc(t)}</text>')
        if details:
            cy += 6
        for d in details:
            cy += lh_d
            self.parts.append(f'<text x="{x+w/2}" y="{cy - lh_d*0.25:.1f}" text-anchor="middle" font-size="{self.ds}" fill="{"#ffffff" if white else "#33373d"}">{esc(d)}</text>')

    def chips(self, x, y, w):
        # the four risk levels as coloured chips (2 x 2)
        cw, ch, gap = (w - 12) / 2, (44 if self.variant == 'a4' else 38), 10
        fs = 22 if self.variant == 'a4' else 18
        for i, (name, col) in enumerate(LEVELS):
            cx = x + (i % 2) * (cw + 12)
            cy = y + (i // 2) * (ch + gap)
            self.parts.append(f'<rect x="{cx}" y="{cy}" width="{cw}" height="{ch}" rx="8" fill="{col}"/>')
            self.parts.append(f'<text x="{cx+cw/2}" y="{cy+ch/2+fs*0.36:.1f}" text-anchor="middle" font-size="{fs}" font-weight="700" fill="#fff">{name}</text>')

    def arrow(self, *pts, head=True):
        d = ' '.join(f'{x},{y}' for x, y in pts)
        m = ' marker-end="url(#arr)"' if head else ''
        self.parts.append(f'<polyline points="{d}" fill="none" stroke="#3c4148" stroke-width="3" stroke-linejoin="round"{m}/>')

    def label(self, x, y, text, anchor='middle'):
        fs = 24 if self.variant == 'a4' else 20
        self.parts.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-size="{fs}" font-weight="700" fill="#14325c">{esc(text)}</text>')

    def note(self, text):
        fs = 24 if self.variant == 'a4' else 20
        self.parts.append(f'<text x="{self.w/2}" y="{self.h-24}" text-anchor="middle" font-size="{fs}" font-style="italic" fill="#55595f">{esc(text)}</text>')

    def save(self, name):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" '
               f'font-family="Arial, Helvetica, sans-serif">'
               '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
               '<path d="M0,0 L10,5 L0,10 z" fill="#3c4148"/></marker></defs>'
               f'<rect width="{self.w}" height="{self.h}" fill="#ffffff"/>' + ''.join(self.parts) + '</svg>')
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(svg)


def architecture(variant):
    d = Diagram(1600, 820, variant)
    d.title('Fig. 1 — System Architecture')
    # inputs
    d.box(30, 190, 230, 130, 'input', 'Camera', ('phone / laptop', 'front camera'), ('phone / laptop',))
    d.box(30, 610, 230, 120, 'input', 'Speed', ('vs. speed limit',), ('vs. speed limit',))
    # perception
    d.box(300, 150, 250, 210, 'percep', 'MediaPipe\nFace Landmarker' if variant == 'a3' else 'MediaPipe\nFace\nLandmarker', ('478 face points', '3 s personal', 'calibration'), ('+ calibration',))
    d.box(300, 420, 250, 140, 'percep', 'YOLO11n', ('pretrained, ONNX', 'phone detector'), ('phone detector',))
    # detectors
    det = [
        ('drowsy', 'Drowsiness', ('EAR · PERCLOS · blinks', 'eyes closed ≥ 1.5 s'), ('eyes closed ≥ 1.5 s',)),
        ('yawn', 'Yawning', ('MAR, mouth open ≥ 1.5 s',), ('MAR ≥ 1.5 s',)),
        ('attn', 'Attention', ('head pose, away ≥ 2 s',), ('looking away ≥ 2 s',)),
        ('phone', 'Phone use', ('phone + looking away ≥ 1.5 s',), ('phone + looking away',)),
        ('speed', 'Overspeed', ('> limit + 5 km/h for 3 s',), ('above limit for 3 s',)),
    ]
    ys = [120, 242, 364, 486, 608]
    for (k, t, a3, a4), y in zip(det, ys):
        d.box(600, y, 310, 104, k, t, a3, a4)
    # camera -> face, camera -> yolo
    d.arrow((260, 255), (300, 255))
    d.arrow((260, 300), (280, 300), (280, 490), (300, 490))
    # face -> drowsy, yawn, attention (bus x=575)
    d.arrow((550, 255), (575, 255), head=False)
    d.arrow((575, 172), (575, 416), head=False)
    for y in (172, 294, 416):
        d.arrow((575, y), (600, y))
    # yolo -> phone use; attention -> phone use
    d.arrow((550, 520), (585, 520), (585, 538), (600, 538))
    d.arrow((755, 468), (755, 486))
    # speed -> overspeed
    d.arrow((260, 660), (600, 660))
    # detectors -> risk (bus x=935)
    for y in (172, 294, 416, 538, 660):
        d.arrow((910, y), (935, y), head=False)
    d.arrow((935, 172), (935, 660), head=False)
    d.arrow((935, 420), (960, 420))
    # risk engine
    d.box(960, 210, 290, 420, 'risk', 'Multimodal\nRisk Engine', ('score 0–100', 'speed context', '2+ serious → CRITICAL', 'no-flicker hold'), ('explainable score 0–100',))
    d.chips(978, 530 if variant == 'a3' else 520, 254)
    # outputs (bus x=1275)
    d.arrow((1250, 420), (1275, 420), head=False)
    d.arrow((1275, 215), (1275, 520), head=False)
    d.arrow((1275, 215), (1300, 215))
    d.arrow((1275, 385), (1300, 385))
    d.arrow((1275, 520), (1300, 520))
    d.box(1300, 110, 280, 210, 'warn', 'Adaptive Voice\nWarnings', ('message per problem', 'priority · cooldown', 'CRITICAL → loud alarm'), ('CRITICAL → alarm',))
    d.box(1300, 340, 280, 90, 'dash', 'Live Dashboard')
    d.box(1300, 450, 280, 140, 'log', 'Trip Logger', ('Supabase DB + CSV',), ('database + CSV',))
    d.arrow((1440, 590), (1440, 620))
    d.box(1300, 620, 280, 120, 'log', 'Reports', ('Trip report · History', 'Results (Acc, P, R, F1)'), ('trip · results',))
    d.note('Runs in the web browser (React + TypeScript) — the camera video never leaves the device')
    d.save(f'fig1_architecture_{variant}.svg')


def process(variant):
    d = Diagram(1600, 900, variant)
    d.title('Fig. 2 — Working Flowchart')
    a4 = variant == 'a4'
    # row 1
    d.box(30, 95, 150, 70, 'start', 'Start', shape='oval', white=True)
    d.arrow((180, 130), (220, 130))
    d.box(220, 85, 230, 90, 'input', 'Open app', ('allow camera',), ())
    d.arrow((450, 130), (490, 130))
    d.box(490, 75, 270, 110, 'percep', 'Calibrate 3 s', ('personal EAR, MAR', '& head position'), ('personal limits',))
    d.arrow((760, 130), (800, 130))
    d.box(800, 90, 180, 80, 'input', 'Start trip')
    d.arrow((980, 130), (1040, 130))
    d.box(1040, 90, 200, 80, 'input', 'Next frame')
    # face visible?
    d.arrow((1140, 170), (1140, 255))
    d.box(1030, 255, 220, 150, 'percep', 'Face\nvisible?', shape='diamond')
    d.label(1290, 318, 'No')
    d.arrow((1250, 330), (1330, 330))
    d.box(1330, 280, 230, 100, 'warn', 'Alert:', ('face not visible', '/ camera too dark'), ('no face / too dark',))
    d.arrow((1445, 280), (1445, 145), (1240, 145))
    d.label(1010, 312, 'Yes')
    d.arrow((1030, 330), (985, 330))
    d.box(690, 265, 295, 130, 'percep', 'Measure', ('EAR · MAR · head pose', 'YOLO phone (every 0.25 s)', 'speed'), ('eyes · mouth · head', 'phone · speed'))
    d.arrow((690, 330), (650, 330))
    d.box(340, 240, 310, 180, 'attn', 'Timed event rules', ('eyes closed ≥ 1.5 s', 'yawn ≥ 1.5 s · away ≥ 2 s', 'phone use ≥ 1.5 s', 'overspeed ≥ 3 s'), ('closed · yawn · away', 'phone · overspeed'))
    d.arrow((340, 330), (300, 330))
    d.box(30, 270, 270, 120, 'risk', 'Risk engine', ('score 0–100 → level',), ('score → level',))
    # risk level -> 3 actions
    d.arrow((165, 390), (165, 455))
    d.box(55, 455, 220, 150, 'percep', 'Risk\nlevel?', shape='diamond')
    d.arrow((275, 530), (310, 530), head=False)
    d.arrow((310, 465), (310, 700), head=False)
    for y in (465, 582, 700):
        d.arrow((310, y), (340, y))
    d.box(340, 425, 330, 80, 'crit', 'CRITICAL', ('continuous loud alarm + voice',), ('loud alarm + voice',), white=True)
    d.box(340, 542, 330, 80, 'high', 'HIGH / MEDIUM', ('adaptive voice warning',), ('voice warning',), white=True)
    d.box(340, 660, 330, 80, 'low', 'LOW', ('shown on dashboard',), ('dashboard only',), white=True)
    for y in (465, 582, 700):
        d.arrow((670, y), (700, y), head=False)
    d.arrow((700, 465), (700, 700), head=False)
    d.arrow((700, 582), (735, 582))
    d.box(735, 532, 220, 100, 'log', 'Log trip', ('samples + events',), ())
    d.arrow((955, 582), (990, 582))
    d.box(990, 507, 200, 150, 'percep', 'Trip\nended?', shape='diamond')
    d.label(1215, 568, 'Yes')
    d.arrow((1190, 582), (1250, 582))
    d.box(1250, 532, 240, 100, 'log', 'Trip report', ('+ save to database',), ('+ save',))
    d.arrow((1370, 632), (1370, 680))
    d.box(1300, 680, 140, 64, 'start', 'End', shape='oval', white=True)
    d.label(1120, 700, 'No')
    d.arrow((1090, 657), (1090, 800), (1580, 800), (1580, 60), (1140, 60), (1140, 90))
    d.note('Loop runs for every camera frame while the trip is active' if not a4 else 'Repeats for every camera frame')
    d.save(f'fig2_flowchart_{variant}.svg')


def evaluation(variant):
    d = Diagram(1600, 430, variant)
    d.title('Fig. 3 — Evaluation Method (Objective 3)')
    steps = [
        ('input', 'Participants', ('5–8 drivers',), ('5–8 drivers',)),
        ('percep', 'Conditions', ('lighting · eyewear', 'passenger in frame'), ('light · glasses', 'passenger')),
        ('attn', 'Test mode', ('spoken cues,', 'cue times logged'), ('scripted cues',)),
        ('phone', 'Trial matching', ('TP · FP · FN · TN',), ('TP FP FN TN',)),
        ('warn', 'Metrics', ('Accuracy · Precision', 'Recall · F1 · delay · FPS'), ('Acc · P · R · F1',)),
        ('log', 'Results page', ('database + CSV',), ('+ CSV',)),
    ]
    w, gap, x = 230, 38, 24
    for i, (k, t, a3, a4) in enumerate(steps):
        d.box(x, 105, w, 220, k, t, a3, a4)
        if i < len(steps) - 1:
            d.arrow((x + w, 215), (x + w + gap, 215))
        x += w + gap
    d.note('All tests are done safely: at a desk or in a parked car — never while driving')
    d.save(f'fig3_evaluation_{variant}.svg')


for v in ('a3', 'a4'):
    architecture(v)
    process(v)
    evaluation(v)
print('ok')

# Fills Part B (interactions 1-15) of the progress-report form and saves PNG previews.
import pymupdf

SRC = r'C:/Users/DELL/Downloads/Progress-report_Major Project.pdf'
FONT = r'C:/Windows/Fonts/Inkfree.ttf'
BLUE = (0.05, 0.15, 0.6)

# (date, topics discussed, progress presented) - each cell max 2 lines ("|" = new line)
ROWS = [
    ('05/08/26', 'Topic: extend minor|project (drowsiness)', 'Minor project demo|(EAR + beep)'),
    ('12/08/26', 'Synopsis prep: survey|and final objectives', 'Synopsis draft with|final objectives'),
    ('19/08/26', 'Synopsis feedback|discussion', 'Panel feedback;|work plan'),
    ('26/08/26', 'Limitations of existing|systems (Obj. 1)', 'Comparison of methods|+ limitations'),
    ('02/09/26', 'Tech stack and|system design', 'Web app plan,|architecture diagram'),
    ('09/09/26', 'Risk engine design', 'Risk points, 4 levels'),
    ('16/09/26', 'Eye module:|EAR, PERCLOS', 'Eye-closure alert'),
    ('23/09/26', 'Yawning and head pose', 'Yawn + looking-away|alerts'),
    ('07/10/26', 'Mid-term prep: report|and demo review', 'Phone use, voice alerts;|mid-term report draft'),
    ('14/10/26', 'Mid-term feedback|discussion', 'Panel feedback;|plan for Obj. 3'),
    ('21/10/26', 'Trip report; evaluation|plan (Obj. 3)', 'Safety score;|4 test conditions'),
    ('28/10/26', 'Metrics and database', 'Acc/P/R/F1;|Supabase database'),
    ('04/11/26', 'Test mode', 'Spoken-cue test sessions'),
    ('13/11/26', 'Results page,|CRITICAL alarm', 'Results page,|loud alarm'),
    ('20/11/26', 'Enhancements,|report and poster', 'Blink rate, dark alert;|report draft'),
]

# Column x-ranges and row y-ranges measured from the PDF table (points)
COL_DATE, COL_TOPIC, COL_PROG = (116, 159), (159, 267), (267, 364)
ROW_Y = [(460, 479), (479, 498), (498, 517), (517, 536), (536, 555),
         (555, 575), (575, 593), (593, 613), (613, 632), (632, 651),
         (651, 670), (670, 689), (689, 708), (708, 727), (727, 746)]

doc = pymupdf.open(SRC)
page = doc[0]
page.insert_font(fontname='hand', fontfile=FONT)

def write(text, cols, rows, size):
    lines = text.split('|')
    # One-line entries sit in the middle of the row, two-line entries start at the top
    top = rows[0] + (4 if len(lines) == 1 else 1)
    rect = pymupdf.Rect(cols[0] + 2, top, cols[1] - 1, rows[1])
    left = page.insert_textbox(rect, '\n'.join(lines), fontname='hand', fontsize=size, color=BLUE, lineheight=1.05)
    assert left >= 0, f'text does not fit: {text!r}'

for (date, topic, prog), ys in zip(ROWS, ROW_Y):
    write(date, COL_DATE, ys, 7.5)
    write(topic, COL_TOPIC, ys, 7)
    write(prog, COL_PROG, ys, 7)

doc.save('Progress_Report_PartB_filled.pdf')
page.get_pixmap(dpi=200).save('Progress_Report_PartB_filled.png')
# Close-up of just the table for easy reading while copying by hand
page.get_pixmap(dpi=300, clip=pymupdf.Rect(60, 400, 565, 750)).save('PartB_closeup.png')
print('ok')

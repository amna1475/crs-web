"""Builds an editable Word copy of the report.  Usage: python docs/assignment4/build_docx.py

The content comes from build_report.py, so the Word and PDF versions match.
Running this overwrites the .docx, including any edits made in Word.
"""
import html
import io
import re
import runpy
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from reportlab import platypus

HERE = Path(__file__).parent
report = runpy.run_path(str(HERE / "build_report.py"))   # also rebuilds the PDF
OUT = report["OUT"].with_suffix(".docx")

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.left_margin = sec.right_margin = Cm(1.8)
sec.top_margin, sec.bottom_margin = Cm(1.3), Cm(1.3)
sec.footer_distance = Cm(0.6)
FULL = Cm(17.4)


def style(name, size, font="Calibri", after=3, **extra):
    s = doc.styles[name]
    s.font.name, s.font.size = font, Pt(size)
    s.element.rPr.rFonts.set(qn("w:eastAsia"), font)
    s.paragraph_format.space_after = Pt(after)
    for k, v in extra.items():
        setattr(s.paragraph_format, k, v)
    return s


style("Normal", 9.5, after=2, line_spacing=0.95)
style("Heading 1", 13, space_before=Pt(6), after=2)
style("Heading 2", 11, space_before=Pt(4), after=1)
style("Caption", 8, after=2).font.italic = True
doc.styles.add_style("Code", 1).base_style = doc.styles["Normal"]
style("Code", 6.8, "Courier New", after=0, line_spacing=0.9)


def hyperlink(par, url, text):
    link = OxmlElement("w:hyperlink")
    link.set(qn("r:id"), par.part.relate_to(url, RT.HYPERLINK, is_external=True))
    run = par.add_run(text)
    run.font.color.rgb, run.font.underline = RGBColor(0x05, 0x63, 0xC1), True
    link.append(run._r)
    par._p.append(link)


def rich(par, markup):
    """Turns reportlab's inline markup (<b>, <font>, <link>, <br/>) into Word runs."""
    bold = mono = False
    url = None
    for token in re.split(r"(<[^>]+>)", markup):
        if token.startswith("<"):
            if token in ("<b>", "</b>"):
                bold = token == "<b>"
            elif token.startswith("<font") or token == "</font>":
                mono = token != "</font>"
            elif token.startswith("<link"):
                url = re.search(r'href="([^"]+)"', token).group(1)
            elif token == "</link>":
                url = None
            elif token.startswith("<br"):
                par.add_run().add_break()
        elif token:
            text = html.unescape(token)
            if url:
                hyperlink(par, url, text)
                continue
            run = par.add_run(text)
            run.bold = bold
            if mono:
                run.font.name, run.font.size = "Courier New", Pt(8.5)


def shade(cell, fill):
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), fill)
    cell._tc.get_or_add_tcPr().append(shd)


def paragraph(p, par):
    name = p.style.name
    if name in ("h1", "h2"):
        par.style = doc.styles["Heading 1" if name == "h1" else "Heading 2"]
    elif name == "cap":
        par.style = doc.styles["Caption"]
    elif name in ("c", "t"):
        par.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rich(par, p.text)
    if name == "t":
        for run in par.runs:
            run.font.size = Pt(18)


def fill(cell, flowable):
    if isinstance(flowable, (list, tuple)):               # reportlab wraps cells after layout
        flowable = flowable[0]
    first = cell.paragraphs[0]
    if isinstance(flowable, platypus.Preformatted):
        first.style = doc.styles["Code"]
        run = first.add_run("\n".join(flowable.lines))
        if flowable.style.name == "s":                    # side-by-side output
            run.font.size = Pt(6)
    else:
        paragraph(flowable, first)


def table(t):
    values = t._cellvalues
    boxed = len(values[0]) == 1                           # code, terminal output or notice
    paired = len(values[0]) == 2                          # before/after output
    w = doc.add_table(rows=len(values), cols=len(values[0]))
    w.alignment = WD_TABLE_ALIGNMENT.CENTER
    w.autofit = False
    if not paired:
        w.style = doc.styles["Table Grid"]
    widths = [FULL] if boxed else [FULL // 2] * 2 if paired else [int(FULL * f) for f in (0.19, 0.25, 0.32, 0.24)]
    for r, row in enumerate(values):
        for c, value in enumerate(row):
            cell = w.cell(r, c)
            cell.width = widths[c]
            fill(cell, value)
            if boxed or (paired and r == 0):
                shade(cell, "EEF1F4")
            elif not paired and r == 0:
                shade(cell, "DDE3EA")
    for row in w.rows:                                     # keep a row on one page
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    gap = doc.add_paragraph()
    gap.paragraph_format.space_after = Pt(0)
    gap.paragraph_format.line_spacing = Pt(4)
    for run in (gap.add_run(" "),):
        run.font.size = Pt(2)


pending = []


def add(flowables):
    for f in flowables:
        if isinstance(f, platypus.PageBreak):
            pending.append(True)
        elif isinstance(f, platypus.KeepTogether):
            add(f._content)
        elif isinstance(f, platypus.Table):
            table(f)
        elif isinstance(f, platypus.Paragraph):
            par = doc.add_paragraph()
            paragraph(f, par)
            if pending:
                # The summary table follows on; only the title page and references start afresh
                par.paragraph_format.page_break_before = not f.text.startswith("3.")
                pending.clear()
        elif isinstance(f, platypus.Image):
            path = f.filename if isinstance(f.filename, str) else io.BytesIO(f.filename.read())
            doc.add_picture(path, width=int(f.drawWidth * 12700), height=int(f.drawHeight * 12700))
        elif isinstance(f, platypus.Spacer) and f.height > 20:   # title page spacing
            doc.add_paragraph().paragraph_format.space_before = Pt(f.height)


add(report["story"])

# Page number in the footer, none on the title page
sec.different_first_page_header_footer = True
foot = sec.footer.paragraphs[0]
foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
field = OxmlElement("w:fldSimple")
field.set(qn("w:instr"), "PAGE")
foot._p.append(field)

doc.save(OUT)
print(OUT)

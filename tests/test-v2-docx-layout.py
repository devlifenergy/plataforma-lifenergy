#!/usr/bin/env python3
"""Verifica ordem editorial e noWrap dos títulos, no DOCX real gerado offline."""
import sys
import zipfile
from xml.etree import ElementTree as ET
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
with zipfile.ZipFile(sys.argv[1]) as z:
    xml = z.read("word/document.xml")
root = ET.fromstring(xml)
text = "".join(t.text or "" for t in root.iter(W + "t"))
assert text.index("1. Como ler o relatório") < text.index("Identificação"), "Como ler deve estar na primeira seção"
assert text.index("Identificação") < text.index("Fractais aplicados"), "Ordem de identificação"
tables = list(root.iter(W + "tbl"))
for tbl in tables:
    for row in tbl.findall(W + "tr"):
        trp = row.find(W + "trPr")
        assert trp is not None and trp.find(W + "cantSplit") is not None, "Linha de tabela pode quebrar entre páginas"
found = set()
for table in tables:
    row = table.find(W + "tr")
    if row is None:
        continue
    cells = list(row.findall(W + "tc"))
    headings = ["".join(t.text or "" for t in c.iter(W + "t")) for c in cells]
    for heading, min_width in [("Fractal", 1000), ("Hierarquia", 1400), ("Ordem", 900)]:
        if heading in headings:
            cell = cells[headings.index(heading)]
            props = cell.find(W + "tcPr")
            assert props is not None and props.find(W + "noWrap") is not None, heading + " não protegido contra quebra"
            width = props.find(W + "tcW")
            assert width is not None and int(width.attrib[W + "w"]) >= min_width, heading + " demasiado estreito"
            found.add(heading)
assert found == {"Fractal", "Hierarquia", "Ordem"}, "Títulos de tabelas ausentes: " + repr(found)
assert "relação consigo" in text and "ressonância" in text, "Explicações não encontradas"
assert "painel A" in text and "painel B" in text and "painel C" in text, "Guia de frequência incompleto"
assert "quatro etapas conectadas" in text, "Leitura Sankey não detalhada"
print("DOCX LAYOUT OK: orientação antes da identificação; títulos Fractal, Hierarquia e Ordem sem quebra; gráficos explicados.")

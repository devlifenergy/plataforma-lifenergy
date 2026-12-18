import sys,zipfile,xml.etree.ElementTree as ET
path=sys.argv[1]
with zipfile.ZipFile(path) as z:
    names=set(z.namelist())
    assert 'word/document.xml' in names
    assert 'word/media/company_logo.png' in names, 'Logomarca não incluída'
    xml=z.read('word/document.xml').decode('utf-8')
    ET.fromstring(xml)
    assert '__LOGO_PLACEHOLDER__' not in xml, 'Logomarca não inserida no cabeçalho'
    for s in ['SUMÁRIO EXECUTIVO DO RELATÓRIO','COMO OS PADRÕES SE ARTICULAM',
              'MOVIMENTOS DE DESENVOLVIMENTO','TRILHA DE DESENVOLVIMENTO',
              'RELATÓRIO', 'Lifenergy Digital','CICLO 4D','ASSINATURA DO(A) APLICADOR(A)']:
        if s=='RELATÓRIO': continue
        assert s in xml,s
    assert 'w:w="16838" w:h="23811"' in xml, 'Papel não é A3 retrato'
    assert '<w:br/>' in xml, 'Campos não possuem quebra de linha'
    assert '<a:blip r:embed="rIdLogo"/>' in xml,'Imagem da marca não vinculada'
    rel=z.read('word/_rels/document.xml.rels')
    ET.fromstring(rel)
    assert b'rIdLogo' in rel
print('DOCX A3 estruturalmente válido, logo incluída, 4 blocos, papel A3 retrato')

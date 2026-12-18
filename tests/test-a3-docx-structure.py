#!/usr/bin/env python3
"""Valida o DOCX montado do modelo EXATO A3 V10, não um redesenho em tabelas."""
import sys, zipfile, xml.etree.ElementTree as ET
p=sys.argv[1]
w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
with zipfile.ZipFile(p) as z:
 names=set(z.namelist())
 for fname in ('word/document.xml','word/styles.xml','word/footer1.xml',
    'word/media/image1.png','word/media/image2.png','word/media/image3.png','word/media/image4.png'):
  assert fname in names,f'Parte obrigatória da V10 ausente: {fname}'
 doc=z.read('word/document.xml')
 root=ET.fromstring(doc)
 alltext=''.join(t.text or '' for t in root.iter(w+'t'))
 for text in ['Relatório Executivo Lifenergy A3','SUMÁRIO EXECUTIVO DO RELATÓRIO',
              'COMO OS PADRÕES SE ARTICULAM','MOVIMENTOS DE DESENVOLVIMENTO',
              'TRILHA DE DESENVOLVIMENTO','ASSINATURA DO(A) APLICADOR(A)',
              'DATA DA ASSINATURA','Aplicadora Exemplo','LFE-DEMO-V10']:
  assert text in alltext,f'Texto do modelo aprovado ausente: {text}'
 assert '[[A3_' not in alltext,'Marcador dinâmico não preenchido'
 assert 'Vanny' not in alltext and 'Vanielly' not in alltext,'Dados pessoais do teste de aprovação no documento'
 assert len(list(root.iter(w+'tbl')))==11,'A estrutura aprovada tem 11 tabelas, inclusive grupos e assinatura'
 page=list(root.iter(w+'pgSz'))
 assert page and int(page[0].attrib[w+'w'])==16838 and int(page[0].attrib[w+'h'])==23811,'Formato A3 retrato alterado'
 for key in range(1,5):
  assert len(z.read(f'word/media/image{key}.png'))>1000,'Infográfico/logomarca não disponível'
 for rels in ['word/_rels/document.xml.rels','_rels/.rels']:
  ET.fromstring(z.read(rels))
 assert 'PROVA EDITORIAL' not in z.read('word/footer1.xml').decode(), 'Rodapé de homologação preservado'
print('A3 V10 validado: 11 tabelas, infográficos dinâmicos, logo, assinatura e folha A3 preservados')
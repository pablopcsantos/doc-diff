import fs from 'node:fs/promises'
import path from 'node:path'
import JSZip from 'jszip'

const outputDir = path.resolve('tests/visual/generated')
await fs.mkdir(outputDir, { recursive: true })

const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`

const packageRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`

const documentRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`

const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Liberation Serif" w:hAnsi="Liberation Serif"/><w:sz w:val="22"/></w:rPr></w:rPrDefault>
    <w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:qFormat/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:next w:val="Normal"/>
    <w:qFormat/>
    <w:pPr><w:spacing w:before="240" w:after="160"/></w:pPr>
    <w:rPr><w:b/><w:sz w:val="32"/></w:rPr>
  </w:style>
</w:styles>`

function run(text, bold = false) {
  return `<w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`
}

function paragraph(text, style) {
  const pPr = style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''
  return `<w:p>${pPr}${run(text)}</w:p>`
}

function richParagraph(before, bold, after) {
  return `<w:p>${run(before)}${run(bold, true)}${run(after)}</w:p>`
}

function table(rows) {
  const body = rows.map((row) => `<w:tr>${row.map((cell) =>
    `<w:tc><w:tcPr><w:tcW w:w="3600" w:type="dxa"/></w:tcPr><w:p>${run(cell)}</w:p></w:tc>`
  ).join('')}</w:tr>`).join('')
  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="0" w:type="auto"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="8" w:color="B7C7C3"/>
        <w:left w:val="single" w:sz="8" w:color="B7C7C3"/>
        <w:bottom w:val="single" w:sz="8" w:color="B7C7C3"/>
        <w:right w:val="single" w:sz="8" w:color="B7C7C3"/>
        <w:insideH w:val="single" w:sz="6" w:color="D4DFDC"/>
        <w:insideV w:val="single" w:sz="6" w:color="D4DFDC"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid><w:gridCol w:w="3600"/><w:gridCol w:w="3600"/></w:tblGrid>
    ${body}
  </w:tbl>`
}

function documentXml({ version, conclusion, status }) {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraph('Relatório de revisão', 'Heading1')}
    ${richParagraph('Versão analisada: ', version, '.')}
    ${paragraph('Este documento demonstra a comparação visual de arquivos DOCX no Doc Diff.')}
    ${paragraph('O objetivo é preservar a organização da página enquanto as diferenças são destacadas.')}
    ${table([
      ['Item', 'Situação'],
      ['Renderização', status],
      ['Navegação', 'Sincronizada'],
    ])}
    <w:p><w:r><w:br w:type="page"/></w:r></w:p>
    ${paragraph('Conclusão', 'Heading1')}
    ${paragraph(conclusion)}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`
}

async function writeDocx(name, values) {
  const zip = new JSZip()
  zip.file('[Content_Types].xml', contentTypes)
  zip.folder('_rels').file('.rels', packageRels)
  zip.folder('word').file('document.xml', documentXml(values))
  zip.folder('word').file('styles.xml', styles)
  zip.folder('word').folder('_rels').file('document.xml.rels', documentRels)
  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  })
  await fs.writeFile(path.join(outputDir, name), buffer)
}

await writeDocx('original.docx', {
  version: '1.0',
  status: 'Em validação',
  conclusion: 'A versão original encerra a análise com uma observação breve.',
})

await writeDocx('modificado.docx', {
  version: '1.1',
  status: 'Validada',
  conclusion: 'A versão modificada encerra a análise com uma conclusão atualizada e mais detalhada.',
})

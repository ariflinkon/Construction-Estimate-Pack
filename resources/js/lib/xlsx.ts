import { strToU8, zipSync } from 'fflate';

/** A small writer for Excel files: text, numbers, formulas with their known answer, and a few looks. */
export type Look = 'plain' | 'head' | 'title' | 'number' | 'whole' | 'strong';
export type Cell = string | number | null | { value: string | number; formula?: string; look?: Look };
export interface Sheet {
    name: string;
    widths: number[];
    rows: Cell[][];
}

const LOOKS: Look[] = ['plain', 'head', 'title', 'number', 'whole', 'strong'];
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';

// Control characters other than tab and newline are not allowed in XML at all.
const safe = (text: string): string =>
    text
        // oxlint-disable-next-line no-control-regex
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

export const column = (index: number): string =>
    (index < 26 ? '' : column(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26));

function cellXml(cell: Cell, address: string): string {
    if (cell === null || cell === '') {
        return '';
    }
    const { value, formula, look } = typeof cell === 'object' ? cell : { value: cell, formula: undefined, look: undefined };
    const style = LOOKS.indexOf(look ?? (typeof value === 'number' ? 'number' : 'plain'));
    const attributes = `r="${address}"${style ? ` s="${style}"` : ''}`;
    // Text is always text here, so a name that begins with "=" can never run as a formula.
    return typeof value === 'number'
        ? `<c ${attributes}>${formula ? `<f>${safe(formula)}</f>` : ''}<v>${Number.isFinite(value) ? value : 0}</v></c>`
        : `<c ${attributes} t="inlineStr"><is><t xml:space="preserve">${safe(value)}</t></is></c>`;
}

const sheetXml = (sheet: Sheet): string =>
    `${HEAD}<worksheet xmlns="${MAIN}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>${sheet.widths
        .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
        .join('')}</cols><sheetData>${sheet.rows
        .map((row, y) => `<row r="${y + 1}">${row.map((cell, x) => cellXml(cell, `${column(x)}${y + 1}`)).join('')}</row>`)
        .join('')}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;

const font = (more = '') => `<font>${more}<sz val="11"/><name val="Calibri"/></font>`;
const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0"/></numFmts><fonts count="4">${font()}<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font>${font('<b/>')}</fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2A4E45"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="6"><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="164" fontId="3" applyFont="1" applyNumberFormat="1"/></cellXfs></styleSheet>`;

export function workbook(sheets: Sheet[]): Uint8Array {
    const each = (make: (sheet: Sheet, number: number) => string) => sheets.map((sheet, index) => make(sheet, index + 1)).join('');
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
    const files: Record<string, string> = {
        '[Content_Types].xml': `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${each((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${type}.worksheet+xml"/>`)}</Types>`,
        '_rels/.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets>${each((sheet, n) => `<sheet name="${safe(sheet.name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
        'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${each((_, n) => `<Relationship Id="rId${n}" Type="${OFFICE}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${sheets.length + 1}" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
        'xl/styles.xml': STYLES,
    };
    sheets.forEach((sheet, index) => (files[`xl/worksheets/sheet${index + 1}.xml`] = sheetXml(sheet)));

    return zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])));
}

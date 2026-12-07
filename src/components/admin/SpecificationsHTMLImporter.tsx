'use client'

import { useState } from 'react'
import type { UIFieldClientComponent } from 'payload'
import { Button, useForm } from '@payloadcms/ui'

export type ImportedSpec = { label: string; section: string; value: string }
const MAX_SOURCE_LENGTH = 500_000
const HEADER_LABELS = new Set(['specification', 'specifications', 'parameter', 'parameters', 'item', 'property', 'name', 'key'])
const HEADER_VALUES = new Set(['value', 'values', 'description', 'specification', 'specifications'])

function cleanText(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

function isHeader(label: string, value: string, row: HTMLTableRowElement): boolean {
  if (row.parentElement?.tagName === 'THEAD') return true
  if (Array.from(row.cells).length > 1 && Array.from(row.cells).every((cell) => cell.tagName === 'TH')) return true
  return HEADER_LABELS.has(label.toLowerCase()) && HEADER_VALUES.has(value.toLowerCase())
}

function precedingHeading(table: HTMLTableElement, document: Document): string {
  let result = ''
  document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
    if (heading.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING) result = cleanText(heading.textContent)
  })
  return result
}

export function parseSpecificationTable(source: string): ImportedSpec[] {
  if (source.length > MAX_SOURCE_LENGTH) throw new Error('The pasted content is too large. Keep it under 500 KB.')
  const document = new DOMParser().parseFromString(source, 'text/html')
  const tables = Array.from(document.querySelectorAll('table'))
  const parsed: ImportedSpec[] = []

  for (const table of tables) {
    const section = cleanText(table.caption?.textContent) || cleanText(table.getAttribute('aria-label')) || precedingHeading(table, document)
    for (const row of Array.from(table.querySelectorAll('tr'))) {
      const cells = Array.from(row.cells)
      if (cells.length < 2) continue
      const label = cleanText(cells[0].textContent)
      const value = cleanText(cells[1].textContent)
      if (!label || !value || isHeader(label, value, row)) continue
      parsed.push({ label, section, value })
    }
  }

  if (parsed.length) return parsed

  // Tables copied from spreadsheets may arrive as tab-separated plain text.
  const lines = source.trim().split(/\r?\n/).map((line) => line.split('\t'))
  if (lines.some((line) => line.length >= 2)) {
    return lines.flatMap((cells) => {
      const label = cleanText(cells[0])
      const value = cleanText(cells[1])
      return label && value && !isHeader(label, value, document.createElement('tr'))
        ? [{ label, section: '', value }]
        : []
    })
  }

  return []
}

export const SpecificationsHTMLImporter: UIFieldClientComponent = () => {
  const { addFieldRow, disabled, getDataByPath } = useForm()
  const [source, setSource] = useState('')
  const [preview, setPreview] = useState<ImportedSpec[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)

  const previewRows = () => {
    try {
      const rows = parseSpecificationTable(source)
      if (rows.length === 0) throw new Error('No two-column specification rows were found. Paste an HTML table or a tab-separated table.')
      setPreview(rows)
      setError(false)
      setMessage(`${rows.length} specification row${rows.length === 1 ? '' : 's'} ready to add.`)
    } catch (cause) {
      setPreview([])
      setError(true)
      setMessage(cause instanceof Error ? cause.message : 'Could not read the pasted table.')
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const html = event.clipboardData.getData('text/html')
    const plainText = event.clipboardData.getData('text/plain')
    const pasted = html || plainText
    event.preventDefault()
    if (pasted.length > MAX_SOURCE_LENGTH) {
      setError(true)
      setMessage('The pasted content is too large. Keep it under 500 KB.')
      return
    }
    setSource(pasted)
    setPreview([])
    setError(false)
    setMessage('Table pasted. Choose “Preview rows” to check it before adding.')
  }

  const addRows = () => {
    if (preview.length === 0 || disabled) return
    const existing = getDataByPath('specs')
    const firstIndex = Array.isArray(existing) ? existing.length : 0
    preview.forEach((row, index) => {
      const fieldState = (value: string | null) => ({ initialValue: value, valid: true, value })
      addFieldRow({
        path: 'specs',
        rowIndex: firstIndex + index,
        schemaPath: 'products.specs',
        subFieldState: {
          label: fieldState(row.label),
          section: fieldState(row.section || null),
          value: fieldState(row.value),
        },
      })
    })
    setMessage(`${preview.length} rows added to this product. Save the product to keep the changes.`)
    setPreview([])
  }

  return (
    <div className="field-type" style={{ marginTop: '1rem', padding: '1rem', border: '1px solid var(--theme-elevation-200)', borderRadius: '4px' }}>
      <div style={{ marginBottom: '0.5rem' }}>
        <strong>Paste specifications from an HTML table</strong>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-elevation-500)' }}>
          Copy a two-column table and paste it here. We read the cell text and headings; pasted HTML is never displayed or executed.
          Imported rows appear on the product page and stay out of filters and comparisons.
        </p>
      </div>
      <label htmlFor="specifications-html-input" className="field-label">Specification HTML</label>
      <div className="textarea" style={{ width: '100%' }}>
        <textarea
          id="specifications-html-input"
          rows={14}
          maxLength={MAX_SOURCE_LENGTH}
          value={source}
          style={{
            display: 'block',
            width: '100%',
            minHeight: '320px',
            boxSizing: 'border-box',
            resize: 'vertical',
            padding: '0.875rem 1rem',
            border: '1px solid var(--theme-elevation-250)',
            borderRadius: '4px',
            background: 'var(--theme-input-bg)',
            color: 'var(--theme-elevation-800)',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '0.875rem',
            lineHeight: 1.5,
          }}
          disabled={disabled}
          onChange={(event) => { setSource(event.target.value); setPreview([]); setMessage('') }}
          onPaste={handlePaste}
          placeholder="Paste copied table content or HTML such as <table>…</table>"
          spellCheck={false}
        />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
        <Button type="button" buttonStyle="primary" size="medium" onClick={previewRows} disabled={disabled || !source.trim()}>Preview table</Button>
        <Button type="button" buttonStyle="secondary" size="medium" onClick={addRows} disabled={disabled || preview.length === 0}>Add rows to specifications</Button>
        <Button type="button" buttonStyle="secondary" size="medium" onClick={() => { setSource(''); setPreview([]); setMessage(''); setError(false) }} disabled={disabled || !source}>Clear</Button>
      </div>
      {message && <p role={error ? 'alert' : 'status'} style={{ margin: '0.75rem 0 0', color: error ? 'var(--theme-error-500)' : 'var(--theme-elevation-600)' }}>{message}</p>}
      {preview.length > 0 && (
        <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead><tr><th style={{ padding: '0.5rem', borderBottom: '1px solid var(--theme-elevation-200)' }}>Specification</th><th style={{ padding: '0.5rem', borderBottom: '1px solid var(--theme-elevation-200)' }}>Value</th></tr></thead>
            <tbody>
              {preview.slice(0, 8).map((row, index) => (
                <tr key={`${row.label}-${index}`}>
                  <td style={{ padding: '0.5rem', borderBottom: '1px solid var(--theme-elevation-100)' }}>{row.label}{row.section ? <small style={{ display: 'block', color: 'var(--theme-elevation-500)' }}>{row.section}</small> : null}</td>
                  <td style={{ padding: '0.5rem', borderBottom: '1px solid var(--theme-elevation-100)' }}>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {preview.length > 8 && <p style={{ margin: '0.5rem 0 0', color: 'var(--theme-elevation-500)' }}>Showing 8 of {preview.length} rows.</p>}
        </div>
      )}
    </div>
  )
}

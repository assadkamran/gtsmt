'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import type { ArrayFieldClientComponent } from 'payload'
import { Button, useField, useForm } from '@payloadcms/ui'
import { parseSpecificationTable, type ImportedSpec } from './SpecificationsHTMLImporter'

type AttributeOption = { id: number; label: string }

function relationId(value: unknown): string | null {
  if (typeof value === 'number' || typeof value === 'string') return String(value)
  if (value && typeof value === 'object' && 'id' in value) return relationId((value as { id: unknown }).id)
  return null
}

function inputStyle(): CSSProperties {
  return {
    display: 'block',
    width: '100%',
    minWidth: 0,
    boxSizing: 'border-box',
    height: '2.5rem',
    padding: '0.5rem 0.75rem',
    border: '1px solid var(--theme-elevation-250)',
    borderRadius: '4px',
    background: 'var(--theme-input-bg)',
    color: 'var(--theme-elevation-800)',
    font: 'inherit',
  }
}

function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character)
}

function specsToHTML(rows: unknown[], attributes: Map<string, string>): string {
  const groups = new Map<string, { label: string; value: string }[]>()
  for (const entry of rows) {
    if (!entry || typeof entry !== 'object') continue
    const row = entry as { label?: unknown; section?: unknown; value?: unknown; attribute?: unknown }
    const relation = relationId(row.attribute) ?? ''
    const label = typeof row.label === 'string' && row.label.trim() ? row.label.trim() : attributes.get(relation) ?? ''
    const value = typeof row.value === 'string' ? row.value.trim() : ''
    if (!label && !value) continue
    const section = typeof row.section === 'string' ? row.section.trim() : ''
    const group = groups.get(section) ?? []
    group.push({ label, value })
    groups.set(section, group)
  }
  if (groups.size === 0) return '<table>\n  <tr>\n    <td>Specification</td>\n    <td>Value</td>\n  </tr>\n</table>'
  return [...groups.entries()].map(([section, items]) => {
    const heading = section ? `<h3>${escapeHTML(section)}</h3>\n` : ''
    const body = items.map((item) => `  <tr>\n    <td>${escapeHTML(item.label)}</td>\n    <td>${escapeHTML(item.value)}</td>\n  </tr>`).join('\n')
    return `${heading}<table>\n${body}\n</table>`
  }).join('\n\n')
}

function SpecificationRow({ path, index, attributes, disabled, canMoveUp, canMoveDown, onMove, onRemove }: {
  path: string
  index: number
  attributes: Map<string, string>
  disabled: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}) {
  const labelField = useField<string | null>({ path: `${path}.label` })
  const attributeField = useField<unknown>({ path: `${path}.attribute` })
  const valueField = useField<string | null>({ path: `${path}.value` })
  const attributeLabel = attributeField.value && typeof attributeField.value === 'object' && 'label' in attributeField.value
    ? String((attributeField.value as { label: unknown }).label)
    : attributes.get(relationId(attributeField.value) ?? '')
  const label = labelField.value?.trim() || attributeLabel || ''

  return (
    <tr>
      <td style={{ width: '42%', padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)' }}>
        <input
          aria-label={`Specification ${index + 1}`}
          autoComplete="off"
          disabled={disabled}
          onChange={(event) => labelField.setValue(event.target.value)}
          placeholder="Specification name"
          style={inputStyle()}
          value={label}
        />
        {labelField.showError && labelField.errorMessage && <small role="alert" style={{ color: 'var(--theme-error-500)' }}>{labelField.errorMessage}</small>}
      </td>
      <td style={{ padding: '0.45rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)' }}>
        <input
          aria-label={`Value for ${label || `specification ${index + 1}`}`}
          autoComplete="off"
          disabled={disabled}
          onChange={(event) => valueField.setValue(event.target.value)}
          placeholder="Value"
          style={inputStyle()}
          value={valueField.value ?? ''}
        />
        {valueField.showError && valueField.errorMessage && <small role="alert" style={{ color: 'var(--theme-error-500)' }}>{valueField.errorMessage}</small>}
      </td>
      <td style={{ width: '8.5rem', padding: '0.45rem 0.5rem', borderBottom: '1px solid var(--theme-elevation-150)', whiteSpace: 'nowrap' }}>
        <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Move ${label || `row ${index + 1}`} up`} disabled={disabled || !canMoveUp} onClick={() => onMove(index, index - 1)}>↑</Button>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Move ${label || `row ${index + 1}`} down`} disabled={disabled || !canMoveDown} onClick={() => onMove(index, index + 1)}>↓</Button>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Remove ${label || `row ${index + 1}`} `} disabled={disabled} onClick={() => onRemove(index)}>×</Button>
        </div>
      </td>
    </tr>
  )
}

export const SpecificationsField: ArrayFieldClientComponent = ({ path }) => {
  const { addFieldRow, disabled: formDisabled, getDataByPath, moveFieldRow, removeFieldRow, replaceFieldRow } = useForm()
  const { disabled: fieldDisabled, rows = [] } = useField({ path, hasRows: true })
  const [attributes, setAttributes] = useState<Map<string, string>>(new Map())
  const [mode, setMode] = useState<'visual' | 'html'>('visual')
  const [html, setHTML] = useState('')
  const [htmlMessage, setHTMLMessage] = useState('')
  const [htmlError, setHTMLError] = useState(false)
  const disabled = formDisabled || fieldDisabled

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/spec-attributes?limit=1000&depth=0&locale=en', { credentials: 'same-origin', signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not load specification names')))
      .then((result: { docs?: AttributeOption[] }) => {
        setAttributes(new Map((result.docs ?? []).map((item) => [String(item.id), item.label])))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const addRow = () => {
    const valueField = (value: string | null) => ({ initialValue: value, valid: true, value })
    addFieldRow({
      path,
      rowIndex: rows.length,
      schemaPath: 'products.specs',
      subFieldState: {
        attribute: valueField(null),
        label: valueField(''),
        section: valueField(null),
        value: valueField(''),
        valueNumber: valueField(null),
      },
    })
  }

  const openHTML = () => {
    const currentRows = getDataByPath<unknown[]>(path) ?? []
    setHTML(specsToHTML(currentRows, attributes))
    setHTMLMessage('')
    setHTMLError(false)
    setMode('html')
  }

  const applyHTML = () => {
    let parsed: ImportedSpec[]
    try {
      parsed = parseSpecificationTable(html)
      if (!parsed.length) throw new Error('No two-column specification rows were found.')
    } catch (cause) {
      setHTMLError(true)
      setHTMLMessage(cause instanceof Error ? cause.message : 'Could not read the specification table.')
      return
    }
    if (disabled) return
    const currentRows = getDataByPath<unknown[]>(path) ?? []
    const fieldState = (value: string | null) => ({ initialValue: value, valid: true, value })
    const subFieldState = (row: ImportedSpec) => ({
      attribute: fieldState(null),
      label: fieldState(row.label),
      section: fieldState(row.section || null),
      value: fieldState(row.value),
      valueNumber: fieldState(null),
    })
    const sharedCount = Math.min(currentRows.length, parsed.length)
    for (let index = 0; index < sharedCount; index += 1) {
      replaceFieldRow({ path, rowIndex: index, schemaPath: 'products.specs', subFieldState: subFieldState(parsed[index]) })
    }
    for (let index = currentRows.length - 1; index >= parsed.length; index -= 1) {
      removeFieldRow({ path, rowIndex: index })
    }
    for (let index = currentRows.length; index < parsed.length; index += 1) {
      addFieldRow({ path, rowIndex: index, schemaPath: 'products.specs', subFieldState: subFieldState(parsed[index]) })
    }
    setMode('visual')
  }

  return (
    <div className="field-type" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
        <div>
          <strong>Specifications</strong>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-elevation-500)' }}>
            Edit rows visually or switch to HTML to paste a manufacturer table. Matching category attributes remain available to filters and comparisons.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
          <Button type="button" buttonStyle={mode === 'visual' ? 'primary' : 'secondary'} size="small" disabled={disabled || mode === 'visual'} onClick={() => setMode('visual')}>Visual</Button>
          <Button type="button" buttonStyle={mode === 'html' ? 'primary' : 'secondary'} size="small" disabled={disabled || mode === 'html'} onClick={openHTML}>HTML</Button>
        </div>
      </div>
      {mode === 'html' ? (
        <div>
          <textarea
            aria-label="Edit specifications as HTML"
            maxLength={500_000}
            rows={18}
            spellCheck={false}
            value={html}
            onChange={(event) => { setHTML(event.target.value); setHTMLMessage('') }}
            onPaste={(event) => {
              const clipboardHTML = event.clipboardData.getData('text/html')
              if (!clipboardHTML) return
              event.preventDefault()
              const element = event.currentTarget
              const start = element.selectionStart
              const end = element.selectionEnd
              setHTML((current) => `${current.slice(0, start)}${clipboardHTML}${current.slice(end)}`)
              setHTMLMessage('Pasted HTML table. Apply to specifications to import its rows.')
              setHTMLError(false)
            }}
            style={{ ...inputStyle(), height: 'auto', minHeight: '20rem', resize: 'vertical', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', lineHeight: 1.5 }}
            disabled={disabled}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>
            <Button type="button" buttonStyle="primary" size="medium" disabled={disabled} onClick={applyHTML}>Apply to specifications</Button>
            <Button type="button" buttonStyle="secondary" size="medium" disabled={disabled} onClick={() => setMode('visual')}>Cancel</Button>
            <span style={{ color: 'var(--theme-elevation-500)' }}>Rows are saved as plain text; pasted HTML is never rendered.</span>
          </div>
          {htmlMessage && <p role={htmlError ? 'alert' : 'status'} style={{ color: htmlError ? 'var(--theme-error-500)' : 'var(--theme-elevation-600)' }}>{htmlMessage}</p>}
        </div>
      ) : (
      <>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: '38rem', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'var(--theme-elevation-100)', color: 'var(--theme-elevation-600)' }}>
            <tr>
              <th scope="col" style={{ width: '42%', padding: '0.7rem 0.75rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Specification</th>
              <th scope="col" style={{ padding: '0.7rem 0.75rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Value</th>
              <th scope="col" style={{ width: '8.5rem', padding: '0.7rem 0.5rem', borderBottom: '1px solid var(--theme-elevation-200)' }}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <SpecificationRow
                key={`${path}-${index}`}
                path={`${path}.${index}`}
                index={index}
                attributes={attributes}
                disabled={disabled || Boolean(row.isLoading)}
                canMoveUp={index > 0}
                canMoveDown={index < rows.length - 1}
                onMove={(from, to) => moveFieldRow({ path, moveFromIndex: from, moveToIndex: to })}
                onRemove={(rowIndex) => removeFieldRow({ path, rowIndex })}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: '0.75rem' }}>
        <Button type="button" buttonStyle="dashed" size="medium" disabled={disabled} onClick={addRow}>+ Add specification</Button>
      </div>
      </>
      )}
    </div>
  )
}

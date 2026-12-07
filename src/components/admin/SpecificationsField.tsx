'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import type { ArrayFieldClientComponent } from 'payload'
import { Button, useField, useForm } from '@payloadcms/ui'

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
  const { addFieldRow, disabled: formDisabled, moveFieldRow, removeFieldRow } = useForm()
  const { disabled: fieldDisabled, rows = [] } = useField({ path, hasRows: true })
  const [attributes, setAttributes] = useState<Map<string, string>>(new Map())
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

  return (
    <div className="field-type" style={{ width: '100%' }}>
      <div style={{ marginBottom: '0.75rem' }}>
        <strong>Specifications</strong>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-elevation-500)' }}>
          Enter each specification and its value. Names matching an attribute for this category remain available to filters and comparisons.
        </p>
      </div>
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
    </div>
  )
}

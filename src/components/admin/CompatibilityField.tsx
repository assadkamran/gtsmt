'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import type { ArrayFieldClientComponent } from 'payload'
import { Button, useField, useForm } from '@payloadcms/ui'

type ModelOption = { id: number; name: string; manufacturer?: { name?: string } | number | null }

function relationId(value: unknown): string {
  if (typeof value === 'number' || typeof value === 'string') return String(value)
  if (value && typeof value === 'object' && 'id' in value) return relationId((value as { id: unknown }).id)
  return ''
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

function CompatibilityRow({ path, index, models, disabled, canMoveUp, canMoveDown, onMove, onRemove }: {
  path: string
  index: number
  models: ModelOption[]
  disabled: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}) {
  const modelField = useField<unknown>({ path: `${path}.machineModel` })
  const verifiedField = useField<boolean>({ path: `${path}.verified` })
  const sourceField = useField<string | null>({ path: `${path}.source` })
  const noteField = useField<string | null>({ path: `${path}.note` })
  const selected = relationId(modelField.value)
  const selectedModel = models.find((model) => String(model.id) === selected)
  const label = selectedModel?.name || `compatibility ${index + 1}`

  return (
    <tr>
      <td style={{ width: '31%', padding: '0.5rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)' }}>
        <select
          aria-label={`Machine model ${index + 1}`}
          disabled={disabled}
          onChange={(event) => modelField.setValue(event.target.value || null)}
          style={inputStyle()}
          value={selected}
        >
          <option value="">Select a machine model</option>
          {selected && !selectedModel && <option value={selected}>Current model (ID {selected})</option>}
          {models.map((model) => {
            const manufacturer = typeof model.manufacturer === 'object' ? model.manufacturer?.name : ''
            return <option key={model.id} value={model.id}>{manufacturer ? `${manufacturer} · ` : ''}{model.name}</option>
          })}
        </select>
        {modelField.showError && modelField.errorMessage && <small role="alert" style={{ color: 'var(--theme-error-500)' }}>{modelField.errorMessage}</small>}
      </td>
      <td style={{ width: '7rem', padding: '0.5rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)', textAlign: 'center' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <input type="checkbox" aria-label={`Verified compatibility for ${label}`} checked={Boolean(verifiedField.value)} disabled={disabled} onChange={(event) => verifiedField.setValue(event.target.checked)} />
          <span>Verified</span>
        </label>
      </td>
      <td style={{ width: '27%', padding: '0.5rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)' }}>
        <input aria-label={`Verification source for ${label}`} autoComplete="off" disabled={disabled} onChange={(event) => sourceField.setValue(event.target.value)} placeholder={verifiedField.value ? 'Required source' : 'Source (optional)'} style={inputStyle()} value={sourceField.value ?? ''} />
        {sourceField.showError && sourceField.errorMessage && <small role="alert" style={{ color: 'var(--theme-error-500)' }}>{sourceField.errorMessage}</small>}
      </td>
      <td style={{ padding: '0.5rem 0.6rem', borderBottom: '1px solid var(--theme-elevation-150)' }}>
        <input aria-label={`Compatibility note for ${label}`} autoComplete="off" disabled={disabled} onChange={(event) => noteField.setValue(event.target.value)} placeholder="Optional note" style={inputStyle()} value={noteField.value ?? ''} />
      </td>
      <td style={{ width: '8.5rem', padding: '0.5rem 0.5rem', borderBottom: '1px solid var(--theme-elevation-150)', whiteSpace: 'nowrap' }}>
        <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Move ${label} up`} disabled={disabled || !canMoveUp} onClick={() => onMove(index, index - 1)}>↑</Button>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Move ${label} down`} disabled={disabled || !canMoveDown} onClick={() => onMove(index, index + 1)}>↓</Button>
          <Button type="button" buttonStyle="secondary" size="small" aria-label={`Remove ${label}`} disabled={disabled} onClick={() => onRemove(index)}>×</Button>
        </div>
      </td>
    </tr>
  )
}

export const CompatibilityField: ArrayFieldClientComponent = ({ path }) => {
  const { addFieldRow, disabled: formDisabled, moveFieldRow, removeFieldRow } = useForm()
  const { disabled: fieldDisabled, rows = [] } = useField({ path, hasRows: true })
  const [models, setModels] = useState<ModelOption[]>([])
  const disabled = formDisabled || fieldDisabled

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/machine-models?limit=1000&depth=1&sort=name', { credentials: 'same-origin', signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Could not load machine models')))
      .then((result: { docs?: ModelOption[] }) => setModels(result.docs ?? []))
      .catch(() => {})
    return () => controller.abort()
  }, [])

  const addRow = () => {
    const fieldState = <T,>(value: T) => ({ initialValue: value, valid: true, value })
    addFieldRow({
      path,
      rowIndex: rows.length,
      schemaPath: 'products.compatibility',
      subFieldState: {
        machineModel: fieldState(null),
        verified: fieldState(false),
        source: fieldState(''),
        note: fieldState(''),
      },
    })
  }

  return (
    <div className="field-type" style={{ width: '100%' }}>
      <div style={{ marginBottom: '0.75rem' }}>
        <strong>Machine compatibility</strong>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--theme-elevation-500)' }}>
          Select the exact manufacturer model. Only verified entries appear publicly; verified entries need a source.
        </p>
      </div>
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: '58rem', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead style={{ background: 'var(--theme-elevation-100)', color: 'var(--theme-elevation-600)' }}>
            <tr>
              <th scope="col" style={{ width: '31%', padding: '0.7rem 0.75rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Machine model</th>
              <th scope="col" style={{ width: '7rem', padding: '0.7rem 0.5rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Status</th>
              <th scope="col" style={{ width: '27%', padding: '0.7rem 0.75rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Source</th>
              <th scope="col" style={{ padding: '0.7rem 0.75rem', borderBottom: '1px solid var(--theme-elevation-200)', fontSize: '0.75rem', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Note</th>
              <th scope="col" style={{ width: '8.5rem', padding: '0.7rem 0.5rem', borderBottom: '1px solid var(--theme-elevation-200)' }}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <CompatibilityRow
                key={`${path}-${index}`}
                path={`${path}.${index}`}
                index={index}
                models={models}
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
        <Button type="button" buttonStyle="dashed" size="medium" disabled={disabled} onClick={addRow}>+ Add compatible model</Button>
      </div>
    </div>
  )
}

import { specText, type SpecDisplayRow } from '@/lib/specs'

export function SpecTable({ specs, caption }: { specs: SpecDisplayRow[]; caption: string }) {
  const groups = specs.reduce<Array<{ section: string | null; rows: SpecDisplayRow[] }>>((result, row) => {
    const last = result[result.length - 1]
    if (last && last.section === row.section) last.rows.push(row)
    else result.push({ section: row.section, rows: [row] })
    return result
  }, [])

  return (
    <div className="space-y-5">
      {groups.map((group, groupIndex) => (
        <section key={`${group.section ?? 'general'}-${groupIndex}`} aria-label={group.section ?? caption}>
          {group.section && <h3 className="mb-3 text-lg font-semibold text-dark-900">{group.section}</h3>}
          <div className="overflow-hidden rounded-card border border-line">
            <table className="w-full text-left">
              <caption className="sr-only">{group.section ? `${caption}: ${group.section}` : caption}</caption>
              <thead className="bg-dark-900 text-xs uppercase tracking-[0.08em] text-on-dark">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Specification</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Value</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((spec, i) => (
                  <tr key={`${spec.label}-${groupIndex}-${i}`} className="even:bg-surface">
                    <th scope="row" className="w-[42%] px-4 py-3 text-[0.9375rem] font-normal text-muted sm:text-base">{spec.label}</th>
                    <td className="px-4 py-3 text-[0.9375rem] font-semibold text-dark-900 sm:text-base">{specText(spec)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}

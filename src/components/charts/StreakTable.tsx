import { sectionTitle } from '../../lib/styles'

export interface StreakRow {
  label: string
  current: number
  longest: number
}

const cell = 'border-b border-line py-3 text-right font-normal'

export function StreakTable({ rows }: { rows: StreakRow[] }) {
  return (
    <section aria-label="Days in a row">
      <h2 className={sectionTitle}>Days in a row</h2>
      <table className="tnum mt-1 w-full">
        <thead className="text-[15px] text-muted">
          <tr>
            <td className={cell} />
            <th scope="col" className={cell}>Now</th>
            <th scope="col" className={cell}>Longest</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.label}>
              <th scope="row" className={`${cell} break-words !text-left`}>{r.label}</th>
              <td className={`${cell} !font-semibold`}>{r.current}</td>
              <td className={cell}>{r.longest}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

import { sectionTitle } from '../../lib/styles'
import { BarRow } from './BarRow'

export function TagCounts({ name, counts }: { name: string; counts: { tag: string; count: number }[] }) {
  return (
    <section aria-label={name}>
      <h2 className={sectionTitle}>{name}</h2>
      <p className="mt-1 text-[15px] text-muted">Number of days each was picked.</p>
      <ul className="mt-2">
        {counts.map(({ tag, count }) => (
          <BarRow key={tag} label={tag} size={count / counts[0].count} value={String(count)} />
        ))}
      </ul>
    </section>
  )
}

interface Props {
  page: number
  limit: number
  total: number
  onChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

const OPTIONS = [10, 25, 50]

export default function Pagination({ page, limit, total, onChange, onLimitChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / limit))

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
      <div className="flex items-center gap-3 text-muted">
        <span>Total {total} data</span>
        {onLimitChange && (
          <label className="flex items-center gap-1.5">
            Baris:
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="rounded border border-line bg-surface px-2 py-1 text-ink"
            >
              {OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded border border-line bg-surface px-3 py-1 text-ink transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40"
        >
          Sebelumnya
        </button>
        <span className="text-muted">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="rounded border border-line bg-surface px-3 py-1 text-ink transition-colors hover:bg-bg disabled:cursor-not-allowed disabled:opacity-40"
        >
          Berikutnya
        </button>
      </div>
    </div>
  )
}
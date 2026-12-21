import type { ReactNode } from 'react'

export interface Column<T> {
  header: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
  tabular?: boolean
}

interface Props<T> {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  empty?: string
  primaryHeader?: string
  actionHeader?: string
}

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = 'Belum ada data',
  primaryHeader,
  actionHeader = 'Aksi',
}: Props<T>) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface px-4 py-10 text-center text-sm text-muted">
        {empty}
      </div>
    )
  }

  const primaryCol =
    (primaryHeader ? columns.find((c) => c.header === primaryHeader) : undefined) ?? columns[0]
  const actionCol = columns.find((c) => c.header === actionHeader)
  const detailCols = columns.filter((c) => c !== primaryCol && c !== actionCol)

  return (
    <>
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <article
            key={rowKey(row)}
            className="rounded-xl border border-line bg-surface p-4"
          >
            {primaryCol && (
              <div className="border-b border-line pb-2.5">
                <p className="text-[11px] uppercase tracking-[0.14em] text-muted">
                  {primaryCol.header}
                </p>
                <div
                  className={[
                    'mt-0.5 font-serif text-lg font-semibold text-ink',
                    primaryCol.tabular ? 'tabular-nums' : '',
                  ].join(' ')}
                >
                  {primaryCol.render(row)}
                </div>
              </div>
            )}

            <dl className="mt-3 space-y-2 text-sm">
              {detailCols.map((c) => (
                <div key={c.header} className="flex items-baseline justify-between gap-4">
                  <dt className="shrink-0 text-xs text-muted">{c.header}</dt>
                  <dd
                    className={[
                      'text-right text-ink',
                      c.tabular ? 'tabular-nums' : '',
                    ].join(' ')}
                  >
                    {c.render(row)}
                  </dd>
                </div>
              ))}
            </dl>

            {actionCol && (
              <div className="mt-3.5 flex items-center justify-end border-t border-line pt-3">
                {actionCol.render(row)}
              </div>
            )}
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-line bg-surface md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-line bg-bg/60 text-left text-xs uppercase tracking-[0.12em] text-muted">
              {columns.map((c) => (
                <th
                  key={c.header}
                  className={[
                    'px-4 py-3 font-medium',
                    c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left',
                  ].join(' ')}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className="border-b border-line last:border-b-0 transition-colors hover:bg-bg/50"
              >
                {columns.map((c) => (
                  <td
                    key={c.header}
                    className={[
                      'px-4 py-3 text-ink',
                      c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left',
                      c.tabular ? 'tabular-nums' : '',
                    ].join(' ')}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

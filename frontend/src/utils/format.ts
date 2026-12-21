export function formatWorkMinutes(minutes: number | null | undefined): string {
  if (minutes == null) return 'Belum clock out'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h} j ${m} m`
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  return new Date(iso).toLocaleTimeString('id-ID')
}
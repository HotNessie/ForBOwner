// 로컬 기준 yyyy-mm-dd 문자열.
// Date.toISOString()은 UTC로 변환해 하루가 밀릴 수 있어(예: 한국 자정) 직접 포맷한다.
export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// 일요일 시작 기준으로 해당 월을 채우는 주(week) 행렬을 만든다.
// 앞뒤로 인접 월 날짜가 섞여 6*7 또는 5*7 형태가 된다.
export function buildMonthMatrix(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1)
  const startOffset = first.getDay() // getDay: 일0~토6 (일요일 시작)
  const gridStart = new Date(year, month, 1 - startOffset)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const weeks = Math.ceil((startOffset + daysInMonth) / 7)

  const matrix: Date[][] = []
  const cursor = new Date(gridStart)
  for (let w = 0; w < weeks; w++) {
    const row: Date[] = []
    for (let d = 0; d < 7; d++) {
      row.push(new Date(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }
    matrix.push(row)
  }
  return matrix
}

// "09:00:00" → "09:00"
export function hhmm(time: string): string {
  return time.slice(0, 5)
}

// 두 시각("HH:mm[:ss]") 사이 분 단위 길이. 자정을 넘기면 24시간을 더해 보정.
export function minutesBetween(start: string, end: string): number {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  let diff = toMin(end) - toMin(start)
  if (diff < 0) diff += 24 * 60
  return diff
}

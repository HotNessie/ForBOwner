import { useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

interface Props {
  expected: number | null | undefined // 예상: 근무 일정 기준
  actual: number | null | undefined // 확정: 퇴근까지 마친 실제 근무 기록 기준
  expectedLabel: string
  actualLabel: string
}

// 달력 상단 급여 칸. 라벨을 누르면 예상 ↔ 확정 전환
export default function WageSummary({ expected, actual, expectedLabel, actualLabel }: Props) {
  const [showActual, setShowActual] = useState(false)
  const value = showActual ? actual : expected

  return (
    <div className="text-right">
      <button
        onClick={() => setShowActual((v) => !v)}
        className="inline-flex items-center gap-1 text-xs text-content-muted hover:text-content"
      >
        {showActual ? actualLabel : expectedLabel}
        <ArrowLeftRight size={12} />
      </button>
      <p className="text-base font-semibold text-content">{value != null ? won(value) : '-'}</p>
    </div>
  )
}

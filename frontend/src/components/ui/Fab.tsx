import { Plus } from 'lucide-react'

// 우측 하단 원형 + 버튼 (화면의 주 추가 동작). 모바일은 하단 탭 위, PC는 우측 하단
// 버튼이 fixed라 목록 마지막 항목(오른쪽 삭제 버튼 등)을 가리므로, 같은 자리에 빈 여백을 함께 렌더해
// 목록을 버튼 위까지 스크롤할 수 있게 한다. FAB를 쓰는 화면에만 여백이 생김 (전역 패딩 X)
//  - 모바일: 버튼 영역 96~140px, 바디 하단 패딩 64px → 여백 h-24(96px)
//  - PC: 버튼 영역 32~76px, 바디 하단 패딩 16px → 여백 h-20(80px)
export default function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <>
      <div aria-hidden className="h-24 lg:h-20" />
      <button
        onClick={onClick}
        aria-label={label}
        className="fixed bottom-24 right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-colors hover:bg-primary-hover lg:bottom-8 lg:right-8"
      >
        <Plus size={20} />
      </button>
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Send, Megaphone, Check, X } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { useAuthStore } from '../store/authStore'
import { meApi } from '../api/me'
import { swapApi, type SwapRequest } from '../api/swap'
import { feedApi, type FeedItem } from '../api/feed'
import { confirmDialog } from '../store/confirmStore'

// 대타/교대 요청 한 줄 요약
const swapText = (s: SwapRequest) =>
  s.type === 'EXCHANGE'
    ? `${s.date} ${s.shiftLabel} ↔ ${s.targetDate} ${s.targetShiftLabel} 교대`
    : `${s.date} ${s.shiftLabel} 대타`

const fmtTime = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function CommunityPage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const myUserId = useAuthStore((s) => s.user?.id) // 피드 작성자(User) 비교용
  const qc = useQueryClient()

  const [text, setText] = useState('')
  const feedEndRef = useRef<HTMLDivElement>(null)

  const { data: profiles } = useQuery({
    queryKey: ['myProfiles'],
    queryFn: () => meApi.profiles(),
    enabled: !!storeId,
  })
  const myEmployeeId = profiles?.find((p) => p.storeId === storeId)?.employeeId

  const { data: swaps = [] } = useQuery({
    queryKey: ['swap', storeId],
    queryFn: () => swapApi.list(storeId!),
    enabled: !!storeId,
  })
  const { data: feed = [] } = useQuery({
    queryKey: ['feed', storeId],
    queryFn: () => feedApi.list(storeId!),
    enabled: !!storeId,
  })

  const refreshSwap = () => {
    qc.invalidateQueries({ queryKey: ['swap', storeId] })
    qc.invalidateQueries({ queryKey: ['shifts'] })
    qc.invalidateQueries({ queryKey: ['myShifts'] })
    qc.invalidateQueries({ queryKey: ['feed', storeId] })
  }

  const acceptM = useMutation({
    mutationFn: (id: number) => swapApi.accept(storeId!, id),
    onSuccess: refreshSwap,
  })
  const rejectM = useMutation({
    mutationFn: (id: number) => swapApi.reject(storeId!, id),
    onSuccess: refreshSwap,
  })
  const withdrawM = useMutation({
    mutationFn: (id: number) => swapApi.withdraw(storeId!, id),
    onSuccess: refreshSwap,
  })
  const withdraw = async (s: SwapRequest) => {
    const ok = await confirmDialog({
      title: '요청 철회',
      message: `${s.targetName}님에게 보낸 ${swapText(s)} 요청을 철회할까요?`,
      confirmText: '철회',
    })
    if (ok) withdrawM.mutate(s.id)
  }
  const writeM = useMutation({
    mutationFn: () => feedApi.writeChat(storeId!, text.trim()),
    onSuccess: () => {
      setText('')
      qc.invalidateQueries({ queryKey: ['feed', storeId] })
    },
  })

  // 피드가 갱신되면 맨 아래(최신)로 스크롤
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ block: 'end' })
  }, [feed])

  if (!storeId) return <p className="text-content-muted">매장을 먼저 선택하세요.</p>

  // 피드는 최신순으로 오므로 뒤집어 오래된 → 최신(아래) 순으로 표시
  const feedAsc = [...feed].reverse()

  const receivedPending = swaps.filter((s) => s.status === 'PENDING' && s.targetEmployeeId === myEmployeeId)
  const sentPending = swaps.filter((s) => s.status === 'PENDING' && s.requesterEmployeeId === myEmployeeId)

  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col">
      {/* 받은 요청 (수락/거절) - 상단 고정 */}
      {receivedPending.length > 0 && (
        <div className="mb-3 space-y-2">
          {receivedPending.map((s) => (
            <div key={s.id} className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3">
              <p className="text-sm text-content">
                <span className="font-medium">{s.requesterName}</span>님의 {swapText(s)} 요청
              </p>
              {s.message && <p className="mt-0.5 text-xs text-content-muted">{s.message}</p>}
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => acceptM.mutate(s.id)}
                  className="inline-flex items-center gap-1 rounded-md bg-success/20 px-3 py-1 text-xs font-medium text-success hover:bg-success/30"
                >
                  <Check size={13} /> 수락
                </button>
                <button
                  onClick={() => rejectM.mutate(s.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1 text-xs text-content-muted hover:text-danger"
                >
                  <X size={13} /> 거절
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 보낸 요청 (대기 중) */}
      {sentPending.length > 0 && (
        <div className="mb-3 space-y-1">
          {sentPending.map((s) => (
            <div key={s.id} className="flex items-center gap-2 text-xs text-content-muted">
              <p className="min-w-0 flex-1">
                {s.targetName}님에게 {swapText(s)} 요청함 · <span className="text-warning">대기 중</span>
              </p>
              <button
                onClick={() => withdraw(s)}
                disabled={withdrawM.isPending}
                className="shrink-0 rounded-md border border-border px-2 py-0.5 text-content-muted hover:text-danger disabled:opacity-40"
              >
                철회
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 피드 (오래된→최신, 최신이 아래) - 남은 높이 안에서 내부 스크롤 */}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {feedAsc.length === 0 ? (
          <p className="text-sm text-content-muted">아직 활동이 없습니다.</p>
        ) : (
          feedAsc.map((item) => {
            // 시스템 이벤트는 가운데 (현행 유지)
            if (item.type === 'SYSTEM') {
              return (
                <p key={item.id} className="py-1 text-center text-xs text-content-subtle">
                  {item.content} · {fmtTime(item.createdAt)}
                </p>
              )
            }
            // 공지/채팅: 내 것은 우측, 남의 것은 좌측 정렬 (작성자는 User id로 비교)
            const mine = item.authorId === myUserId
            return (
              <div key={item.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[80%]">
                  <FeedCard item={item} mine={mine} />
                </div>
              </div>
            )
          })
        )}
        <div ref={feedEndRef} />
      </div>

      {/* 작성 - 항상 하단 */}
      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="메시지"
          rows={1}
          className="flex-1 resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none"
        />
        <button
          onClick={() => text.trim() && writeM.mutate()}
          disabled={!text.trim() || writeM.isPending}
          className="shrink-0 rounded-lg bg-primary p-2 text-white hover:bg-primary-hover disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}

// 공지/채팅 카드 (정렬은 부모가 결정). SYSTEM은 여기 오지 않음
function FeedCard({ item, mine }: { item: FeedItem; mine: boolean }) {
  if (item.type === 'NOTICE') {
    return (
      <div className="rounded-lg border-l-2 border-primary bg-surface px-3 py-2">
        <div className="mb-0.5 flex items-center gap-2">
          <Megaphone size={13} className="text-primary" />
          <span className="text-xs font-medium text-primary">공지</span>
          <span className="text-xs text-content-muted">{item.authorName}</span>
          <span className="ml-auto text-xs text-content-subtle">{fmtTime(item.createdAt)}</span>
        </div>
        <p className="whitespace-pre-wrap text-sm text-content">{item.content}</p>
      </div>
    )
  }
  // CHAT
  return (
    <div className={`rounded-lg px-3 py-2 ${mine ? 'bg-primary/15' : 'bg-surface'}`}>
      <div className="mb-0.5 flex items-center gap-2">
        <span className={`text-xs font-medium ${mine ? 'text-accent' : 'text-content-muted'}`}>{item.authorName}</span>
        <span className="text-xs text-content-subtle">{fmtTime(item.createdAt)}</span>
      </div>
      <p className="whitespace-pre-wrap text-sm text-content">{item.content}</p>
    </div>
  )
}

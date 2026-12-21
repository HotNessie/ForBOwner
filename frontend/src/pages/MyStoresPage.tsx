import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search, Pencil, MapPin, CalendarClock } from 'lucide-react'
import { meApi, type MyProfile } from '../api/me'
import { useStoreStore } from '../store/storeStore'
import { confirmDialog } from '../store/confirmStore'
import { toast } from '../store/toastStore'
import { SHIFT_QUERY_KEYS } from '../api/shifts'

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

// 근무자의 근무지 관리 화면 (더보기 > 근무지 관리)
//  - 근무 중인 매장: 매장별 내 프로필 (이름·포지션은 직접 수정, 시급·입사일은 사장만) + 즉시 퇴사
//  - 승인 대기: 보낸 연동 요청 (취소 가능)
//  - 지난 매장: 퇴사한 매장. 매장 기능은 닫히고 본인 근무·급여 기록만 볼 수 있음
//  - 매장 찾기: 매장명으로 검색 → 주소로 구분해 연동 요청
export default function MyStoresPage() {
  const qc = useQueryClient()
  const fetchStores = useStoreStore((s) => s.fetchStores)

  const { data: profiles = [] } = useQuery({ queryKey: ['myProfiles'], queryFn: () => meApi.profiles() })
  const { data: requests = [] } = useQuery({ queryKey: ['myJoinRequests'], queryFn: () => meApi.joinRequests() })
  const { data: pastProfiles = [] } = useQuery({ queryKey: ['myPastProfiles'], queryFn: () => meApi.pastProfiles() })

  // 승인되면 헤더 매장 목록에도 나타나도록, 연동 매장 수가 바뀌면 다시 불러옴
  useEffect(() => {
    fetchStores('EMPLOYEE')
  }, [profiles.length, fetchStores])

  // ---- 매장 찾기 ----
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const { data: results = [], isFetching } = useQuery({
    queryKey: ['storeSearch', submitted],
    queryFn: () => meApi.searchStores(submitted),
    enabled: submitted !== '',
  })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['myJoinRequests'] })
    qc.invalidateQueries({ queryKey: ['storeSearch'] })
  }
  const requestM = useMutation({
    mutationFn: (storeId: number) => meApi.requestJoin(storeId),
    onSuccess: () => {
      refresh()
      toast('연동을 요청했습니다. 사장님이 승인하면 매장이 열립니다.', 'success')
    },
  })
  const cancelM = useMutation({
    mutationFn: (id: number) => meApi.cancelJoinRequest(id),
    onSuccess: refresh,
  })

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* 매장 찾기 */}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">매장 찾기</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSubmitted(query.trim())
          }}
          className="flex gap-2"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="매장 이름"
            className={inputClass}
          />
          <button
            type="submit"
            disabled={!query.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            <Search size={15} /> 검색
          </button>
        </form>

        {submitted !== '' && (
          <div className="mt-3">
            {isFetching ? (
              <p className="text-sm text-content-muted">찾는 중...</p>
            ) : results.length === 0 ? (
              <p className="text-sm text-content-muted">'{submitted}'(으)로 찾은 매장이 없습니다.</p>
            ) : (
              <ul className="space-y-2">
                {results.map((s) => (
                  <li key={s.storeId} className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-content">{s.name}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-content-muted">
                        <MapPin size={12} className="shrink-0" />
                        {s.address ?? '주소 미등록'}
                      </p>
                    </div>
                    {s.state === 'NONE' ? (
                      <button
                        onClick={() => requestM.mutate(s.storeId)}
                        disabled={requestM.isPending}
                        className="shrink-0 rounded-md bg-primary px-3 py-1 text-xs font-medium text-white hover:bg-primary-hover disabled:opacity-40"
                      >
                        연동 요청
                      </button>
                    ) : (
                      <span className="shrink-0 text-xs text-content-subtle">
                        {s.state === 'REQUESTED' ? '승인 대기' : '연동됨'}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 연동된 매장 */}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">근무 중인 매장</h3>
        {profiles.length === 0 ? (
          <p className="text-sm text-content-muted">연동된 매장이 없습니다. 위에서 매장을 찾아 연동을 요청하세요.</p>
        ) : (
          <ul className="space-y-2">
            {profiles.map((p) => (
              <ProfileCard key={p.employeeId} profile={p} />
            ))}
          </ul>
        )}
      </section>

      {/* 승인 대기 */}
      {requests.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-content">승인 대기</h3>
          <ul className="space-y-2">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-content">{r.storeName}</p>
                  {r.storeAddress && <p className="truncate text-xs text-content-muted">{r.storeAddress}</p>}
                </div>
                <span className="shrink-0 text-xs text-warning">승인 대기</span>
                <button
                  onClick={async () => {
                    if (await confirmDialog({ message: `${r.storeName} 연동 요청을 취소할까요?`, confirmText: '요청 취소' }))
                      cancelM.mutate(r.id)
                  }}
                  className="shrink-0 rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-danger"
                >
                  취소
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 지난 매장 (퇴사) */}
      {pastProfiles.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-content">지난 매장</h3>
          <ul className="space-y-2">
            {pastProfiles.map((p) => (
              <li key={p.employeeId} className="flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-content">{p.storeName}</p>
                  <p className="truncate text-xs text-content-muted">
                    {p.hiredOn ?? '?'} ~ {p.resignedOn} 근무
                  </p>
                </div>
                {/* 퇴사한 달의 내 근무 일정으로 이동 (지난 근무·급여 확인) */}
                <Link
                  to={`/my-schedule?month=${(p.resignedOn ?? '').slice(0, 7)}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-content"
                >
                  <CalendarClock size={12} /> 기록 보기
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </div>
  )
}

// 매장별 내 프로필. 이름·포지션만 직접 수정
function ProfileCard({ profile: p }: { profile: MyProfile }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(p.name)
  const [position, setPosition] = useState(p.position ?? '')

  const fetchStores = useStoreStore((s) => s.fetchStores)
  const resignM = useMutation({
    mutationFn: () => meApi.resign(p.employeeId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myProfiles'] })
      qc.invalidateQueries({ queryKey: ['myPastProfiles'] })
      SHIFT_QUERY_KEYS.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      fetchStores('EMPLOYEE') // 헤더 매장 목록에서 제외
      toast(`${p.storeName}에서 퇴사했습니다.`, 'success')
    },
  })
  const confirmResign = async () => {
    const ok = await confirmDialog({
      message:
        `${p.storeName}에서 퇴사할까요?\n` +
        '오늘이 퇴사일로 기록되고, 내일부터의 예정 근무가 삭제됩니다.\n' +
        '매장에는 더 이상 접근할 수 없지만, 지난 근무·급여 기록은 "지난 매장"에서 볼 수 있습니다.',
      confirmText: '퇴사',
      danger: true,
    })
    if (ok) resignM.mutate()
  }

  const saveM = useMutation({
    mutationFn: () => meApi.updateProfile(p.employeeId, { name: name.trim(), position: position.trim() || null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['myProfiles'] })
      // 근무표·멤버 목록에 보이는 이름도 바뀜
      qc.invalidateQueries({ queryKey: ['members'] })
      qc.invalidateQueries({ queryKey: ['shifts'] })
      qc.invalidateQueries({ queryKey: ['myShifts'] })
      setEditing(false)
    },
  })

  return (
    <li className="rounded-lg border border-border bg-surface px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-content">{p.storeName}</span>
        {p.storeAddress && <span className="truncate text-xs text-content-muted">{p.storeAddress}</span>}
        {!editing && (
          <button
            onClick={() => {
              setName(p.name)
              setPosition(p.position ?? '')
              setEditing(true)
            }}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-content"
          >
            <Pencil size={12} /> 수정
          </button>
        )}
        {!editing && (
          <button
            onClick={confirmResign}
            disabled={resignM.isPending}
            className="shrink-0 rounded-md border border-border px-2.5 py-1 text-xs text-content-muted hover:text-danger disabled:opacity-40"
          >
            퇴사
          </button>
        )}
      </div>

      {editing ? (
        <div className="mt-2 space-y-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름" className={inputClass} />
          <input
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder="포지션 (홀 / 주방 등)"
            className={inputClass}
          />
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="flex-1 rounded-lg border border-border py-2 text-sm text-content-muted hover:text-content"
            >
              취소
            </button>
            <button
              onClick={() => saveM.mutate()}
              disabled={!name.trim() || saveM.isPending}
              className="flex-1 rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
            >
              저장
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap gap-x-4 text-xs text-content-muted">
          <span>{p.name}</span>
          {p.position && <span>{p.position}</span>}
          <span>시급 {p.hourlyWage != null ? won(p.hourlyWage) : '미입력'}</span>
          {p.hiredOn && <span>입사 {p.hiredOn}</span>}
        </div>
      )}
    </li>
  )
}

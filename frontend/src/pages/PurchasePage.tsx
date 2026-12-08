import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2, PackageCheck, Undo2, X } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { confirmDialog } from '../store/confirmStore'
import { inventoryApi, findItemByName, normalizeName, type InventoryItem } from '../api/inventory'
import { purchaseApi, type PurchaseOrder } from '../api/purchase'
import { toISODate } from '../lib/date'
import Sheet from '../components/ui/Sheet'
import Fab from '../components/ui/Fab'

type Tab = 'orders' | 'items' | 'received'

const TABS: [Tab, string][] = [
  ['orders', '발주'],
  ['items', '품목'],
  ['received', '입고 내역'],
]

const NO_SUPPLIER = '발주처 미지정'

// "2026-09-28" → "9/28"
const md = (iso: string) => {
  const [, m, d] = iso.split('-')
  return `${Number(m)}/${Number(d)}`
}

// 수량 + 단위 ("5kg", 단위 없으면 숫자만)
const qty = (n: number, unit: string | null) => `${Number.isInteger(n) ? n : n.toFixed(1)}${unit ?? ''}`

const byKo = (a: string, b: string) => a.localeCompare(b, 'ko')

// 발주처별로 묶기: 발주처 가나다순, 미지정은 맨 뒤
function groupBySupplier<T>(list: T[], supplierOf: (t: T) => string | null): [string, T[]][] {
  const map = new Map<string, T[]>()
  for (const t of list) {
    const key = supplierOf(t)?.trim() || NO_SUPPLIER
    const arr = map.get(key) ?? []
    arr.push(t)
    map.set(key, arr)
  }
  return [...map.entries()].sort(([a], [b]) =>
    a === NO_SUPPLIER ? 1 : b === NO_SUPPLIER ? -1 : byKo(a, b),
  )
}

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

export default function PurchasePage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const [tab, setTab] = useState<Tab>('orders')

  if (!storeId) return <p className="text-content-muted">매장을 먼저 선택하세요.</p>

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex rounded-lg border border-border p-1">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={[
              'flex-1 rounded-md py-1.5 text-sm font-medium transition-colors',
              tab === key ? 'bg-primary text-white' : 'text-content-muted hover:text-content',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && <OrdersTab storeId={storeId} />}
      {tab === 'items' && <ItemsTab storeId={storeId} />}
      {tab === 'received' && <ReceivedTab storeId={storeId} />}
    </div>
  )
}

// 발주 목록 조회 + 입고/입고취소/삭제 (발주 탭·입고 내역 탭 공용)
function useOrders(storeId: number) {
  const qc = useQueryClient()
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['purchase', storeId],
    queryFn: () => purchaseApi.list(storeId),
  })
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['purchase', storeId] })
    qc.invalidateQueries({ queryKey: ['forecast', storeId] })
  }
  // 입고는 오늘 날짜로 기록 (발주~입고 소요일 계산에 쓰임)
  const receiveM = useMutation({
    mutationFn: (id: number) => purchaseApi.receive(storeId, id, toISODate(new Date())),
    onSuccess: refresh,
  })
  const cancelM = useMutation({
    mutationFn: (id: number) => purchaseApi.cancelReceive(storeId, id),
    onSuccess: refresh,
  })
  const removeM = useMutation({
    mutationFn: (id: number) => purchaseApi.remove(storeId, id),
    onSuccess: refresh,
  })
  const remove = async (o: PurchaseOrder) => {
    const ok = await confirmDialog({
      message: `${o.inventoryItemName} 발주 기록을 삭제할까요?\n발주 추천 계산에서도 빠집니다.`,
      confirmText: '삭제',
      danger: true,
    })
    if (ok) removeM.mutate(o.id)
  }
  return { orders, isLoading, refresh, receive: receiveM.mutate, cancelReceive: cancelM.mutate, remove }
}

// 발주 한 줄. 상태별 액션 버튼은 action으로 받음
function OrderRow({ order: o, action, onDelete }: { order: PurchaseOrder; action: ReactNode; onDelete: () => void }) {
  return (
    <li className="rounded-lg border border-border bg-surface px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-sm text-content">{o.inventoryItemName}</span>
        <span className="shrink-0 text-sm text-content-muted">{qty(o.quantity, o.unit)}</span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-xs text-content-subtle">
        <span>발주 {md(o.orderedDate)}</span>
        {o.receivedDate && <span>입고 {md(o.receivedDate)}</span>}
        {o.leadTimeDays != null && <span>({o.leadTimeDays}일 소요)</span>}
        <div className="ml-auto flex items-center gap-2">
          {action}
          <button onClick={onDelete} className="text-content-subtle hover:text-danger" aria-label="발주 삭제">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      {o.memo && <p className="mt-1 text-xs text-content-muted">{o.memo}</p>}
    </li>
  )
}

// ================= 발주 탭: 추천 + 입고 대기 =================
function OrdersTab({ storeId }: { storeId: number }) {
  const today = toISODate(new Date())
  const { orders, isLoading, refresh, receive, remove } = useOrders(storeId)

  const { data: forecast = [] } = useQuery({
    queryKey: ['forecast', storeId],
    queryFn: () => purchaseApi.forecast(storeId),
  })
  // 발주 등록 시 품목 선택용 (품목 탭과 같은 키 → 캐시 공유)
  const { data: items = [] } = useQuery({
    queryKey: ['inventory', storeId],
    queryFn: () => inventoryApi.list(storeId),
  })

  // 입고 대기: 발주처별로 묶고, 묶음 안은 발주일 오래된 순 (오래 기다린 것부터)
  const pendingGroups = useMemo(() => {
    const pending = orders
      .filter((o) => o.status === 'ORDERED')
      .sort((a, b) => a.orderedDate.localeCompare(b.orderedDate) || byKo(a.inventoryItemName, b.inventoryItemName))
    return groupBySupplier(pending, (o) => o.supplier)
  }, [orders])

  const qc = useQueryClient()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [form, setForm] = useState({ itemName: '', quantity: '', orderedDate: today, memo: '' })
  // 입력명과 일치하는 품목이 없을 때: 기존 품목을 골라 별칭으로 연결하는 단계
  const [linking, setLinking] = useState(false)
  const [linkQuery, setLinkQuery] = useState('')
  const [linkTargetId, setLinkTargetId] = useState<number | null>(null)

  // 품목명 또는 별칭으로 일치하는 품목 (공백·대소문자 무시)
  const matched = findItemByName(items, form.itemName)

  // 발주 등록. alias가 있으면 먼저 그 품목에 별칭을 연결한 뒤 발주 (발주 이력이 한 품목에 모이도록)
  const createM = useMutation({
    mutationFn: async ({ itemId, alias }: { itemId: number; alias?: string }) => {
      if (alias) await inventoryApi.addAlias(storeId, itemId, alias)
      return purchaseApi.create(storeId, {
        inventoryItemId: itemId,
        quantity: Number(form.quantity),
        orderedDate: form.orderedDate,
        memo: form.memo.trim() || null,
      })
    },
    onSuccess: () => {
      refresh()
      qc.invalidateQueries({ queryKey: ['inventory', storeId] }) // 별칭이 추가됐을 수 있음
      setSheetOpen(false)
    },
  })

  const openCreate = (itemName = '') => {
    setForm({ itemName, quantity: '', orderedDate: today, memo: '' })
    setLinking(false)
    setSheetOpen(true)
  }

  // 등록: 일치하면 바로 발주, 없으면 별칭 연결 단계로 (새 품목은 만들지 않음 - 품목 탭에서 직접)
  const submit = () => {
    if (matched) {
      createM.mutate({ itemId: matched.id })
    } else {
      setLinkQuery('')
      setLinkTargetId(null)
      setLinking(true)
    }
  }

  // 자동완성 후보: 품목명 + 별칭 (가나다순)
  const nameOptions = useMemo(
    () =>
      items
        .flatMap((i) => [
          { value: i.name, hint: [i.supplier, i.unit].filter(Boolean).join(' · ') },
          ...i.aliases.map((a) => ({ value: a.alias, hint: `→ ${i.name}` })),
        ])
        .sort((a, b) => byKo(a.value, b.value)),
    [items],
  )
  // 연결 단계에서 고를 품목 (검색어로 필터, 가나다순)
  const linkCandidates = useMemo(() => {
    const q = normalizeName(linkQuery)
    return [...items]
      .filter((i) => !q || normalizeName(i.name).includes(q))
      .sort((a, b) => byKo(a.name, b.name))
  }, [items, linkQuery])

  const canSubmit = form.itemName.trim() && Number(form.quantity) > 0 && form.orderedDate && !createM.isPending

  return (
    <div className="space-y-5">
      {/* 발주 추천 (이력 2건 이상 품목) */}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">발주 추천</h3>
        {forecast.length === 0 ? (
          <p className="text-sm text-content-subtle">품목별 발주 이력이 2건 이상 쌓이면 다음 발주 시점을 알려드립니다.</p>
        ) : (
          <ul className="space-y-1.5">
            {forecast.map((f) => {
              const due = f.nextExpectedDate <= today // 예상일이 지났거나 오늘
              return (
                <li
                  key={f.inventoryItemId}
                  className={[
                    'flex items-center gap-3 rounded-lg border px-3 py-2',
                    due ? 'border-warning/40 bg-warning/10' : 'border-border bg-surface',
                  ].join(' ')}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-content">{f.itemName}</p>
                    <p className="text-xs text-content-muted">
                      평균 {f.avgIntervalDays}일마다 · 평균 {qty(f.avgQuantity, f.unit)}
                    </p>
                  </div>
                  <span className={`shrink-0 text-xs font-medium ${due ? 'text-warning' : 'text-content-muted'}`}>
                    {due ? '발주할 때' : `${md(f.nextExpectedDate)} 예상`}
                  </span>
                  <button
                    onClick={() => openCreate(f.itemName)}
                    className="shrink-0 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                  >
                    발주
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* 입고 대기 (발주처별) */}
      <section>
        <h3 className="mb-2 text-sm font-semibold text-content">입고 대기</h3>
        {isLoading ? (
          <p className="text-sm text-content-muted">불러오는 중...</p>
        ) : pendingGroups.length === 0 ? (
          <p className="text-sm text-content-subtle">입고를 기다리는 발주가 없습니다.</p>
        ) : (
          <div className="space-y-4">
            {pendingGroups.map(([supplier, list]) => (
              <div key={supplier}>
                <p className="mb-1.5 text-xs font-medium text-content-muted">
                  {supplier} {list.length}
                </p>
                <ul className="space-y-1.5">
                  {list.map((o) => (
                    <OrderRow
                      key={o.id}
                      order={o}
                      onDelete={() => remove(o)}
                      action={
                        <button
                          onClick={() => receive(o.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-success/20 px-2 py-1 text-xs font-medium text-success hover:bg-success/30"
                        >
                          <PackageCheck size={13} /> 입고
                        </button>
                      }
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <Fab onClick={() => openCreate()} label="발주 등록" />

      {sheetOpen && (
        <Sheet title={linking ? '품목 연결' : '발주 등록'} onClose={() => setSheetOpen(false)}>
          {linking ? (
            // 일치 품목 없음 → 기존 품목을 골라 입력명을 별칭으로 연결 (새 품목은 만들지 않음)
            <div>
              <p className="mb-3 text-sm text-content-muted">
                <span className="text-content">'{form.itemName.trim()}'</span>과 일치하는 품목이 없습니다. 어떤
                품목인지 고르면 이 이름이 그 품목의 별칭으로 연결됩니다.
              </p>
              <input
                value={linkQuery}
                onChange={(e) => setLinkQuery(e.target.value)}
                className={inputClass}
                placeholder="품목 검색"
              />
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                {linkCandidates.length === 0 ? (
                  <li className="px-2 py-1.5 text-sm text-content-subtle">검색된 품목이 없습니다.</li>
                ) : (
                  linkCandidates.map((i) => (
                    <li key={i.id}>
                      <button
                        onClick={() => setLinkTargetId(i.id)}
                        className={[
                          'w-full rounded-md px-2 py-1.5 text-left text-sm',
                          linkTargetId === i.id
                            ? 'bg-primary/20 text-content'
                            : 'text-content-muted hover:bg-surface-2',
                        ].join(' ')}
                      >
                        {i.name}
                        {i.supplier && <span className="ml-1 text-xs text-content-subtle">{i.supplier}</span>}
                      </button>
                    </li>
                  ))
                )}
              </ul>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setLinking(false)}
                  className="flex-1 rounded-lg border border-border py-2 text-sm text-content-muted hover:text-content"
                >
                  이름 다시 입력
                </button>
                <button
                  onClick={() =>
                    linkTargetId && createM.mutate({ itemId: linkTargetId, alias: form.itemName.trim() })
                  }
                  disabled={!linkTargetId || createM.isPending}
                  className="flex-1 rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
                >
                  연결하고 발주
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm text-content-muted">품목</label>
                  <input
                    list="order-item-options"
                    value={form.itemName}
                    onChange={(e) => setForm((f) => ({ ...f, itemName: e.target.value }))}
                    className={inputClass}
                    placeholder="품목명 입력 (자동완성)"
                  />
                  <datalist id="order-item-options">
                    {nameOptions.map((o) => (
                      <option key={`${o.value}-${o.hint}`} value={o.value}>
                        {o.hint}
                      </option>
                    ))}
                  </datalist>
                  {/* 별칭으로 매칭됐으면 실제 품목명을 보여줌 */}
                  {matched && normalizeName(matched.name) !== normalizeName(form.itemName) && (
                    <p className="mt-1 text-xs text-accent">'{matched.name}' 품목으로 발주됩니다.</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <label className="mb-1 block text-sm text-content-muted">
                      발주량{matched?.unit && <span className="text-content-subtle"> ({matched.unit})</span>}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.quantity}
                      onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-sm text-content-muted">발주일</label>
                    <input
                      type="date"
                      value={form.orderedDate}
                      onChange={(e) => setForm((f) => ({ ...f, orderedDate: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                </div>
                <textarea
                  value={form.memo}
                  onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
                  placeholder="메모 (선택)"
                  rows={2}
                  className={`resize-none ${inputClass}`}
                />
              </div>
              <button
                onClick={submit}
                disabled={!canSubmit}
                className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
              >
                등록하기
              </button>
            </>
          )}
        </Sheet>
      )}
    </div>
  )
}

// ================= 입고 내역 탭: 기준일 최신순 + 월별 구분 =================
function ReceivedTab({ storeId }: { storeId: number }) {
  const { orders, isLoading, cancelReceive, remove } = useOrders(storeId)
  const [sortBy, setSortBy] = useState<'received' | 'ordered'>('received')

  // 선택한 기준일 최신순 → 일별로 묶기
  const days = useMemo(() => {
    const dateOf = (o: PurchaseOrder) => (sortBy === 'received' ? o.receivedDate! : o.orderedDate)
    const received = orders
      .filter((o) => o.status === 'RECEIVED' && o.receivedDate)
      .sort((a, b) => dateOf(b).localeCompare(dateOf(a)) || byKo(a.inventoryItemName, b.inventoryItemName))
    const map = new Map<string, PurchaseOrder[]>()
    for (const o of received) {
      const key = dateOf(o) // "2026-09-28"
      const arr = map.get(key) ?? []
      arr.push(o)
      map.set(key, arr)
    }
    return [...map.entries()] // 이미 최신순으로 들어감
  }, [orders, sortBy])

  // 구분선 라벨: "오늘 · 10/2 (금)", "어제 · 10/1 (목)", "9/28 (월)", 올해가 아니면 "2025. 12/30 (화)"
  const today = new Date()
  const todayISO = toISODate(today)
  const yesterdayISO = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))
  const dayLabel = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(y, m - 1, d).getDay()]
    const md = `${m}/${d} (${wd})`
    if (iso === todayISO) return `오늘 · ${md}`
    if (iso === yesterdayISO) return `어제 · ${md}`
    return y === today.getFullYear() ? md : `${y}. ${md}`
  }

  return (
    <div>
      {/* 정렬 기준 */}
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs text-content-muted">정렬 기준</span>
        {(
          [
            ['received', '입고일'],
            ['ordered', '발주일'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSortBy(key)}
            className={[
              'rounded-lg border px-3 py-1 text-xs transition-colors',
              sortBy === key
                ? 'border-primary bg-primary text-white'
                : 'border-border text-content-muted hover:text-content',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-content-muted">불러오는 중...</p>
      ) : days.length === 0 ? (
        <p className="text-sm text-content-subtle">입고된 발주가 없습니다.</p>
      ) : (
        <div className="space-y-4">
          {days.map(([date, list]) => (
            <div key={date}>
              <p className="mb-1.5 border-b border-border pb-1 text-xs font-medium text-content-muted">
                {dayLabel(date)} · {list.length}건
              </p>
              <ul className="space-y-1.5">
                {list.map((o) => (
                  <OrderRow
                    key={o.id}
                    order={o}
                    onDelete={() => remove(o)}
                    action={
                      <button
                        onClick={() => cancelReceive(o.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                      >
                        <Undo2 size={13} /> 입고 취소
                      </button>
                    }
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ================= 품목 탭: 발주처별 · 가나다순 =================
const EMPTY_ITEM = { name: '', category: '', supplier: '', unit: '', memo: '' }

function ItemsTab({ storeId }: { storeId: number }) {
  const qc = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['inventory', storeId],
    queryFn: () => inventoryApi.list(storeId),
  })

  // 발주처 필터(null = 전체) + 검색어 (품목명·별칭 대상)
  const [supplierFilter, setSupplierFilter] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = normalizeName(query)
    return items.filter((i) => {
      const supplier = i.supplier?.trim() || NO_SUPPLIER
      if (supplierFilter && supplier !== supplierFilter) return false
      if (!q) return true
      return normalizeName(i.name).includes(q) || i.aliases.some((a) => normalizeName(a.alias).includes(q))
    })
  }, [items, supplierFilter, query])

  // 발주처별 묶음(발주처 가나다, 미지정 맨 뒤) + 묶음 안 품목 가나다
  const groups = useMemo(
    () =>
      groupBySupplier(filtered, (i) => i.supplier).map(
        ([s, list]) => [s, [...list].sort((a, b) => byKo(a.name, b.name))] as [string, InventoryItem[]],
      ),
    [filtered],
  )
  // 필터 버튼 후보: 발주처 가나다 + (발주처 없는 품목이 있으면) 미지정
  const filterChips = useMemo(
    () => groupBySupplier(items, (i) => i.supplier).map(([s]) => s),
    [items],
  )
  // 발주처 자동완성 후보 (오타로 같은 발주처가 갈라지는 것 방지)
  const suppliers = useMemo(
    () => [...new Set(items.map((i) => i.supplier?.trim()).filter((s): s is string => !!s))].sort(byKo),
    [items],
  )

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['inventory', storeId] })
    qc.invalidateQueries({ queryKey: ['purchase', storeId] }) // 품목명·발주처·단위 변경이 발주 내역에도 보이도록
    qc.invalidateQueries({ queryKey: ['forecast', storeId] })
  }

  // 추가/수정 시트: 추가는 여러 개 한 번에·하나씩 자세히 중 선택, 수정은 상세 폼
  const [sheet, setSheet] = useState<{ edit: InventoryItem | null } | null>(null)
  const [mode, setMode] = useState<'bulk' | 'detail'>('bulk')
  const [rawText, setRawText] = useState('')
  const [form, setForm] = useState(EMPTY_ITEM)

  const toInput = () => ({
    name: form.name.trim(),
    category: form.category.trim() || null,
    supplier: form.supplier.trim() || null,
    unit: form.unit.trim() || null,
    memo: form.memo.trim() || null,
  })

  const saveM = useMutation({
    mutationFn: async () => {
      if (sheet?.edit) return inventoryApi.update(storeId, sheet.edit.id, toInput())
      if (mode === 'bulk') return inventoryApi.createBulk(storeId, rawText)
      return inventoryApi.create(storeId, toInput())
    },
    onSuccess: () => {
      refresh()
      setSheet(null)
    },
  })
  const removeM = useMutation({
    mutationFn: (id: number) => inventoryApi.remove(storeId, id),
    onSuccess: refresh,
  })
  const removeAliasM = useMutation({
    mutationFn: ({ itemId, aliasId }: { itemId: number; aliasId: number }) =>
      inventoryApi.removeAlias(storeId, itemId, aliasId),
    onSuccess: refresh,
  })

  // 수정 화면에서 별칭 직접 등록 (다른 품목 이름·별칭과 겹치면 서버가 ALIAS_CONFLICT로 거절)
  const [newAlias, setNewAlias] = useState('')
  const addAliasM = useMutation({
    mutationFn: ({ itemId, alias }: { itemId: number; alias: string }) =>
      inventoryApi.addAlias(storeId, itemId, alias),
    onSuccess: () => {
      setNewAlias('')
      refresh()
    },
  })

  const openAdd = () => {
    setMode('bulk')
    setRawText('')
    setForm(EMPTY_ITEM)
    setSheet({ edit: null })
  }
  const openEdit = (i: InventoryItem) => {
    setForm({
      name: i.name,
      category: i.category ?? '',
      supplier: i.supplier ?? '',
      unit: i.unit ?? '',
      memo: i.memo ?? '',
    })
    setNewAlias('')
    setSheet({ edit: i })
  }

  const isBulk = !sheet?.edit && mode === 'bulk'
  const canSave = isBulk ? rawText.trim().length > 0 : form.name.trim().length > 0
  // 수정 중인 품목의 최신 상태 (별칭 해제 후 목록 갱신이 바로 보이도록 items에서 다시 찾음)
  const editing = sheet?.edit ? items.find((i) => i.id === sheet.edit!.id) : undefined

  const chipClass = (active: boolean) =>
    [
      'shrink-0 rounded-lg border px-3 py-1 text-xs transition-colors',
      active ? 'border-primary bg-primary text-white' : 'border-border text-content-muted hover:text-content',
    ].join(' ')

  return (
    <div>
      {/* 검색 + 발주처 필터 */}
      {items.length > 0 && (
        <div className="mb-3 space-y-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={inputClass}
            placeholder="품목·별칭 검색"
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setSupplierFilter(null)} className={chipClass(supplierFilter === null)}>
              전체
            </button>
            {filterChips.map((s) => (
              <button key={s} onClick={() => setSupplierFilter(s)} className={chipClass(supplierFilter === s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-content-muted">불러오는 중...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-content-subtle">등록된 품목이 없습니다. + 버튼으로 발주할 품목을 추가하세요.</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-content-subtle">조건에 맞는 품목이 없습니다.</p>
      ) : (
        <div className="space-y-4">
          {groups.map(([supplier, list]) => (
            <div key={supplier}>
              <p className="mb-1.5 text-xs font-medium text-content-muted">
                {supplier} {list.length}
              </p>
              <ul className="space-y-1.5">
                {list.map((i) => {
                  const meta = [i.category, i.unit, i.memo].filter(Boolean).join(' · ')
                  return (
                    <li
                      key={i.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-content">{i.name}</p>
                        {meta && <p className="truncate text-xs text-content-muted">{meta}</p>}
                        {i.aliases.length > 0 && (
                          <p className="truncate text-xs text-accent">
                            별칭 {i.aliases.map((a) => a.alias).join(', ')}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => openEdit(i)}
                        className="shrink-0 text-content-subtle hover:text-content"
                        aria-label="품목 수정"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await confirmDialog({
                            message: `'${i.name}' 품목을 삭제할까요?\n발주 이력이 있는 품목은 삭제할 수 없습니다.`,
                            confirmText: '삭제',
                            danger: true,
                          })
                          if (ok) removeM.mutate(i.id)
                        }}
                        className="shrink-0 text-content-subtle hover:text-danger"
                        aria-label="품목 삭제"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      <Fab onClick={openAdd} label="품목 추가" />

      {sheet && (
        <Sheet title={sheet.edit ? '품목 수정' : '품목 추가'} onClose={() => setSheet(null)}>
          {!sheet.edit && (
            <div className="mb-3 flex rounded-lg border border-border p-1">
              {(
                [
                  ['bulk', '여러 개 한 번에'],
                  ['detail', '하나씩 자세히'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  className={[
                    'flex-1 rounded-md py-1.5 text-sm transition-colors',
                    mode === key ? 'bg-primary text-white' : 'text-content-muted hover:text-content',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {isBulk ? (
            <div>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={'쉼표나 줄바꿈으로 구분\n예: 우유, 원두\n설탕, 컵'}
                rows={5}
                className={`resize-none ${inputClass}`}
              />
              <p className="mt-1 text-xs text-content-subtle">발주처·단위는 나중에 수정으로 채울 수 있습니다.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-content-muted">이름</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">발주처 (선택)</label>
                <input
                  list="supplier-options"
                  value={form.supplier}
                  onChange={(e) => setForm((f) => ({ ...f, supplier: e.target.value }))}
                  className={inputClass}
                  placeholder="기존 발주처는 자동완성됩니다"
                />
                <datalist id="supplier-options">
                  {suppliers.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-content-muted">단위</label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    className={inputClass}
                    placeholder="kg / 개 / 박스"
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block text-sm text-content-muted">분류</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className={inputClass}
                    placeholder="원재료 / 부자재"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm text-content-muted">메모</label>
                <input
                  value={form.memo}
                  onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
                  className={inputClass}
                />
              </div>

              {/* 수정 시: 별칭 등록 + 연결된 별칭 (잘못 연결했으면 해제) */}
              {editing && (
                <div>
                  <label className="mb-1 block text-sm text-content-muted">별칭</label>
                  <div className="flex gap-2">
                    <input
                      value={newAlias}
                      onChange={(e) => setNewAlias(e.target.value)}
                      onKeyDown={(e) => {
                        // 한글 조합 중 Enter는 무시 (조합 확정 Enter로 두 번 등록되는 것 방지)
                        if (e.key === 'Enter' && !e.nativeEvent.isComposing && newAlias.trim())
                          addAliasM.mutate({ itemId: editing.id, alias: newAlias.trim() })
                      }}
                      className={inputClass}
                      placeholder="발주할 때 부르는 다른 이름"
                    />
                    <button
                      onClick={() => addAliasM.mutate({ itemId: editing.id, alias: newAlias.trim() })}
                      disabled={!newAlias.trim() || addAliasM.isPending}
                      className="shrink-0 rounded-lg border border-border px-3 text-sm text-content-muted hover:text-content disabled:opacity-40"
                    >
                      추가
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {editing.aliases.length === 0 && (
                      <span className="text-xs text-content-subtle">연결된 별칭이 없습니다.</span>
                    )}
                    {editing.aliases.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-xs text-content"
                      >
                        {a.alias}
                        <button
                          onClick={() => removeAliasM.mutate({ itemId: editing.id, aliasId: a.id })}
                          className="text-content-subtle hover:text-danger"
                          aria-label="별칭 해제"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => saveM.mutate()}
            disabled={!canSave || saveM.isPending}
            className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            {sheet.edit ? '저장하기' : '추가하기'}
          </button>
        </Sheet>
      )}
    </div>
  )
}

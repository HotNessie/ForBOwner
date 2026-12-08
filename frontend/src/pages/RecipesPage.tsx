import { useMemo, useState, type ReactNode } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, Pencil, Trash2, Share2, Copy, Download } from 'lucide-react'
import { useStoreStore } from '../store/storeStore'
import { confirmDialog } from '../store/confirmStore'
import { useAuthStore } from '../store/authStore'
import { recipeApi, type Recipe, type RecipeType } from '../api/recipes'
import { toast } from '../store/toastStore'
import Fab from '../components/ui/Fab'
import Sheet from '../components/ui/Sheet'

const TYPES: [RecipeType, string][] = [
  ['RECIPE', '레시피'],
  ['MANUAL', '메뉴얼'],
]
const NO_CATEGORY = '미분류'

const byKo = (a: string, b: string) => a.localeCompare(b, 'ko')

const inputClass =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-content placeholder:text-content-subtle focus:border-primary focus:outline-none'

// "2026-10-07T14:30:00" → "10/7 14:30"
const fmtDateTime = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export default function RecipesPage() {
  const storeId = useStoreStore((s) => s.currentStoreId)
  const isOwner = useAuthStore((s) => s.user?.role) === 'OWNER'
  const qc = useQueryClient()

  const [type, setType] = useState<RecipeType>('RECIPE')
  const [query, setQuery] = useState('')
  const [viewingId, setViewingId] = useState<number | null>(null) // 상세 보기
  const [editor, setEditor] = useState<{ edit: Recipe | null } | null>(null) // 작성·수정
  const [form, setForm] = useState({ title: '', category: '', content: '', type: 'RECIPE' as RecipeType })
  const [importOpen, setImportOpen] = useState(false)
  const [importCode, setImportCode] = useState('')

  const { data: recipes = [], isLoading } = useQuery({
    queryKey: ['recipes', storeId],
    queryFn: () => recipeApi.list(storeId!),
    enabled: !!storeId,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: ['recipes', storeId] })

  // 현재 탭 + 검색어(제목·카테고리) → 카테고리별 묶음(가나다, 미분류 맨 뒤), 묶음 안 제목 가나다
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = recipes.filter(
      (r) =>
        r.type === type &&
        (!q || r.title.toLowerCase().includes(q) || (r.category ?? '').toLowerCase().includes(q)),
    )
    const map = new Map<string, Recipe[]>()
    for (const r of filtered) {
      const key = r.category?.trim() || NO_CATEGORY
      map.set(key, [...(map.get(key) ?? []), r])
    }
    return [...map.entries()]
      .sort(([a], [b]) => (a === NO_CATEGORY ? 1 : b === NO_CATEGORY ? -1 : byKo(a, b)))
      .map(([c, list]) => [c, [...list].sort((a, b) => byKo(a.title, b.title))] as [string, Recipe[]])
  }, [recipes, type, query])

  // 카테고리 자동완성 후보 (같은 종류 안에서)
  const categories = useMemo(
    () =>
      [...new Set(recipes.filter((r) => r.type === form.type).map((r) => r.category?.trim()).filter(Boolean))]
        .sort((a, b) => byKo(a!, b!)) as string[],
    [recipes, form.type],
  )

  // 상세 보기 대상은 목록에서 다시 찾음 (수정·공유 후 최신 값이 바로 보이도록)
  const viewing = recipes.find((r) => r.id === viewingId)

  const saveM = useMutation({
    mutationFn: () => {
      const input = {
        title: form.title.trim(),
        content: form.content,
        category: form.category.trim() || null,
        type: form.type,
      }
      return editor?.edit ? recipeApi.update(storeId!, editor.edit.id, input) : recipeApi.create(storeId!, input)
    },
    onSuccess: (saved) => {
      refresh()
      setEditor(null)
      setType(saved.type) // 저장한 문서의 탭으로 이동
      setViewingId(saved.id) // 저장한 문서를 바로 보여줌
    },
  })
  const removeM = useMutation({
    mutationFn: (id: number) => recipeApi.remove(storeId!, id),
    onSuccess: () => {
      refresh()
      setViewingId(null)
    },
  })
  const shareM = useMutation({
    mutationFn: (id: number) => recipeApi.share(storeId!, id),
    onSuccess: refresh,
  })
  const importM = useMutation({
    mutationFn: () => recipeApi.importByCode(storeId!, importCode.trim()),
    onSuccess: (imported) => {
      refresh()
      setImportOpen(false)
      setType(imported.type)
      setViewingId(imported.id)
    },
  })

  if (!storeId) return <p className="text-content-muted">매장을 먼저 선택하세요.</p>

  const openCreate = () => {
    setForm({ title: '', category: '', content: '', type })
    setEditor({ edit: null })
  }
  const openEdit = (r: Recipe) => {
    setForm({ title: r.title, category: r.category ?? '', content: r.content, type: r.type })
    setEditor({ edit: r })
  }

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      toast('공유 코드를 복사했습니다.', 'success')
    } catch {
      toast(`복사하지 못했습니다. 코드를 직접 적어 주세요: ${code}`) // 클립보드 권한이 없을 때
    }
  }

  const shareValid = (r: Recipe) =>
    !!r.shareCode && !!r.shareCodeExpiresAt && new Date(r.shareCodeExpiresAt) > new Date()

  const canSave = form.title.trim() && form.content.trim() && !saveM.isPending

  return (
    <div className="mx-auto max-w-2xl">
      {/* 종류 탭 */}
      <div className="mb-3 flex rounded-lg border border-border p-1">
        {TYPES.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setType(key)}
            className={[
              'flex-1 rounded-md py-1.5 text-sm font-medium transition-colors',
              type === key ? 'bg-primary text-white' : 'text-content-muted hover:text-content',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 검색 + (사장) 공유 코드로 가져오기 */}
      <div className="mb-4 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={inputClass}
          placeholder="제목·카테고리 검색"
        />
        {isOwner && (
          <button
            onClick={() => {
              setImportCode('')
              setImportOpen(true)
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 text-sm text-content-muted hover:text-content"
          >
            <Download size={15} /> 가져오기
          </button>
        )}
      </div>

      {/* 목록 */}
      {isLoading ? (
        <p className="text-sm text-content-muted">불러오는 중...</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-content-subtle">
          {query ? '검색된 문서가 없습니다.' : `등록된 ${type === 'RECIPE' ? '레시피' : '메뉴얼'}가 없습니다.`}
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map(([category, list]) => (
            <div key={category}>
              <p className="mb-1.5 border-b border-border pb-1 text-xs font-medium text-content-muted">
                {category} · {list.length}
              </p>
              <ul className="space-y-1.5">
                {list.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={() => setViewingId(r.id)}
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-left hover:bg-surface-2"
                    >
                      <p className="truncate text-sm text-content">{r.title}</p>
                      {/* 본문 첫 줄 미리보기 */}
                      <p className="truncate text-xs text-content-muted">{r.content.split('\n')[0]}</p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      <Fab onClick={openCreate} label="문서 작성" />

      {/* 상세 보기 (전체 화면) */}
      {viewing && (
        <FullScreen
          onBack={() => setViewingId(null)}
          right={
            <>
              <IconButton onClick={() => openEdit(viewing)} label="수정">
                <Pencil size={18} />
              </IconButton>
              {isOwner && (
                <IconButton
                  onClick={async () => {
                    const ok = await confirmDialog({
                      message: `'${viewing.title}'을(를) 삭제할까요?`,
                      confirmText: '삭제',
                      danger: true,
                    })
                    if (ok) removeM.mutate(viewing.id)
                  }}
                  label="삭제"
                  danger
                >
                  <Trash2 size={18} />
                </IconButton>
              )}
            </>
          }
        >
          {viewing.category && <p className="mb-1 text-xs text-accent">{viewing.category}</p>}
          <h2 className="mb-1 text-xl font-semibold text-content">{viewing.title}</h2>
          <p className="mb-4 text-xs text-content-subtle">수정 {fmtDateTime(viewing.updatedAt)}</p>

          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-content">{viewing.content}</p>

          {/* 기존 이미지 URL이 있으면 표시만 (업로드는 아직 없음) */}
          {viewing.imageUrls.length > 0 && (
            <div className="mt-4 space-y-2">
              {viewing.imageUrls.map((url) => (
                <img key={url} src={url} alt="" className="w-full rounded-lg border border-border" />
              ))}
            </div>
          )}

          {/* 사장: 다른 매장에 공유 */}
          {isOwner && (
            <div className="mt-6 rounded-lg border border-border bg-surface p-3">
              <p className="mb-2 text-sm font-medium text-content">다른 매장에 공유</p>
              {shareValid(viewing) ? (
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-surface-2 px-2 py-1 font-mono text-sm tracking-wider text-content">
                    {viewing.shareCode}
                  </span>
                  <button
                    onClick={() => copyCode(viewing.shareCode!)}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-content-muted hover:text-content"
                  >
                    <Copy size={13} /> 복사
                  </button>
                  <span className="ml-auto text-xs text-content-subtle">
                    {fmtDateTime(viewing.shareCodeExpiresAt!)}까지
                  </span>
                </div>
              ) : (
                <button
                  onClick={() => shareM.mutate(viewing.id)}
                  disabled={shareM.isPending}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs text-content-muted hover:text-content disabled:opacity-40"
                >
                  <Share2 size={13} /> 공유 코드 발급 (3일 유효)
                </button>
              )}
            </div>
          )}
        </FullScreen>
      )}

      {/* 작성·수정 (전체 화면) */}
      {editor && (
        <FullScreen
          onBack={() => setEditor(null)}
          right={
            <button
              onClick={() => saveM.mutate()}
              disabled={!canSave}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
            >
              저장
            </button>
          }
        >
          <div className="flex h-full flex-col gap-3">
            <div className="flex rounded-lg border border-border p-1">
              {TYPES.map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setForm((f) => ({ ...f, type: key }))}
                  className={[
                    'flex-1 rounded-md py-1.5 text-sm transition-colors',
                    form.type === key ? 'bg-primary text-white' : 'text-content-muted hover:text-content',
                  ].join(' ')}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className={inputClass}
              placeholder="제목"
            />
            <input
              list="recipe-category-options"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className={inputClass}
              placeholder={form.type === 'RECIPE' ? '카테고리 (예: 커피, 디저트)' : '카테고리 (예: 오픈, 마감, 청소)'}
            />
            <datalist id="recipe-category-options">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <textarea
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className={`min-h-64 flex-1 resize-none ${inputClass}`}
              placeholder="내용"
            />
          </div>
        </FullScreen>
      )}

      {/* (사장) 공유 코드로 가져오기 */}
      {importOpen && (
        <Sheet title="공유 코드로 가져오기" onClose={() => setImportOpen(false)}>
          <p className="mb-2 text-xs text-content-muted">
            다른 매장에서 받은 코드를 입력하면 그 문서가 이 매장으로 복사됩니다.
          </p>
          <input
            value={importCode}
            onChange={(e) => setImportCode(e.target.value)}
            className={`font-mono tracking-wider ${inputClass}`}
            placeholder="공유 코드"
          />
          <button
            onClick={() => importM.mutate()}
            disabled={!importCode.trim() || importM.isPending}
            className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-40"
          >
            가져오기
          </button>
        </Sheet>
      )}
    </div>
  )
}

// 전체 화면 오버레이: 상단 바(뒤로 + 오른쪽 액션) + 스크롤 본문
function FullScreen({ onBack, right, children }: { onBack: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-bg">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <button onClick={onBack} className="inline-flex items-center gap-1 text-content-muted hover:text-content">
          <ChevronLeft size={22} />
          <span className="text-sm">뒤로</span>
        </button>
        <div className="flex items-center gap-1">{right}</div>
      </div>
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto p-4">{children}</div>
    </div>
  )
}

function IconButton({
  onClick,
  label,
  danger,
  children,
}: {
  onClick: () => void
  label: string
  danger?: boolean
  children: ReactNode
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`rounded-lg p-2 text-content-muted hover:bg-surface-2 ${danger ? 'hover:text-danger' : 'hover:text-content'}`}
    >
      {children}
    </button>
  )
}

# PrepList (준비 리스트)

`/api/stores/{storeId}/preplists` — 근무 중 업무 체크리스트 (구 Todo)

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores/{storeId}/preplists?completed=` | PrepList 목록 (완료 여부 필터) |
| POST | `/api/stores/{storeId}/preplists` | PrepList 등록 |
| PUT | `/api/stores/{storeId}/preplists/{prepListId}` | PrepList 수정 |
| PATCH | `/api/stores/{storeId}/preplists/{prepListId}/toggle` | 완료/미완료 토글 |
| DELETE | `/api/stores/{storeId}/preplists/{prepListId}` | PrepList 삭제 |

---

## 조회 파라미터
- `completed`: `true`/`false` (선택) — 없으면 전체
- 정렬: 우선순위(HIGH→LOW) → 최신순

## 요청 본문 (등록 / 수정 공통)
```json
{
  "title": "냉장고 온도 체크",     // 필수
  "dueDate": "2026-07-10",        // 선택
  "priority": "HIGH",             // HIGH | MEDIUM | LOW (기본 MEDIUM)
  "assignedToEmployeeId": 1       // 선택 (없으면 매장 공통 PrepList)
}
```

## 응답 형태
```json
{
  "id": 1,
  "title": "냉장고 온도 체크",
  "completed": false,
  "completedAt": null,           // 완료 시각 (미완료면 null)
  "completedByUserId": null,     // 완료한 사람 계정 ID
  "completedByName": null,       // 완료한 사람 이름
  "dueDate": "2026-07-10",
  "priority": "HIGH",
  "assignedToEmployeeId": 1,
  "assignedToEmployeeName": "김알바",
  "createdAt": "2026-07-13T10:00:00"
}
```

## 완료 토글 `PATCH .../toggle`
요청 본문 없이 호출하면 `completed` 값이 반전됩니다. 수정된 PrepList 객체를 반환합니다.

- **완료 보관 정책**: 완료해도 삭제하지 않고 DB에 남깁니다. 완료 시 `completedAt`(완료 시각)과 `completedBy`(완료한 사람)가 기록되고, 미완료로 되돌리면 둘 다 비워집니다.
- 목록에서 완료 항목을 숨기려면 `?completed=false`로 조회하세요.
- 항목 자체를 없앨 때만 `DELETE`를 사용합니다.

> **예정 (Phase 3)**: 재고(Inventory) 연동 시, 재고 품목과 연결된 PrepList를 완료 처리하면 해당 재고가 자동 차감됩니다. 이때 완료 이력(`completedAt`)이 소모량 데이터가 됩니다.

**에러**
- `404 Not Found` — 존재하지 않는 매장/알바생/PrepList 또는 접근 권한 없음

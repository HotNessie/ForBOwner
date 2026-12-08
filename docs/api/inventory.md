# 재고 (Inventory)

`/api/stores/{storeId}/inventory` — 매장 재고 품목 관리

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

두 가지 등록 방식이 있습니다:
- **간편(SIMPLE)**: 이름만 텍스트 뭉텅이로 여러 개 한 번에
- **상세(DETAIL)**: 발주처·단위·수량 등 세부 정보를 넣고 하나씩

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/inventory` | 재고 목록 (이름 순) |
| POST | `/inventory` | 상세 단건 등록 (DETAIL) |
| POST | `/inventory/bulk` | 간편 일괄 등록 (SIMPLE) |
| PUT | `/inventory/{itemId}` | 수정 (세부 정보를 채우면 상세로 승격) |
| DELETE | `/inventory/{itemId}` | 삭제 |

---

## 간편 일괄 등록 `POST /inventory/bulk`
```json
{ "rawText": "우유, 원두\n설탕, 컵" }
```
- `rawText`를 **쉼표 또는 줄바꿈**으로 분리해 품목마다 한 건씩 생성 (mode=SIMPLE, 이름만).
- 위 예시는 우유·원두·설탕·컵 4건 생성.

## 상세 단건 등록 `POST /inventory`
```json
{
  "name": "에티오피아 원두",  // 필수
  "category": "원재료",       // 선택
  "supplier": "커피상사",     // 발주처, 선택
  "unit": "kg",              // 단위, 선택
  "quantity": 5.5,           // 수량, 0 이상
  "memo": "싱글오리진"        // 선택
}
```

## 응답 형태
```json
{
  "id": 5,
  "name": "에티오피아 원두",
  "mode": "DETAIL",          // SIMPLE | DETAIL
  "category": "원재료",
  "supplier": "커피상사",
  "unit": "kg",
  "quantity": 5.5,
  "memo": "싱글오리진"
}
```
- SIMPLE 품목은 `category`/`supplier`/`unit`/`quantity`/`memo`가 모두 null입니다.

> **예정 (Phase 3)**: PrepList 완료 시 연결된 재고가 자동 차감됩니다. 발주 예측(Phase 5)의 소모량 데이터로도 활용됩니다.

**에러**
- `400 Bad Request` — 간편 등록 시 유효한 품목이 하나도 없음
- `404 Not Found` — 존재하지 않는 매장/품목 또는 접근 권한 없음

# 발주 이력 (Purchase Order)

`/api/stores/{storeId}/purchase-orders` — 발주 이력 관리 (발주 예측의 원천 데이터)

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

단순 "발주 필요 메모"가 아니라 **예측용 시계열 데이터**입니다. 같은 재고 품목의 발주가 시간순으로 쌓여 소모 주기·양·리드타임 분석의 근거가 됩니다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/purchase-orders?status=` | 발주 이력 목록 (발주일 최신순) |
| GET | `/purchase-orders/forecast` | **발주 예측** (권장 발주일 빠른 순) |
| POST | `/purchase-orders` | 발주 등록 |
| PUT | `/purchase-orders/{orderId}` | 발주 수정 |
| PATCH | `/purchase-orders/{orderId}/receive` | 입고 처리 (입고일 기록) |
| PATCH | `/purchase-orders/{orderId}/cancel-receive` | 입고 취소 |
| DELETE | `/purchase-orders/{orderId}` | 발주 삭제 |

---

## 조회 파라미터
- `status`: `ORDERED`(발주함) / `RECEIVED`(입고됨) (선택) — 없으면 전체

## 요청 본문 (등록 / 수정 공통)
```json
{
  "inventoryItemId": 5,        // 필수. 재고 품목 참조 (같은 품목 발주를 묶어 예측)
  "quantity": 10.0,            // 필수. 발주량 (재고 품목의 unit 기준)
  "orderedDate": "2026-08-01", // 필수. 발주일
  "memo": "정기 발주"           // 선택
}
```
> 발주하려면 **재고 품목이 먼저 등록**돼 있어야 합니다 ([inventory.md](inventory.md)).

## 입고 처리 `PATCH .../{orderId}/receive`
```json
{ "receivedDate": "2026-08-04" }
```
입고일을 기록하고 상태를 `RECEIVED`로 전환합니다. 발주일~입고일 차이가 **리드타임**이 됩니다.

## 응답 형태
```json
{
  "id": 1,
  "inventoryItemId": 5,
  "inventoryItemName": "에티오피아 원두",
  "unit": "kg",
  "quantity": 10.0,
  "orderedDate": "2026-08-01",
  "receivedDate": "2026-08-04",
  "status": "RECEIVED",        // ORDERED | RECEIVED
  "leadTimeDays": 3,           // 발주~입고 일수 (입고 전이면 null)
  "memo": "정기 발주"
}
```

## 발주 예측 `GET /purchase-orders/forecast`

품목별 발주 이력의 **"발주 리듬"**(발주 간격·양)을 분석해 다음 발주 시점/양을 추천합니다. 현재고가 아니라 발주 주기로 예측하므로 재고 입력 부담이 없습니다.

### 계산 방식
```
① 평균 발주 간격  = 연속 발주일 차이의 평균
② 다음 예상일     = 마지막 발주일 + 평균 간격  ← 곧 권장 발주일
③ 권장 발주량     = 과거 발주량 평균
```
- 발주가 **2건 이상**인 품목만 대상 (1건이면 간격 계산 불가 → 제외).
- **리드타임은 빼지 않습니다.** 발주일 간격에 사장의 "리드타임 감안 발주" 행동이 이미 반영돼 있어, 다시 차감하면 매 사이클 앞당겨져 재고가 과잉됩니다.
- 결과는 **다음 예상일 빠른 순**(급한 것 먼저) 정렬.

### 응답
```json
{
  "success": true,
  "data": [
    {
      "inventoryItemId": 2, "itemName": "우유", "unit": "L",
      "orderCount": 2, "avgIntervalDays": 7,
      "lastOrderedDate": "2026-08-12", "nextExpectedDate": "2026-08-19",
      "avgQuantity": 20.0
    }
  ]
}
```

> **향후**: POS 판매량이 연동되면 수요 변동(성수기 급증 등)을 반영해 예측을 보정할 예정입니다.

**에러**
- `404 Not Found` — 존재하지 않는 매장/재고 품목/발주 또는 접근 권한 없음

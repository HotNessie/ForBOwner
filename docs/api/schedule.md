# 근무 스케줄 (Shift)

근무 스케줄은 **반복 패턴 + 특정일 예외** 2계층으로 관리합니다. 달력은 이 둘을 계산해 생성됩니다 (DB에 날짜별로 저장하지 않아 데이터가 최소).

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

```
ShiftPattern (반복 규칙)  : "매주 [파트]에 [근무자]가 근무"  ← 파트가 요일+시간 보유
ShiftOverride (특정일 예외): "이 날짜만 대타/휴무/추가"
달력 = 패턴 전개 + 예외 덮어쓰기 (조회 시점 계산)
```

## 1. 근무 패턴 (ShiftPattern)

`/api/stores/{storeId}/shift-patterns`

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/shift-patterns` | 패턴 목록 |
| POST | `/shift-patterns` | 패턴 등록 |
| PUT | `/shift-patterns/{patternId}` | 담당 근무자 교체 (파트 변경은 삭제 후 재생성) |
| DELETE | `/shift-patterns/{patternId}` | 패턴 삭제 |

### 요청 본문
```json
{ "partId": 1, "employeeId": 3 }
```
한 파트에 여러 근무자를 두려면 패턴을 여러 개 등록합니다.

### 응답 (파트의 요일·시간이 함께 옴)
```json
{
  "id": 1, "partId": 1, "partName": "오전",
  "daysOfWeek": ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY"],
  "startTime": "09:00:00", "endTime": "14:00:00",
  "employeeId": 3, "employeeName": "김알바"
}
```

## 2. 근무 예외 (ShiftOverride)

`/api/stores/{storeId}/shift-overrides` — 특정 날짜만 패턴을 덮어씀

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/shift-overrides?from=&to=` | 기간 내 예외 목록 |
| POST | `/shift-overrides` | 예외 등록 |
| PUT | `/shift-overrides/{overrideId}` | 예외 수정 |
| DELETE | `/shift-overrides/{overrideId}` | 예외 삭제 |

### 예외 유형(type)별 필요 필드
| type | 의미 | originalEmployeeId | substituteEmployeeId |
|---|---|---|---|
| `SUBSTITUTE` | 대타 (원래→대체) | 필수 | 필수 |
| `CANCEL` | 휴무 (근무 취소) | 필수 | — |
| `ADD` | 추가 투입 | — | 필수 |

### 요청 본문 (대타 예시)
```json
{
  "date": "2026-08-05",
  "partId": 1,
  "type": "SUBSTITUTE",
  "originalEmployeeId": 3,   // 김알바
  "substituteEmployeeId": 4  // 이철수
}
```

**에러**
- `400 Bad Request` — 유형에 필요한 근무자 정보 누락
- `404 Not Found` — 존재하지 않는 매장/파트/근무자/예외

## 3. 근무 달력 조회 (계산 결과)

`GET /api/stores/{storeId}/schedule?from=2026-08-01&to=2026-08-31`

패턴을 전개하고 예외를 반영한 **확정 근무 목록**을 반환합니다.

### 응답
```json
{
  "success": true,
  "data": [
    {
      "date": "2026-08-05",
      "storeId": 1, "storeName": "카페A",
      "partId": 1, "partName": "오전",
      "startTime": "09:00:00", "endTime": "14:00:00",
      "employeeId": 4, "employeeName": "이철수",
      "source": "SUBSTITUTE"   // PATTERN(정규) | SUBSTITUTE(대타) | ADD(추가)
    }
  ]
}
```

## 4. 개인 통합 달력

근무자 본인이 여러 매장의 근무를 하나로 조회합니다. → [auth.md](auth.md#근무자-계정-연동) 의 `GET /api/me/schedules` 참고 (응답 형태는 위 달력과 동일).

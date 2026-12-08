# 근무 내역 (WorkLog)

`/api/stores/{storeId}/worklogs` — 실제 출퇴근 기록 및 급여 계산

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

근무 내역은 두 경로로 관리됩니다:
- **사장** — `/worklogs`: 매장 전체 근무 내역 관리 (아래)
- **근무자** — `/attendance`: 본인 근무만 셀프 기록 ([아래 참고](#근무자-셀프-기록-attendance))

## 사장용 `/worklogs`

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores/{storeId}/worklogs?from=&to=&employeeId=` | 기간별 근무 내역 |
| POST | `/api/stores/{storeId}/worklogs` | 근무 내역 등록 |
| PUT | `/api/stores/{storeId}/worklogs/{logId}` | 근무 내역 수정 |
| DELETE | `/api/stores/{storeId}/worklogs/{logId}` | 근무 내역 삭제 |

---

## 조회 파라미터
```
GET /api/stores/1/worklogs?from=2026-07-01T00:00:00&to=2026-07-31T23:59:59&employeeId=1
```
- `from`, `to`: 일시 (`yyyy-MM-ddTHH:mm:ss`), 필수
- `employeeId`: 선택 — 없으면 매장 전체 조회

## 요청 본문 (등록 / 수정 공통)
```json
{
  "employeeId": 1,                    // 필수
  "clockIn": "2026-07-10T09:00:00",   // 출근, 필수
  "clockOut": "2026-07-10T18:00:00",  // 퇴근, 선택(없으면 근무중)
  "breakMinutes": 60,                 // 휴게(분), 0 이상
  "memo": "정상 근무"                  // 선택
}
```

## 응답 형태
```json
{
  "id": 1,
  "employeeId": 1,
  "employeeName": "김알바",
  "clockIn": "2026-07-10T09:00:00",
  "clockOut": "2026-07-10T18:00:00",
  "breakMinutes": 60,
  "workedMinutes": 480,      // 실 근무 시간(분) = 총시간 - 휴게
  "estimatedWage": 80240,    // 예상 급여 (시급 있을 때만 계산)
  "memo": "정상 근무"
}
```

## 급여 계산 규칙
- `workedMinutes` = (clockOut − clockIn) − breakMinutes
  - `clockOut`이 없으면 현재 시각 기준으로 계산 (근무 중)
- `estimatedWage` = `workedMinutes / 60 × 시급`
  - 알바생에 시급(`hourlyWage`)이 등록돼 있을 때만 채워지며, 없으면 `null`

**에러**
- `404 Not Found` — 존재하지 않는 매장/알바생/근무내역 또는 접근 권한 없음

---

## 근무자 셀프 기록 (Attendance)

`/api/stores/{storeId}/attendance` — 근무자가 **본인 근무만** 직접 기록

근무자가 출퇴근 시간을 직접 입력합니다. 기록은 사장의 `/worklogs`·급여 집계에 그대로 반영됩니다. (와이파이·자동 감지는 없음 — 수동 입력)

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/attendance?from=&to=` | 내 근무 조회 (일시 범위) |
| POST | `/attendance` | 내 근무 등록 |
| PUT | `/attendance/{logId}` | 내 근무 수정 |
| DELETE | `/attendance/{logId}` | 내 근무 삭제 |

### 요청 본문 (등록/수정)
```json
{
  "clockIn": "2026-08-17T09:00:00",   // 출근, 필수
  "clockOut": "2026-08-17T18:00:00",  // 퇴근, 선택(없으면 근무 중)
  "breakMinutes": 60,                 // 휴게(분), 0 이상
  "memo": "정상근무"                   // 선택
}
```
- `employeeId`는 없습니다 — 로그인한 근무자 **본인 프로필**로 자동 지정됩니다.
- 응답은 `/worklogs`와 동일한 형태 (근무시간·예상급여 포함).

**에러**
- `403 Forbidden` — 이 매장의 근무자가 아님 (사장은 `/worklogs` 사용) / 남의 기록 접근
- `404 Not Found` — 존재하지 않는 근무 기록

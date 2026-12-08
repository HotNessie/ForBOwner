# 급여 집계 (Payroll)

`/api/stores/{storeId}/payroll` — 근무자별 급여 집계 (사장)

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

급여를 두 관점으로 나란히 제공합니다:
- **예상 급여**: 근무 스케줄(패턴+예외) 기반 → "이번 달 인건비 얼마 나올까" 예측
- **확정 급여**: 실제 근무 내역([worklog.md](worklog.md)) 기반 → 실제 출퇴근으로 정산

미래 기간이면 확정은 0, 예상만 나옵니다. 사장은 예상 대비 실제를 비교할 수 있습니다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/payroll?from=&to=` | 기간 급여 집계 |

---

## 조회 파라미터
```
GET /api/stores/1/payroll?from=2026-08-01&to=2026-08-31
```
- `from`, `to`: 날짜 (`yyyy-MM-dd`), 필수

## 응답 형태
```json
{
  "success": true,
  "data": {
    "from": "2026-08-01",
    "to": "2026-08-31",
    "totalExpectedWage": 2000000,   // 매장 예상 급여 합계
    "totalActualWage": 1900000,     // 매장 확정 급여 합계
    "employees": [
      {
        "employeeId": 1,
        "employeeName": "김알바",
        "hourlyWage": 10030,        // 시급 (미설정이면 null → 급여 0)
        "scheduledMinutes": 6000,   // 예상 근무 시간(분)
        "expectedWage": 1002500,    // 예상 급여
        "workedMinutes": 5700,      // 실제 근무 시간(분)
        "actualWage": 952600,       // 확정 급여
        "workLogCount": 18          // 근무 건수
      }
    ]
  }
}
```

## 계산 규칙
- **예상**: 스케줄 슬롯의 (파트 시간 × 시급) 합산. 파트가 자정을 넘기면 +24h 보정.
- **확정**: WorkLog의 (실 근무시간 × 시급) 합산.
- 시급이 없는 근무자는 급여 0으로 계산됩니다.

**에러**
- `404 Not Found` — 존재하지 않는 매장 또는 접근 권한 없음

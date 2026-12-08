# 근무 파트 (Part)

`/api/stores/{storeId}/parts` — 매장별 근무 시간대 정의 (오전/오후/마감 등)

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

파트는 **요일 집합 + 시간대**를 정의합니다. 근무 스케줄([schedule.md](schedule.md))이 이 파트를 참조합니다. 매장 영업시간은 별도로 두지 않고 파트로 표현합니다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores/{storeId}/parts` | 파트 목록 (표시순서→시작시간 순) |
| POST | `/api/stores/{storeId}/parts` | 파트 등록 |
| PUT | `/api/stores/{storeId}/parts/{partId}` | 파트 수정 |
| DELETE | `/api/stores/{storeId}/parts/{partId}` | 파트 삭제 |

---

## 요청 본문 (등록 / 수정 공통)
```json
{
  "name": "오전",                                          // 필수
  "daysOfWeek": ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY"], // 필수, 1개 이상
  "startTime": "09:00:00",                                  // 필수
  "endTime": "14:00:00",                                    // 필수
  "displayOrder": 1                                         // 선택 (기본 0)
}
```
- `daysOfWeek`: 이 파트가 적용되는 요일. 요일마다 시간이 다르면 별도 파트로 나눕니다 (예: 평일 오전 vs 주말 오전).
- 요일 값: `MONDAY`, `TUESDAY`, `WEDNESDAY`, `THURSDAY`, `FRIDAY`, `SATURDAY`, `SUNDAY`

## 응답 형태
```json
{
  "id": 1,
  "name": "오전",
  "daysOfWeek": ["MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY"],
  "startTime": "09:00:00",
  "endTime": "14:00:00",
  "displayOrder": 1
}
```

**에러**
- `404 Not Found` — 존재하지 않는 매장/파트 또는 접근 권한 없음

# 매장 (Store)

`/api/stores` — 로그인한 사장님 본인 매장만 접근 가능

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores` | 내 매장 목록 |
| GET | `/api/stores/{storeId}` | 매장 상세 |
| POST | `/api/stores` | 매장 등록 |
| PUT | `/api/stores/{storeId}` | 매장 수정 |
| DELETE | `/api/stores/{storeId}` | 매장 삭제 |

---

## 요청 본문 (등록 / 수정 공통)
```json
{
  "name": "우리카페 강남점",     // 필수
  "address": "서울시 강남구 ...", // 선택
  "phone": "02-1234-5678"        // 선택
}
```

## 응답 형태
```json
{
  "id": 1,
  "name": "우리카페 강남점",
  "address": "서울시 강남구 ...",
  "phone": "02-1234-5678",
  "createdAt": "2026-07-06T10:00:00"
}
```

- 목록 조회(`GET /api/stores`)는 위 객체의 배열을 반환합니다.
- 등록은 `201 Created`, 나머지는 `200 OK`.

**에러**
- `404 Not Found` — 본인 소유가 아니거나 존재하지 않는 매장

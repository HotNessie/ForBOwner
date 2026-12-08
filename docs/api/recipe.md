# 레시피 / 메뉴얼 (Recipe)

`/api/stores/{storeId}/recipes` — 레시피 및 운영 메뉴얼 문서

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores/{storeId}/recipes?type=` | 목록 (타입 필터) |
| GET | `/api/stores/{storeId}/recipes/{recipeId}` | 상세 |
| POST | `/api/stores/{storeId}/recipes` | 등록 |
| PUT | `/api/stores/{storeId}/recipes/{recipeId}` | 수정 |
| DELETE | `/api/stores/{storeId}/recipes/{recipeId}` | 삭제 |
| POST | `/api/stores/{storeId}/recipes/{recipeId}/share` | 공유 코드 발급 |
| POST | `/api/stores/{storeId}/recipes/import` | 공유 코드로 가져오기(복제) |

---

## 조회 파라미터
- `type`: `RECIPE`(레시피) / `MANUAL`(메뉴얼) (선택) — 없으면 전체

## 요청 본문 (등록 / 수정 공통)
```json
{
  "title": "아메리카노",          // 필수
  "content": "1. 원두 18g...",    // 필수 (마크다운/HTML 가능)
  "imageUrls": [                  // 선택. 첨부 이미지 URL 목록 (여러 장 가능)
    "https://cdn.example.com/recipe/americano-1.jpg"
  ],
  "category": "커피",             // 선택
  "type": "RECIPE"                // RECIPE | MANUAL, 필수
}
```

> **이미지**: 서버는 이미지 URL 문자열만 저장합니다. 실제 파일 업로드(이미지 → URL 발급)는 별도 저장소(S3 등)를 사용하며, 그 URL을 `imageUrls`에 담아 전달합니다.

## 응답 형태
```json
{
  "id": 1,
  "title": "아메리카노",
  "content": "1. 원두 18g...",
  "imageUrls": ["https://cdn.example.com/recipe/americano-1.jpg"],
  "category": "커피",
  "type": "RECIPE",
  "shareCode": null,              // 공유 코드 (발급 안 했으면 null)
  "shareCodeExpiresAt": null,     // 공유 코드 만료 시각
  "updatedAt": "2026-07-06T10:00:00"
}
```

## 레시피 공유

다른 매장(또는 지인)에게 레시피를 공유하고, 받은 사람이 자기 매장으로 복제합니다.

### 공유 코드 발급 `POST .../recipes/{recipeId}/share`
- 8자리 공유 코드를 발급합니다. **발급 후 3일간만 유효**합니다.
- 유효한 코드가 이미 있으면 그대로 반환, 만료됐으면 새로 발급(시각 갱신).
```json
// 응답 data
{ "id": 1, "shareCode": "3d08ac9f", "shareCodeExpiresAt": "2026-08-05T22:08:03", ... }
```

### 공유 코드로 가져오기 `POST .../recipes/import`
```json
{ "shareCode": "3d08ac9f" }
```
- 해당 코드의 레시피를 **내 매장으로 복제**합니다 (제목·내용·이미지·카테고리·타입 복사).
- 복제본은 공유 코드를 갖지 않습니다(`shareCode: null`).
- `201 Created` + 복제된 레시피 반환.

**에러**
- `404 Not Found` — 존재하지 않는 매장/레시피, 또는 유효하지 않은 공유 코드
- `410 Gone` — 만료된 공유 코드 (발급 후 3일 경과)

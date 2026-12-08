# 커뮤니티 (Community)

매장 활동 피드 + 푸시 알림 + 교대 쪽지. **사장·근무자 모두** 참여합니다.

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고
> 접근 권한: 매장 멤버(사장 또는 LINKED 근무자)만. 비멤버는 403

## 설계 원칙: "피드는 관대하게, 푸시는 인색하게"

활동은 모두 피드에 쌓이되, 반복적·정보성 이벤트(출퇴근 등)는 **푸시하지 않습니다**. 이벤트별 푸시 정책(PushScope)은 추후 사장·근무자 설정으로 오버라이드 가능하도록 기본값만 코드에 둡니다.

---

## 1. 활동 피드

`/api/stores/{storeId}/feed` — 공지·채팅·시스템 이벤트가 한 타임라인에

| 메서드 | 경로 | 설명 | 푸시 |
|---|---|---|---|
| GET | `/feed?beforeId=&size=30` | 피드 조회 (최신순, 커서 페이징) | — |
| POST | `/feed/notices` | 공지 작성 | 전체 멤버 |
| POST | `/feed/chats` | 채팅 작성 | 작성자 제외 멤버 |

시스템 이벤트(발주 갱신 등)는 **서버가 자동 생성**합니다 (스프링 이벤트 기반).

### 작성 요청 (공지/채팅 공통)
```json
{ "content": "이번 주 신메뉴 출시합니다" }
```

### 피드 응답
```json
{
  "id": 10,
  "type": "SYSTEM",                    // NOTICE | CHAT | SYSTEM
  "systemEventType": "PURCHASE_UPDATED", // SYSTEM일 때만 (프론트 아이콘용)
  "authorId": 1,
  "authorName": "박사장",
  "content": "박사장님이 원두 발주를 등록했어요",
  "createdAt": "2026-08-12T15:00:00"
}
```

### 시스템 이벤트 종류와 기본 푸시 정책
| 이벤트 | 발생 | 기본 PushScope |
|---|---|---|
| `CLOCK_IN`/`CLOCK_OUT` | 출퇴근(예정) | `NONE` (피드만) |
| `PURCHASE_UPDATED` | 발주 등록 | `OWNER_ONLY` |
| `SCHEDULE_CHANGED` | 스케줄 변경(예정) | `OTHER_MEMBERS` |
| `SWAP_ACCEPTED` | 교대 성사 | `TARGET_ONLY` |

## 2. 디바이스 등록 (푸시)

`POST /api/me/devices` — 앱이 발급한 푸시 토큰 등록

```json
{ "token": "fcm-token-abc123", "platform": "FCM" }  // platform: FCM | APNS
```
- 토큰은 **앱이 Firebase SDK로 발급**받아 보냅니다. 앱 시작·토큰 갱신 시마다 호출.
- 실제 푸시 발송은 현재 로그만 남깁니다(Firebase 연동은 추후 구현체 교체).

## 3. 교대 쪽지 (Shift Swap)

`/api/stores/{storeId}/swap-requests` — 근무자 간 교대 요청. 수락 시 대타가 달력에 자동 반영

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/swap-requests` | 내가 보냈거나 받은 요청 |
| POST | `/swap-requests` | 교대 요청 보내기 |
| POST | `/swap-requests/{id}/accept` | 수락 (대상자만) |
| POST | `/swap-requests/{id}/reject` | 거절 (대상자만) |

### 요청 생성 (요청자 = 로그인 근무자)
```json
{
  "targetEmployeeId": 2,       // 대신 근무해줄 근무자
  "date": "2026-08-17",        // 교대할 날짜
  "partId": 1,                 // 어떤 파트
  "message": "그날 병원 가야해서요"
}
```

### 응답
```json
{
  "id": 1,
  "requesterEmployeeId": 1, "requesterName": "김알바",
  "targetEmployeeId": 2, "targetName": "이알바",
  "date": "2026-08-17", "partId": 1, "partName": "오전",
  "message": "그날 병원 가야해서요",
  "status": "PENDING"          // PENDING | ACCEPTED | REJECTED
}
```

### 수락 시 동작
1. `status` → `ACCEPTED`
2. 그 날짜·파트에 `ShiftOverride`(SUBSTITUTE: 요청자→대상자) 자동 생성 → **달력에 반영** (해당 날짜만)
3. 피드에 `SWAP_ACCEPTED` 기록 + 요청자에게 푸시

**에러**
- `403 Forbidden` — 비멤버 접근 / 대상자가 아닌 사람이 수락·거절 시도
- `400 Bad Request` — 이미 처리된(PENDING 아닌) 요청
- `404 Not Found` — 존재하지 않는 매장/근무자/파트/요청

# 인증 (Auth)

`/api/auth` — 인증 불필요 (로그아웃 제외)

> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

| 메서드 | 경로 | 설명 | 인증 |
|---|---|---|---|
| POST | `/api/auth/register` | 회원가입 | ❌ |
| POST | `/api/auth/login` | 로그인 (토큰 발급) | ❌ |
| POST | `/api/auth/refresh` | 토큰 갱신 | ❌ |
| POST | `/api/auth/logout` | 로그아웃 (토큰 무효화) | ✅ |

---

## 회원가입 `POST /api/auth/register`

**Request Body**
```json
{
  "email": "owner@example.com",   // 이메일 형식, 필수
  "password": "password123",      // 8자 이상, 필수
  "name": "홍길동",                // 필수
  "phone": "010-1234-5678",       // 선택. EMPLOYEE는 이 번호로 매장 프로필과 자동 매칭
  "role": "OWNER"                 // 필수. OWNER | EMPLOYEE
}
```

**Response** `201 Created`
```json
{ "success": true, "message": "회원가입이 완료되었습니다." }
```

> **근무자(EMPLOYEE) 가입 시**: 같은 전화번호로 사장이 미리 등록해둔 매장 프로필이 있으면 **연동 대기(PENDING)** 상태가 됩니다. 사장이 승인해야 최종 연동됩니다. (아래 [근무자 계정 연동](#근무자-계정-연동) 참고)

**에러**
- `409 Conflict` — 이미 사용 중인 이메일 또는 전화번호

---

## 로그인 `POST /api/auth/login`

**Request Body**
```json
{
  "email": "owner@example.com",
  "password": "password123"
}
```

**Response** `200 OK`
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhb...",
    "refreshToken": "eyJhb...",
    "tokenType": "Bearer"
  }
}
```

**에러**
- `401 Unauthorized` — 이메일 또는 비밀번호 불일치

---

## 토큰 갱신 `POST /api/auth/refresh`

Access Token 만료 시 Refresh Token으로 새 토큰 쌍을 발급받습니다.

**Query Parameter**: `refreshToken` (문자열)
```
POST /api/auth/refresh?refreshToken=eyJhb...
```

**Response** `200 OK` — 로그인과 동일한 토큰 응답 (새 토큰 쌍)

**에러**
- `401 Unauthorized` — 유효하지 않거나 만료된 Refresh Token

---

## 로그아웃 `POST /api/auth/logout`

서버에 저장된 Refresh Token을 삭제하여 이후 갱신을 차단합니다.

**Response** `200 OK`
```json
{ "success": true, "message": "로그아웃되었습니다." }
```

---

## 근무자 계정 연동

근무자(EMPLOYEE)는 매장 프로필과 **전화번호로 연결**됩니다. 보안을 위해 자동 확정하지 않고 **사장 승인**을 거칩니다.

### 연동 흐름
```
1. 사장이 근무자 프로필을 이름+전화번호와 함께 등록 (POST .../employees)
   → linkStatus: UNLINKED
2. 근무자가 같은 이름+전화번호로 회원가입 (role: EMPLOYEE)
   → 전화번호와 이름이 모두 일치하는 프로필이 linkStatus: PENDING 으로 전환
3. 사장이 승인 (POST .../employees/{id}/link/approve)
   → linkStatus: LINKED, 연동 확정
```
> 전화번호만으로는 오등록 위험이 있어, **이름까지 일치**해야 연동 요청이 생성됩니다.

| 상태 | 의미 |
|---|---|
| `UNLINKED` | 사장이 등록만 함, 연동 계정 없음 |
| `PENDING` | 근무자가 가입해 승인 대기 중 |
| `LINKED` | 사장 승인 완료, 연동 확정 |

### 사장용 승인/거절 API
| 메서드 | 경로 | 설명 |
|---|---|---|
| POST | `/api/stores/{storeId}/employees/{employeeId}/link/approve` | 연동 승인 (PENDING→LINKED) |
| POST | `/api/stores/{storeId}/employees/{employeeId}/link/reject` | 연동 거절 (→UNLINKED) |

### 근무자 본인용 API (`/api/me`)
로그인한 근무자 기준, 매장 경계를 넘어 통합 조회합니다.

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/me/profiles` | 내가 연동된 매장 프로필 목록 (PENDING·LINKED) |
| GET | `/api/me/schedules?from=&to=` | 여러 매장 스케줄을 합친 개인 통합 캘린더 |

**`GET /api/me/schedules` 파라미터**: `from`, `to` (날짜 `yyyy-MM-dd`, 필수)

**응답** — 각 스케줄에 `storeId`/`storeName`이 포함되어 어느 매장 근무인지 구분됩니다.
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "storeId": 1,
      "storeName": "우리카페 강남점",
      "employeeId": 3,
      "employeeName": "김알바",
      "position": "홀",
      "workDate": "2026-07-15",
      "startTime": "09:00:00",
      "endTime": "18:00:00",
      "status": "SCHEDULED",
      "memo": null
    }
  ]
}
```

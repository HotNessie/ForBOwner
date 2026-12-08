# 알바생 (Employee)

`/api/stores/{storeId}/employees`

> 모든 요청에 `Authorization: Bearer {accessToken}` 헤더 필요
> 공통 응답 형식·에러 코드는 [README.md](README.md) 참고

| 메서드 | 경로 | 설명 |
|---|---|---|
| GET | `/api/stores/{storeId}/employees` | 알바생 목록 (기본: 재직자만) |
| GET | `/api/stores/{storeId}/employees?all=true` | 퇴직자 포함 전체 |
| GET | `/api/stores/{storeId}/employees/{employeeId}` | 알바생 상세 |
| POST | `/api/stores/{storeId}/employees` | 알바생 등록 |
| PUT | `/api/stores/{storeId}/employees/{employeeId}` | 알바생 수정 |
| DELETE | `/api/stores/{storeId}/employees/{employeeId}` | 퇴직 처리 (소프트 삭제) |
| POST | `/api/stores/{storeId}/employees/{employeeId}/link/approve` | 계정 연동 승인 (PENDING→LINKED) |
| POST | `/api/stores/{storeId}/employees/{employeeId}/link/reject` | 계정 연동 거절 (→UNLINKED) |

> **참고**: DELETE는 실제 삭제가 아니라 상태를 `INACTIVE`로 변경합니다. 근무 이력 보존을 위함입니다.
> **계정 연동**: 근무자를 전화번호와 함께 등록하면, 그 번호로 가입한 근무자 계정과 연동됩니다. 상세 흐름은 [auth.md](auth.md#근무자-계정-연동) 참고.

---

## 조회 파라미터
- `all`: `true`/`false` (기본 `false`) — `true`면 퇴직자(`INACTIVE`) 포함 전체 조회

## 요청 본문 (등록 / 수정 공통)
```json
{
  "name": "김알바",          // 필수
  "phone": "010-1234-5678",  // 선택
  "hourlyWage": 10030,       // 시급(원), 양수, 선택
  "position": "홀"            // 선택
}
```

## 응답 형태
```json
{
  "id": 1,
  "name": "김알바",
  "phone": "010-1234-5678",
  "hourlyWage": 10030,
  "position": "홀",
  "status": "ACTIVE",        // ACTIVE | INACTIVE
  "linkStatus": "UNLINKED"   // UNLINKED | PENDING | LINKED (계정 연동 상태)
}
```

**에러**
- `404 Not Found` — 존재하지 않는 매장/알바생 또는 접근 권한 없음

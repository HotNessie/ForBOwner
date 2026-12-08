# 매장 운영 관리 서비스 — API 명세서

자영업자를 위한 매장 운영 관리 플랫폼의 백엔드 API 명세입니다.
도메인별 상세 명세는 아래 문서를 참고하세요.

## 문서 목록

| 문서 | 내용 |
|---|---|
| [auth.md](auth.md) | 인증 (회원가입·로그인·토큰갱신·로그아웃) + 근무자 계정 연동·`/api/me` |
| [store.md](store.md) | 매장 관리 |
| [part.md](part.md) | 근무 파트(시간대) 정의 |
| [employee.md](employee.md) | 알바생 관리 |
| [schedule.md](schedule.md) | 근무 스케줄 (반복 패턴 + 예외 + 달력) |
| [worklog.md](worklog.md) | 근무 내역 (사장 관리 + 근무자 셀프 기록) |
| [payroll.md](payroll.md) | 급여 집계 (예상+확정) |
| [preplist.md](preplist.md) | PrepList 체크리스트 (구 Todo) |
| [inventory.md](inventory.md) | 재고 (간편/상세) |
| [purchase.md](purchase.md) | 발주 이력 (예측용 데이터) |
| [recipe.md](recipe.md) | 레시피 / 메뉴얼 (+ 공유) |
| [community.md](community.md) | 커뮤니티 (활동 피드·푸시·교대 쪽지) |

## 기술 스택

| 구분 | 내용 |
|---|---|
| 백엔드 | Spring Boot 4.1.0, Java 17 |
| 보안 | Spring Security + JWT (Access 1h / Refresh 7d) |
| 데이터 | Spring Data JPA, H2(로컬) / PostgreSQL(dev·prod) |
| 프론트엔드 | Vite + React + TypeScript + TailwindCSS |

## 공통 사항

### Base URL
```
http://localhost:8080
```

### 인증 방식
- 로그인 후 발급받은 **Access Token**을 모든 요청 헤더에 첨부
```
Authorization: Bearer {accessToken}
```
- `/api/auth/**`, `/h2-console/**`을 제외한 모든 요청은 인증 필요

### 공통 응답 형식
```json
{
  "success": true,
  "message": "선택적 메시지",
  "data": { }
}
```
- `success`: 성공 여부
- `message`: 안내/에러 메시지 (없으면 생략됨)
- `data`: 응답 데이터 (없으면 생략됨)

### 공통 에러 응답
```json
{
  "success": false,
  "message": "에러 메시지"
}
```

| 상태 코드 | 의미 |
|---|---|
| 400 | 요청 값 검증 실패 |
| 401 | 인증 실패 / 토큰 만료·오류 |
| 403 | 권한 없음 |
| 404 | 리소스 없음 |
| 409 | 중복 (예: 이메일) |
| 500 | 서버 오류 |

## 상태 값 정리

| 도메인 | 필드 | 가능한 값 |
|---|---|---|
| User | role | `OWNER`, `EMPLOYEE` |
| Employee | status | `ACTIVE`, `INACTIVE` |
| Employee | linkStatus | `UNLINKED`, `PENDING`, `LINKED` |
| Part | daysOfWeek | `MONDAY`~`SUNDAY` |
| ShiftOverride | type | `SUBSTITUTE`, `CANCEL`, `ADD` |
| 달력 slot | source | `PATTERN`, `SUBSTITUTE`, `ADD` |
| PrepList | priority | `HIGH`, `MEDIUM`, `LOW` |
| Inventory | mode | `SIMPLE`, `DETAIL` |
| PurchaseOrder | status | `ORDERED`, `RECEIVED` |
| Recipe | type | `RECIPE`, `MANUAL` |
| FeedItem | type | `NOTICE`, `CHAT`, `SYSTEM` |
| SystemEvent | type | `CLOCK_IN`, `CLOCK_OUT`, `PURCHASE_UPDATED`, `SCHEDULE_CHANGED`, `SWAP_ACCEPTED` |
| PushScope | — | `NONE`, `OWNER_ONLY`, `OTHER_MEMBERS`, `ALL_MEMBERS`, `TARGET_ONLY` |
| SwapRequest | status | `PENDING`, `ACCEPTED`, `REJECTED` |

## 구현 범위

### ✅ 구현 완료
- **인증/계정**: 사장·근무자 회원가입, JWT, 전화번호+이름 기반 근무자 연동(승인제), 다중 매장
- **매장·파트**: 매장 CRUD, 커스텀 근무 파트(요일+시간대)
- **알바생**: 등록·수정·퇴직 처리, 계정 연동
- **근무 스케줄**: 반복 패턴 + 특정일 예외(대타/휴무/추가), 달력 계산, 개인 통합 캘린더
- **근무 내역·급여**: 사장 관리 + **근무자 셀프 기록**(본인 근무 직접 입력) + 급여 집계(예상[스케줄]+확정[근무내역])
- **PrepList**: 체크리스트, 완료 보관(완료자·시각)
- **재고**: 간편(일괄)/상세 등록
- **발주 이력·예측**: 발주 시계열 데이터 + 발주 리듬 기반 예측(다음 발주 시점/양 추천)
- **레시피/메뉴얼**: 문서 관리 + 이미지 첨부 + 공유 코드(3일 만료)
- **커뮤니티**: 활동 피드(공지·채팅·시스템 이벤트) + 푸시 구조(FCM/APNS) + 교대 쪽지(수락 시 대타 자동 반영)

### 🔜 향후
- **푸시 실연동**: Firebase 구현체 교체
- POS 연동 → 매출 분석 + 발주 예측 보정

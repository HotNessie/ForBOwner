# 데이터베이스 ERD

매장 운영 관리 서비스의 엔티티 관계도입니다. 모든 엔티티는 `BaseEntity`를 상속하여 `id`, `createdAt`, `updatedAt`을 공통으로 가집니다 (단, `RefreshToken`은 자체 `id`만 보유).

## 현재 구현 (Phase 0~2 완료)

```mermaid
erDiagram
    User ||--o{ Store : "owns (owner)"
    User ||--o| RefreshToken : "has"
    User ||--o{ Employee : "linked (linkedUser, nullable)"
    User ||--o{ PrepList : "completedBy (nullable)"
    Store ||--o{ Part : "defines"
    Store ||--o{ Employee : "employs"
    Store ||--o{ ShiftPattern : "has"
    Store ||--o{ ShiftOverride : "has"
    Store ||--o{ WorkLog : "has"
    Store ||--o{ PrepList : "has"
    Store ||--o{ Recipe : "has"
    Store ||--o{ InventoryItem : "has"
    Store ||--o{ PurchaseOrder : "has"
    Part ||--o{ PartDay : "daysOfWeek"
    Part ||--o{ ShiftPattern : "used by"
    Part ||--o{ ShiftOverride : "used by"
    Employee ||--o{ ShiftPattern : "assigned"
    Employee ||--o{ ShiftOverride : "original / substitute"
    Employee ||--o{ WorkLog : "records"
    Employee ||--o{ PrepList : "assignedTo (nullable)"
    InventoryItem ||--o{ PurchaseOrder : "ordered (N:1, 발주 이력)"
    Recipe ||--o{ RecipeImage : "imageUrls"
    Store ||--o{ FeedItem : "activity feed"
    Store ||--o{ ShiftSwapRequest : "swaps"
    User ||--o{ FeedItem : "author (nullable)"
    User ||--o{ DeviceToken : "push tokens"
    Employee ||--o{ ShiftSwapRequest : "requester / target"
    Part ||--o{ ShiftSwapRequest : "for part"

    User {
        Long id PK
        string email UK "not null"
        string password "not null, BCrypt"
        string name "not null"
        string phone UK "근무자 매칭 키"
        enum role "OWNER | EMPLOYEE"
    }
    RefreshToken {
        Long id PK
        Long user_id FK "OneToOne, unique"
        string token "not null"
        datetime expiresAt "not null"
    }
    Store {
        Long id PK
        Long owner_id FK "→ User, not null"
        string name "not null"
        string address
        string phone
    }
    Part {
        Long id PK
        Long store_id FK "not null"
        string name "오전/오후/마감"
        time startTime "not null"
        time endTime "not null"
        int displayOrder
    }
    PartDay {
        Long part_id FK "→ Part"
        enum day_of_week "MONDAY~SUNDAY"
    }
    Employee {
        Long id PK
        Long store_id FK "→ Store, not null"
        Long linked_user_id FK "→ User, nullable"
        string name "not null"
        string phone
        int hourlyWage
        string position
        enum status "ACTIVE | INACTIVE"
        enum linkStatus "UNLINKED | PENDING | LINKED"
    }
    ShiftPattern {
        Long id PK
        Long store_id FK "not null"
        Long part_id FK "→ Part, not null"
        Long employee_id FK "→ Employee, not null"
    }
    ShiftOverride {
        Long id PK
        Long store_id FK "not null"
        date date "not null"
        Long part_id FK "→ Part, not null"
        enum type "SUBSTITUTE | CANCEL | ADD"
        Long original_employee_id FK "nullable"
        Long substitute_employee_id FK "nullable"
    }
    WorkLog {
        Long id PK
        Long store_id FK "not null"
        Long employee_id FK "not null"
        datetime clockIn "not null"
        datetime clockOut "nullable"
        int breakMinutes
        string memo
    }
    PrepList {
        Long id PK
        Long store_id FK "not null"
        Long assigned_to FK "→ Employee, nullable"
        Long completed_by FK "→ User, nullable"
        string title "not null"
        boolean completed
        datetime completedAt "nullable"
        date dueDate
        enum priority "HIGH | MEDIUM | LOW"
    }
    Recipe {
        Long id PK
        Long store_id FK "not null"
        string title "not null"
        text content "not null"
        string category
        enum type "RECIPE | MANUAL"
        string shareCode UK "nullable"
        datetime shareCodeIssuedAt "nullable"
    }
    RecipeImage {
        Long recipe_id FK "→ Recipe"
        string image_url
    }
    InventoryItem {
        Long id PK
        Long store_id FK "not null"
        string name "not null"
        enum mode "SIMPLE | DETAIL"
        string category "DETAIL"
        string supplier "발주처, DETAIL"
        string unit "kg/개, DETAIL"
        double quantity "DETAIL"
        string memo
    }
    PurchaseOrder {
        Long id PK
        Long store_id FK "not null"
        Long inventory_item_id FK "→ InventoryItem, not null (N:1)"
        double quantity "not null"
        date orderedDate "not null, 발주일"
        date receivedDate "nullable, 입고일"
        enum status "ORDERED | RECEIVED"
        string memo
    }
    FeedItem {
        Long id PK
        Long store_id FK "not null"
        Long author_id FK "→ User, nullable"
        enum type "NOTICE | CHAT | SYSTEM"
        enum systemEventType "SYSTEM일 때만"
        text content "not null"
    }
    DeviceToken {
        Long id PK
        Long user_id FK "not null"
        string token UK "not null"
        enum platform "FCM | APNS"
    }
    ShiftSwapRequest {
        Long id PK
        Long store_id FK "not null"
        Long requester_id FK "→ Employee"
        Long target_id FK "→ Employee"
        date date "not null"
        Long part_id FK "→ Part"
        string message
        enum status "PENDING | ACCEPTED | REJECTED"
    }
```

### 커뮤니티 설명
- **FeedItem**: 공지·채팅·시스템 이벤트가 한 타임라인에. 시스템 이벤트는 스프링 이벤트(`StoreActivityEvent`)로 도메인이 발행 → 리스너가 기록 (느슨한 결합).
- **DeviceToken**: 푸시 토큰. 앱이 발급해 등록, 발송은 `PushSender` 인터페이스(현재 로그 구현).
- **ShiftSwapRequest**: 교대 쪽지. 수락 시 `ShiftOverride`(SUBSTITUTE) 자동 생성 → 달력 반영.

### 근무 스케줄 모델 설명
- **Part**: 요일 집합(`PartDay`) + 시간대. 매장 영업시간을 파트로 표현.
- **ShiftPattern**: 반복 규칙 = 파트 + 근무자. "매주 이 파트는 이 사람".
- **ShiftOverride**: 특정 날짜만 덮어쓰기(대타/휴무/추가).
- 달력은 패턴 전개 + 예외 덮어쓰기로 **조회 시점에 계산** (날짜별 저장 안 함).
- 대타(구 SwapRequest 구상)는 `ShiftOverride`의 `SUBSTITUTE` 유형으로 흡수됨.

## 향후 계획

- **발주 예측 엔진**: 새 엔티티보다 기존 `PurchaseOrder` 이력 분석이 핵심. 필요 시 예측 결과 캐시/설정 엔티티 추가.
- **근무자 셀프 체크인**: `WorkLog`를 근무자가 직접 생성(와이파이/수동). 매장에 WiFi 정보(SSID/BSSID) 저장 필드 추가 예상.
- **알림 설정**: 이벤트별 PushScope를 매장(사장)·개인(근무자)이 오버라이드하는 설정 엔티티.

> 커뮤니티는 당초 Channel/Message 구상이었으나, 활동 피드 방식(`FeedItem` 단일 타임라인)으로 구현됨.

## 설계 노트

1. **재고 간편/상세**: `InventoryItem` 하나로 통합, `mode`로 구분. 간편은 `POST .../inventory/bulk`(텍스트 뭉텅이 → 이름만 여러 건), 상세는 `POST .../inventory`.
2. **발주 이력**: `PurchaseOrder`가 `InventoryItem`을 N:1로 참조. 같은 품목의 발주가 시계열로 쌓여 소모 주기·양·리드타임(발주~입고) 분석의 근거가 됨.
3. **레시피 공유**: `shareCode` + `shareCodeIssuedAt`. 발급 후 3일간 유효. import 시 복제본 생성(코드 없음).

### 발주 예측 (Phase 4, 데이터 축적 후)
레시피 BOM 방식(이론값)이 아니라 **실제 데이터 기반**으로 예측한다:
- **① 발주 이력**(주 신호): 품목별 발주 주기·양 → 일평균 소모량, 소진 예상일, 리드타임
- **② PrepList**(보완): 준비 활동량으로 소모 추세 보정
- **③ POS 판매량**(선행): "A메뉴 x개 판매 → a재고 발주" 상관관계 학습
- 실시간 재고 차감이 아니라 **이력 집계 통계**로 접근 (정합성 부담 없음)

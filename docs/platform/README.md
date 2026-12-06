# 소비자용 플랫폼 (영감·스타일 탐색 → 상담 리드)

인테리어 사진으로 스타일을 탐색하게 하고, 모든 화면을 "무료 견적 상담 신청"으로 잇는 공개 화면 묶음.
기존 SaaS(인테리어코치 비즈) 화면·API·테이블은 바꾸지 않고 옆에 추가했다.

## 화면

| 경로 | 내용 |
|---|---|
| `/ideas` | 플랫폼 홈 |
| `/gallery?style=&space=` | 메이슨리 갤러리 (스타일 8 × 공간 6 필터) |
| `/photo/{id}` | 사진 상세 · "이 스타일로 우리집 견적 받기" · 출처/라이선스 표시 |
| `/style/{slug}` `/space/{slug}` `/area/{slug}` | SEO 랜딩 (스타일 8, 공간 6, 지역 44) |
| `/moodboard` | 비회원 무드보드 (브라우저 localStorage) |
| `/style-test` | 사진 6장 고르기 → 연락처 입력 → 결과 |
| `/quick-estimate` | 평형·범위·지역 → 대략 범위 → 상담 신청 |
| `/consult` | 상담 신청 폼 |
| `/privacy` `/credits` | 개인정보처리방침, 사진 출처 목록 |
| `/lead-admin` | 리드 목록·상태 변경·CSV (비밀번호 보호) |
| `/lead-admin/photos` | 사진 올리기·공개/숨김·수정·삭제 (같은 비밀번호) |

루트(`/`)는 그대로 SaaS 랜딩이다. `PLATFORM_HOME_AT_ROOT=1` 을 주면 `/` 가 `/ideas` 로 이동한다.

## 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `DATABASE_URL` | 필수 | 기존과 동일(Neon). `consult_leads` 테이블 필요 |
| `LEAD_ADMIN_PASSWORD` | 필수 | `/lead-admin` 비밀번호(8자 이상). 없으면 관리자 화면이 열리지 않음 |
| `LEAD_NOTIFY_EMAIL` | 선택 | 신규 리드 알림 받을 이메일(쉼표로 여러 개). `RESEND_API_KEY` 필요 |
| `LEAD_NOTIFY_SLACK_WEBHOOK_URL` | 선택 | Slack Incoming Webhook |
| `LEAD_NOTIFY_WEBHOOK_URL` | 선택 | 임의 웹훅(JSON POST) — 카카오워크·Make·Zapier 등 |
| `NEXT_PUBLIC_GA_ID` | 선택 | GA4 측정 ID(`G-…`). 비어 있으면 스크립트 없음 |
| `NEXT_PUBLIC_META_PIXEL_ID` | 선택 | 메타 픽셀(기존 루트 레이아웃이 처리). 비어 있으면 비활성 |
| `NEXT_PUBLIC_SITE_URL` | 권장 | canonical·sitemap·OG 기준 주소 |
| `PLATFORM_HOME_AT_ROOT` | 선택 | `1` 이면 `/` → `/ideas` |
| `BLOB_READ_WRITE_TOKEN` | 사진 업로드에 필수 | Vercel Blob. 관리자 화면에서 올린 사진 파일 보관 |

비밀값은 코드·커밋에 넣지 않는다.

## DB 마이그레이션

상담 리드용 새 테이블 하나(`consult_leads`)를 추가한다(사진용 `platform_photos` 는 아래 "사진" 참고). 기존 테이블은 건드리지 않는다.

```bash
psql "$DATABASE_URL" -f drizzle/0012_platform_consult_leads.sql        # 적용
psql "$DATABASE_URL" -f drizzle/0012_platform_consult_leads_down.sql   # 되돌리기(리드 삭제됨)
```

`psql` 이 없으면 Neon 콘솔의 SQL Editor 에 파일 내용을 붙여 실행한다.

DB에 저장하지 못하면(연결 불가·테이블 없음) 알림 채널로라도 리드를 전달하고, 그것도 없으면
신청자에게 "잠시 후 다시 신청" 안내를 보여 준다.

## 로컬에서 DB까지 돌려 보기

Neon 계정 없이 임시 Postgres(PGlite, 메모리)로 전체 흐름을 확인할 수 있다.

```bash
node scripts/dev-db.mjs drizzle/0012_platform_consult_leads.sql drizzle/0013_platform_photos.sql
NEON_LOCAL_PROXY_URL=http://localhost:4455/sql \
DATABASE_URL=postgres://local:local@localhost/local \
LEAD_ADMIN_PASSWORD=local-test-1234 npm run dev
```

## 사진

갤러리에는 **대표가 직접 고른 사진만** 들어간다. 다른 사이트(Behance, Unsplash, Pexels 등)에서 자동으로
가져오거나 크롤링하는 코드는 없다.

| 경로 | 저장 | 관리 |
|---|---|---|
| 관리자 화면 `/lead-admin/photos` | 이미지: Vercel Blob · 목록: DB `platform_photos` | 화면에서 공개/숨김·태그 수정·삭제 |
| `photos/inbox` + `node scripts/import-photos.mjs` | 이미지: `public/platform-photos/` · 목록: `data/photos.json` | 파일을 고쳐 커밋 (`photos/README.md`) |

- 사진마다: 스타일(8종)·공간(6종) 필수, 제목·출처 링크·작가/저작권자·사용 허락 여부는 선택
- 올릴 때 비율을 유지한 채 폭 480·960·1600 WebP 로 줄인다(자르지 않음). 휴대폰 원본은 브라우저에서 먼저 줄여 보낸다
- 출처·작가가 있으면 사진 상세와 `/credits` 에 표시된다
- 사진이 0장이어도 홈·갤러리·랜딩·스타일 테스트는 빈 상태 안내와 상담 신청 버튼을 보여 준다
- DB를 읽지 못하면 저장소 파일로 등록된 사진만으로 동작한다

### 관리자 업로드에 필요한 설정

```bash
psql "$DATABASE_URL" -f drizzle/0013_platform_photos.sql     # 새 테이블 1개
```

환경변수 `BLOB_READ_WRITE_TOKEN` (Vercel → Storage → Blob 저장소를 프로젝트에 연결하면 자동으로 들어간다).
토큰이 없으면 운영에서는 업로드가 막히고 안내 문구가 나온다. 로컬 개발에서는 `public/platform-photos/uploads/` 에 저장한다.

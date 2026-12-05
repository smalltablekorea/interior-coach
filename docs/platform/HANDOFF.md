# 플랫폼 1차 완료 보고 (2026-12-05)

PR: https://github.com/smalltablekorea/interior-coach/pull/7 — 체크 통과, 충돌 없음(병합 가능). 리뷰 요청은 없음.
미리보기: https://interior-coach-deploy-git-smalltablekorea-int-0b89a2-smalltable.vercel.app/ideas
(Vercel 팀 로그인이 필요한 보호된 미리보기. 운영 도메인·운영 배포는 건드리지 않음)

## 된 것

- 플랫폼 화면 전부: 홈 `/ideas`, 갤러리, 사진 상세, 스타일 8·공간 6·지역 44 랜딩, 무드보드, 스타일 테스트, 간편 견적, 상담 신청, 개인정보처리방침, 사진 출처
- 리드 저장·관리자 목록·CSV·중복 번호 표시·허니팟·속도 제한·UTM 기록
- 신규 리드 알림 구조(이메일/Slack/웹훅) — 환경변수를 넣으면 켜짐
- SEO: 메타태그, sitemap(플랫폼 주소 237개), OG 이미지, GA4·메타 픽셀 자리
- 기존 SaaS 기능은 그대로. 루트(`/`)도 그대로 SaaS 랜딩

## 검증한 것과 못 한 것

| 항목 | 결과 |
|---|---|
| 타입 검사, 새 파일 린트, 운영 빌드 | 통과 |
| 새 단위 테스트 13개 | 통과 |
| 기존 테스트 | 384개 중 4개 실패 — 이번 변경이 건드리지 않은 `serverError`·권한 테스트 |
| 리드 저장 → 관리자 화면 → CSV | **로컬 임시 DB(PGlite)에서만** 확인. 캡처·CSV: `docs/platform/screenshots/` |
| 미리보기 배포에서 리드 저장 | **안 됨.** Preview `DATABASE_URL`이 인증 실패. 신청하면 안내 문구가 나오는 것까지 확인 |
| 미리보기 관리자 화면 | `LEAD_ADMIN_PASSWORD`가 없어 "미설정" 안내만 나옴 |
| 알림 발송(이메일/Slack) | 실제 발송은 확인 안 함(대표 명의 발송 금지, 채널 미설정) |
| Lighthouse 모바일 | 접근성·SEO·권장사항 100. 성능은 상담·스타일 랜딩 98, 홈 88, 갤러리 82, 사진 상세 85, 스타일 테스트 83 — **목표 90 미달 화면 있음** |

성능 미달 원인: 첫 화면의 사진을 외부 호스트에서 불러오는 시간, 그리고 기존 전역 CSS의 Pretendard 폰트 불러오기(SaaS와 공용이라 손대지 않음).

## 사진

- 목록: `data/photos.json` (172장) · 검수 기록: `data/photo-picks.json` · 화면: `/credits`
- 라이선스: 전부 **CC0 1.0**(상업 사용 가능, 표시 의무 없음 — 그래도 모든 사진에 작가·출처·라이선스 표시)
- 출처: Openverse 경유 rawpixel 135장, StockSnap 37장. Unsplash/Pexels는 자동 접근을 막고 있고 API 키가 없어 쓰지 못함
- 이미지 파일은 저장소·서버에 없음. 원본 호스트의 비율 유지 리사이즈본을 그대로 불러옴(크롭·보정 없음)
- 분류는 한 장씩 눈으로 보고 정함. 한국 현장·로고·사람 중심 사진은 제외
- 빈 칸: 미드센추리 욕실·현관 0장. 스타일별 13~28장으로 고르지 않음
- 한계: 스타일 분류는 제 판단이라 전문가 눈에는 어긋나는 사진이 있을 수 있음. 일부는 실제 촬영이 아닌 연출·렌더 이미지일 가능성을 배제하지 못함

## 대표님이 하실 일

1. **운영 DB에 테이블 추가** (PR 머지 전): `psql "$DATABASE_URL" -f drizzle/0012_platform_consult_leads.sql`
2. **미리보기 DB 복구**: Neon 콘솔에서 미리보기용 브랜치 연결 문자열을 새로 받아 Vercel `interior-coach-deploy` → Preview `DATABASE_URL` 교체. 그 뒤 `psql "<새 연결 문자열>" -f drizzle/0012_platform_consult_leads.sql` 실행하고 다시 배포
3. **환경변수 추가** (Vercel, Production·Preview)
   - `LEAD_ADMIN_PASSWORD` — 관리자 화면 비밀번호(8자 이상)
   - `LEAD_NOTIFY_EMAIL` (+ 기존 `RESEND_API_KEY`) / `LEAD_NOTIFY_SLACK_WEBHOOK_URL` / `LEAD_NOTIFY_WEBHOOK_URL` 중 쓰실 것
   - `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID` — 광고·분석용
   - `NEXT_PUBLIC_SITE_URL` — 플랫폼을 올릴 주소
4. **도메인 결정**: 운영 주소가 `biz.interiorcoach.co.kr`(업체용)이라, 소비자 플랫폼을 어느 주소에 둘지 정해야 함. 루트를 플랫폼 홈으로 쓰려면 `PLATFORM_HOME_AT_ROOT=1`
5. **Unsplash 또는 Pexels API 키 발급**(무료) → `.env.local`에 `UNSPLASH_ACCESS_KEY` / `PEXELS_API_KEY`. 사진 품질·스타일 균형을 올리려면 필요
6. **문구 확인**: 개인정보처리방침(보유 기간 1년, 위탁업체, 보호책임자 연락처가 비어 있음), "영업일 1일 이내 연락", "계약을 강요하지 않습니다", 지역 랜딩의 서비스 설명, 스타일별 "견적 포인트" 설명
7. **서비스 지역**: 폼은 전국 17개 시도를 받고 지역 랜딩은 서울·경기·인천 44곳. 실제 시공 가능 지역과 다르면 알려 주세요
8. 광고 집행, 외부 게시, 검색엔진 등록은 하지 않았습니다

## 정해 둔 것 (바꾸려면 말씀해 주세요)

- 간편 견적은 기존 견적 엔진의 실속형~컴포트 등급 **직접 공사비** 범위(경비·이윤·부가세 제외). 상가는 숫자를 내지 않고 상담으로 연결
- 스타일 테스트 결과는 연락처를 남겨야 보임(건너뛰기 없음)
- 같은 번호 재신청은 막지 않고 저장한 뒤 관리자 화면에 "같은 번호 N건"으로 표시
- 관리자 화면은 SaaS 계정과 분리된 비밀번호 하나로 열림


---

# 2차 추가 (2026-12-05) — 사진을 대표가 직접 올리는 방식으로 교체

## 바뀐 것

- **기존 Openverse 사진 172장 전부 삭제.** 자동 수집 스크립트(`scripts/fetch-photos.mjs`)와 검수 기록도 삭제. Behance·Unsplash·Pexels 등에서 자동으로 가져오는 코드는 없음
- **관리자 사진 올리기** `/lead-admin/photos` (기존 `LEAD_ADMIN_PASSWORD` 로 보호): 여러 장 선택, 사진마다 스타일·공간·제목, 출처 링크·작가·사용 허락 여부(선택), 공개/숨김·수정·삭제
- 이미지는 Vercel Blob, 목록은 새 테이블 `platform_photos`. 올릴 때 비율 유지 리사이즈(폭 480·960·1600 WebP)
- **대체 경로**: `photos/inbox/` 에 파일을 넣고 `node scripts/import-photos.mjs` → 저장소 파일로 등록(`photos/README.md`)
- 사진 0장이어도 홈·갤러리·스타일·공간 랜딩·스타일 테스트가 빈 상태 안내 + 상담 버튼으로 뜸. 화면의 사진 수는 실제 수를 따름
- `/credits` 는 올린 사진의 출처·작가 목록. 사진 상세에도 출처·작가가 있으면 표시

## 첫 사진 등록 결과

대표 회사 사이트 두 곳에서 원본을 내려받아 inbox 경로로 **148장** 등록했습니다(미리보기에서 Blob 없이 바로 보임).

| 출처로 기록한 주소 | 장수 |
|---|---|
| https://www.smalltable.co.kr/ | 33 |
| https://www.interiorcoach.co.kr/ | 115 |

- 내려받은 파일 189장(smalltable 36, interiorcoach 153) → 같은 사진 중복 35장 제거 → 154장 → 6장 제외(외관 3, 사람이 보이는 사진 2, 손잡이 클로즈업 1) → 148장
- 두 사이트 모두 하위 포트폴리오·시공사례 페이지가 따로 없어 메인 페이지의 사진이 전부입니다(smalltable 의 `/apply`, interiorcoach 의 `/qna.html` `/pricing.html` `/partner.html` 에는 공간 사진 없음)
- 작가는 모두 "스몰테이블", 사용 허락 "확인"으로 기록. 스타일은 한 장씩 보고 정했고 공간은 사이트의 분류를 따름(서재는 거실로)
- 분포: 재팬디 39, 모던 37, 미니멀 33, 호텔식 27, 미드센추리 10, 인더스트리얼 2, **북유럽·클래식 0** / 상업공간 76, 거실 26, 주방 21, 침실 11, 현관 11, 욕실 3

## 꼭 확인하실 것 — "시공 사례" 표현

- smalltable.co.kr 의 사진 36장 중 **35장이 interiorcoach.co.kr 의 "스타일 레퍼런스" 사진과 같은 이미지**입니다(나머지 1장만 smalltable 에만 있음)
- interiorcoach.co.kr 은 이 사진들을 "참고용 레퍼런스이며, 특정 업체의 시공 사례가 아닙니다"라고 안내하고, smalltable.co.kr 은 같은 사진에 "스몰테이블 시공 사례"라고 적어 두었습니다
- 실제 준공 사진인지 제가 확인할 수 없어, 지시하신 "스몰테이블 시공 사례" 대신 **"스몰테이블이 제안하는 인테리어 스타일" / "스몰테이블 스타일 제안"** 으로 문구를 잡았고, 바닥글에 "스타일 방향을 잡기 위한 참고 이미지"라고 적었습니다. 실제 시공 사진이 맞다면 알려 주세요. 문구는 `src/app/[locale]/(platform)/ideas/page.tsx` 와 `src/components/platform/PlatformChrome.tsx` 두 곳입니다
- smalltable.co.kr 의 "Inspiration" 영역 사진 18장은 외부 이미지 생성 서비스(higgsfield.ai) 주소로 걸려 있어 등록하지 않았습니다

## 검증

| 항목 | 결과 |
|---|---|
| 업로드 3장 → 갤러리·상세·출처 화면 노출 → 숨김(갤러리에서 빠지고 상세 404) → 태그 수정 → 삭제(파일도 삭제) | 로컬 임시 DB에서 브라우저로 확인. 캡처 `docs/platform/screenshots/11~17` |
| 로그인 없이 업로드 API 호출 | 401 |
| 사진 0장 빈 상태 (홈·갤러리·스타일·스타일 테스트·출처) | 확인. 캡처 `21~25` |
| 등록한 148장으로 홈·갤러리·상세·스타일 테스트 | 확인. 캡처 `18~20c` |
| **Vercel Blob 실제 업로드** | **확인 못 함** — 이 컴퓨터에 유효한 토큰이 없어 로컬 디스크 저장으로만 검증 |
| 타입 검사·새 파일 린트·운영 빌드 | 통과 |
| 테스트 | 399개 중 395개 통과. 실패 4개는 1차와 같은, 이번 변경과 무관한 파일 |

## 대표님이 하실 일 (2차 추가분)

1. **Vercel Blob 연결**: Vercel → Storage → Blob 저장소를 `interior-coach-deploy` 에 연결해 `BLOB_READ_WRITE_TOKEN` 이 Production·Preview 에 들어가게 하기 (Preview 에는 이미 값이 있으나 동작 여부는 미확인)
2. **새 마이그레이션 적용** (운영·미리보기 DB 각각): `psql "$DATABASE_URL" -f drizzle/0013_platform_photos.sql`
3. 위 두 가지 전에는 관리자 업로드가 안내 문구만 보여 주고, 사진은 `photos/inbox` 경로로만 넣을 수 있습니다
4. Behance 등 다른 작가의 작업물은 **작가 허락을 받은 것만** 올려 주세요. 허락 여부 체크는 선택 항목이라 시스템이 막지 않습니다
5. 북유럽·클래식 스타일과 욕실 사진이 없거나 적습니다. 해당 사진을 올리면 랜딩과 스타일 테스트가 채워집니다

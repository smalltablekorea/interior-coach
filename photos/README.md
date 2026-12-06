# 갤러리 사진 넣기 (대체 경로)

기본 방법은 관리자 화면 `/lead-admin/photos` 에서 올리는 것입니다(Vercel Blob + DB 필요).
Blob 이나 DB 가 아직 없을 때는 이 폴더로 넣을 수 있습니다.

1. 사진 파일을 `photos/inbox/` 에 넣습니다 (JPG·PNG·WebP).
2. 파일 이름을 `<스타일>_<공간>_<제목>.jpg` 로 짓거나, `photos/inbox/meta.json` 에 정보를 적습니다.
   - 스타일: `modern` `minimal` `japandi` `nordic` `midcentury` `classic` `industrial` `hotel`
   - 공간: `living` `kitchen` `bathroom` `bedroom` `entry` `commercial`
   ```json
   {
     "*": { "author": "스몰테이블", "permissionConfirmed": true },
     "IMG_0012.jpg": { "style": "modern", "space": "kitchen", "title": "화이트 주방", "sourceUrl": "https://…" }
   }
   ```
3. `node scripts/import-photos.mjs` (미리 보려면 `--dry`)
4. 바뀐 `data/photos.json` 과 `public/platform-photos/` 를 커밋하고 배포합니다.

사진은 비율을 유지한 채 웹용 크기(폭 480·960·1600)로만 줄이고 자르지 않습니다.
원본은 `photos/done/` 으로 옮겨지며 저장소에는 올라가지 않습니다.
사진을 빼려면 `data/photos.json` 에서 그 항목을 지우고 같은 id 의 파일을 `public/platform-photos/` 에서 지웁니다.

다른 작가의 작업물(예: Behance)은 작가의 허락을 받은 것만 넣고, `sourceUrl` 과 `author` 를 적어 주세요.
이 저장소에는 다른 사이트의 사진을 자동으로 가져오는 기능이 없습니다.

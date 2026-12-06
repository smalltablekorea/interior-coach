/** 구조화 데이터. `<` 를 이스케이프해 스크립트 태그가 조기 종료되지 않게 한다. */
export default function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

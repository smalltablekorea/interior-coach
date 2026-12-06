import { platformMetadata } from "@/lib/platform/seo";

export const metadata = platformMetadata({
  title: "개인정보처리방침",
  description: "인테리어코치 상담 신청 시 수집하는 개인정보의 항목, 이용 목적, 보유 기간, 제3자 제공 및 처리 위탁에 관한 안내입니다.",
  path: "/privacy",
});

const EFFECTIVE = "2026년 12월 5일";

export default function PrivacyPage() {
  const h2 = "mt-8 text-lg font-bold text-[var(--p-ink)]";
  const th = "border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-left font-semibold";
  const td = "border border-[var(--p-line)] px-3 py-2 align-top";
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 text-[15px] leading-relaxed text-[var(--p-body)] md:pt-10">
      <h1 className="text-2xl font-extrabold text-[var(--p-ink)] md:text-3xl">개인정보처리방침</h1>
      <p className="mt-3">
        스몰테이블(이하 &quot;회사&quot;)은 인테리어코치의 스타일 탐색·견적 상담 서비스(이하 &quot;서비스&quot;)를
        제공하면서 「개인정보 보호법」 등 관련 법령을 지키며, 이용자의 개인정보를 아래와 같이 처리합니다.
      </p>

      <h2 className={h2}>1. 수집하는 개인정보 항목과 수집 방법</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>구분</th>
              <th className={th}>항목</th>
              <th className={th}>수집 방법</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={td}>필수</td>
              <td className={td}>이름, 휴대폰 번호, 지역(시/도)</td>
              <td className={td} rowSpan={3}>
                이용자가 상담 신청 화면에 직접 입력
              </td>
            </tr>
            <tr>
              <td className={td}>선택</td>
              <td className={td}>
                시/구, 주거/상가 구분, 평형, 공사범위, 예산대, 희망 시기, 남기실 말씀, 저장한 무드보드 사진 목록,
                스타일 테스트 결과, 간편 견적 결과
              </td>
            </tr>
            <tr>
              <td className={td}>선택(마케팅)</td>
              <td className={td}>마케팅 정보 수신 동의 여부</td>
            </tr>
            <tr>
              <td className={td}>자동 수집</td>
              <td className={td}>유입경로(UTM 값, 이전 페이지 주소, 첫 방문 경로)</td>
              <td className={td}>상담 신청 시 함께 전송</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm">
        무드보드에 저장한 사진과 유입경로는 상담을 신청하기 전까지 이용자의 브라우저(로컬 저장소)에만 보관되며
        회사 서버로 전송되지 않습니다.
      </p>

      <h2 className={h2}>2. 개인정보의 이용 목적</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>인테리어 견적 상담 및 상담을 위한 연락</li>
        <li>상담 내용에 맞는 스타일·자재·견적 범위 안내</li>
        <li>유입경로 분석을 통한 서비스 개선</li>
        <li>(마케팅 수신에 동의한 경우에 한해) 인테리어 정보·이벤트 안내</li>
      </ul>

      <h2 className={h2}>3. 보유 및 이용 기간</h2>
      <p className="mt-3">
        상담 종료 후 1년간 보관한 뒤 지체 없이 파기합니다. 이용자가 동의를 철회하거나 삭제를 요청하면 즉시
        파기합니다. 다만 계약이 체결되어 관련 법령에 따라 보존해야 하는 경우에는 해당 법령이 정한 기간 동안
        보관합니다(예: 전자상거래법상 계약·대금결제 기록 5년).
      </p>

      <h2 className={h2}>4. 동의를 거부할 권리</h2>
      <p className="mt-3">
        이용자는 개인정보 수집·이용에 동의하지 않을 수 있습니다. 필수 항목에 동의하지 않으면 상담 신청이
        어렵습니다. 마케팅 정보 수신은 선택 사항이며, 동의하지 않아도 상담 신청에는 제한이 없습니다.
      </p>

      <h2 className={h2}>5. 제3자 제공</h2>
      <p className="mt-3">
        회사는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 상담은 회사(스몰테이블디자인그룹)가 직접
        진행합니다. 법령에 따른 요청이 있는 경우는 예외로 합니다.
      </p>

      <h2 className={h2}>6. 처리 위탁 및 국외 이전</h2>
      <p className="mt-3">서비스 운영을 위해 아래와 같이 개인정보 처리 업무를 위탁하고 있습니다.</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-sm">
          <thead>
            <tr>
              <th className={th}>수탁자</th>
              <th className={th}>위탁 업무</th>
              <th className={th}>이전 국가·시점</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={td}>Vercel Inc.</td>
              <td className={td}>웹 서비스 호스팅</td>
              <td className={td}>미국 등 · 상담 신청 시 네트워크를 통해 전송</td>
            </tr>
            <tr>
              <td className={td}>Neon Inc. (Databricks)</td>
              <td className={td}>상담 신청 데이터베이스 보관</td>
              <td className={td}>데이터베이스 소재 리전 · 상담 신청 시</td>
            </tr>
            <tr>
              <td className={td}>Resend / Slack (설정한 경우)</td>
              <td className={td}>신규 상담 알림 발송</td>
              <td className={td}>미국 · 상담 신청 시</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm">수탁자는 위탁받은 업무 범위 안에서만 개인정보를 처리하며, 보유 기간은 위 3항과 같습니다.</p>

      <h2 className={h2}>7. 쿠키 및 분석 도구</h2>
      <p className="mt-3">
        서비스 개선과 광고 성과 측정을 위해 Google Analytics, Meta 픽셀을 사용할 수 있습니다. 이 도구들은 쿠키로
        방문 기록을 수집하며, 브라우저 설정에서 쿠키 저장을 거부할 수 있습니다.
      </p>

      <h2 className={h2}>8. 이용자의 권리</h2>
      <p className="mt-3">
        이용자는 언제든지 자신의 개인정보에 대한 열람, 정정, 삭제, 처리 정지, 동의 철회를 요청할 수 있습니다.
        아래 연락처로 요청하시면 지체 없이 처리합니다.
      </p>

      <h2 className={h2}>9. 안전성 확보 조치</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>전송 구간 암호화(HTTPS)</li>
        <li>상담 신청 목록에 대한 접근 통제(비밀번호 보호, 접근 권한 최소화)</li>
        <li>비밀값의 환경변수 분리 관리</li>
      </ul>

      <h2 className={h2}>10. 개인정보 보호책임자</h2>
      <p className="mt-3">
        스몰테이블 대표 (개인정보 보호책임자)
        <br />
        주소: 서울 강남구 언주로138길 13 4층
        <br />
        사업자등록번호: 511-27-58367
        <br />
        문의: 상담 신청 시 안내받은 연락처 또는 위 주소로 서면 요청
      </p>

      <h2 className={h2}>11. 고지 의무</h2>
      <p className="mt-3">
        이 방침은 {EFFECTIVE}부터 적용됩니다. 내용이 바뀌는 경우 시행 7일 전에 이 화면에 공지합니다.
      </p>
    </div>
  );
}

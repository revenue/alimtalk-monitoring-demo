# SaveTax · NotifyOps — 데모

알림톡 모니터링 백오피스 v2 의 **프론트엔드 데모**. mock 데이터로만 동작하며 외부 API/DB 연동은 없습니다.

> **운영자용 매뉴얼**: [MANUAL.md](./MANUAL.md) — 화면별 사용법 / 시나리오별 가이드 / statusCode 빠른 참조 / FAQ.

## 빠른 시작

```sh
bun install
bun run dev
# http://localhost:3000
```

## 화면

사이드바 8개 메뉴 모두 동작합니다.

- `/` 시간 단위 관제 (메인) — KPI 8개, 시간대별 차트, 퍼널 헬스, 시간대별 상세 테이블, 메시지 drawer
- `/funnels` 예상결과 퍼널 — 9개 퍼널 카드, 카테고리 필터, 퍼널 상세
- `/templates` 템플릿 할당 현황 — 검색·필터·CSV·템플릿 미리보기 drawer
- `/messages` 메시지 검색·Slack — 다중 필터 검색 + Slack 알림 이력 탭
- `/alerts` 알림/장애 (Slack) — 배치 헬스, 임계값 정책, 최근 알림, 24h 타임라인
- `/funnel-settings` 퍼널 알림톡 세팅 — 조회 전용 정책 테이블
- `/groups` 발송 그룹 — placeholder
- `/failures` 실패 분석 — placeholder

## 스택

Vite + React 19 + Tailwind v4 + TanStack Router (file-based) + Recharts + Bun + Biome.

## 배포

GitHub repo 에 push 하면 Vercel 에서 import 한 번으로 자동 배포됩니다 (별도 환경변수 불필요).

## 데모 데이터

`src/data/mock.ts` — 결정적 PRNG 로 페이지 새로고침 시에도 동일한 데이터를 보여줍니다. 실제 운영 시에는 Solapi webhook + `/messages/v4/list` 폴링 결과를 백엔드에서 채우게 됩니다.

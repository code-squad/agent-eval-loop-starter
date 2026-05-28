# SaaS Admin Dashboard — Starter

소규모 SaaS 서비스의 운영자 대시보드 풀스택 앱입니다.

## 프로젝트 구조

```
agent-eval-loop-starter/
├── api/          # Express + SQLite 백엔드
├── web/          # React + Vite 프론트엔드
├── evals/        # 평가 harness
└── package.json  # 워크스페이스 루트
```

## 셋업

### 사전 요구사항

- Node.js 20 이상
- npm 10 이상

### 설치 및 실행

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 파일 생성
cp .env.example .env
# .env 파일을 열어 값을 채워 넣으세요.

# 3. 시드 데이터 생성
npm run seed

# 4. API 서버 실행 (api/ 디렉토리에서)
cd api && npm run dev

# 5. 웹 앱 실행 (별도 터미널, web/ 디렉토리에서)
cd web && npm run dev
```

기본적으로 API는 `http://localhost:3001`, 웹 앱은 `http://localhost:5173`에서 실행됩니다.

### 테스트

```bash
npm test
```

### 타입 검사 / 린트

```bash
npm run typecheck
npm run lint
```

### 시드 데이터 초기화

```bash
npm run reset && npm run seed
```

## API 인증

모든 API 엔드포인트는 `Authorization: Bearer <ADMIN_TOKEN>` 헤더를 요구합니다.  
`.env`의 `ADMIN_TOKEN` 값을 사용하세요.

## 기술 스택

- **백엔드**: Express, better-sqlite3, TypeScript
- **프론트엔드**: React, Vite, Tailwind CSS, shadcn/ui
- **테스트**: vitest, @testing-library/react, supertest

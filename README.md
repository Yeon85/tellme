# WebRTC 비디오 통화 애플리케이션

완전히 작동하는 WebRTC 기반 비디오 통화 애플리케이션입니다.

## 기능

- ✅ 실시간 비디오/오디오 통화
- ✅ WebSocket 기반 시그널링 서버
- ✅ 비디오/오디오 토글 기능
- ✅ 자동 ICE 후보 교환
- ✅ 현대적인 UI 디자인
- ✅ 연결 상태 표시

## 설치 방법

1. 의존성 설치:
```bash
npm install
```

## 실행 방법

### 로컬 개발

1. 서버 시작:
```bash
npm start
```

또는 개발 모드 (자동 재시작):
```bash
npm run dev
```

2. 브라우저에서 접속:
- 로컬: `http://localhost:3000`

### 프로덕션 배포

**상세한 배포 가이드는 [DEPLOY.md](./DEPLOY.md)를 참고하세요.**

1. 환경 변수 설정:
```bash
cp .env.example .env
# .env 파일을 편집하여 설정
```

2. HTTPS 설정 (프로덕션 필수):
- Let's Encrypt 또는 자체 SSL 인증서 사용
- `.env` 파일에 인증서 경로 설정

3. PM2로 서버 실행:
```bash
npm install -g pm2
npm run pm2:start
```

4. 사용 방법:
   - 첫 번째 브라우저/탭: "비디오 시작" → "통화 시작"
   - 두 번째 브라우저/탭: "비디오 시작" → 자동으로 통화 연결됨

## 기술 스택

- **Frontend**: HTML5, CSS3, JavaScript (WebRTC API)
- **Backend**: Node.js, Express, WebSocket (ws)

## 주요 파일

- `index.html`: 클라이언트 UI 및 WebRTC 로직
- `server.js`: WebSocket 시그널링 서버 (HTTPS 지원)
- `package.json`: 프로젝트 의존성
- `ecosystem.config.js`: PM2 프로세스 매니저 설정
- `.env.example`: 환경 변수 예시 파일
- `DEPLOY.md`: 상세한 프로덕션 배포 가이드

## 네트워크 요구사항

- STUN 서버: Google의 공개 STUN 서버 사용
- TURN 서버: 필요시 추가 설정 가능 (NAT 환경에서)

## 브라우저 호환성

- Chrome/Edge (권장)
- Firefox
- Safari (일부 제한)

## 주의사항

- **프로덕션 환경에서는 HTTPS가 필수입니다** (WebRTC 요구사항)
- 비디오/오디오 접근 권한이 필요합니다
- 두 개의 브라우저 창/탭이 필요합니다 (또는 다른 기기)
- 방화벽에서 WebSocket 포트를 열어야 합니다

## 프로덕션 배포

자세한 배포 가이드는 [DEPLOY.md](./DEPLOY.md) 파일을 참고하세요.

주요 내용:
- HTTPS/SSL 인증서 설정
- PM2 프로세스 매니저 설정
- Nginx 리버스 프록시 설정
- 방화벽 및 보안 설정


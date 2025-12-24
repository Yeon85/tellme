# 프로덕션 배포 가이드

## 1. 서버 준비

### Ubuntu/Debian 서버 예시

```bash
# Node.js 설치 (v18 이상)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# PM2 설치 (프로세스 매니저)
sudo npm install -g pm2

# Git 설치 (선택사항)
sudo apt-get install -y git
```

## 2. 프로젝트 배포

```bash
# 프로젝트 디렉터리로 이동
cd /var/www  # 또는 원하는 경로

# 프로젝트 클론 또는 업로드
git clone <your-repo> webrtc-app
# 또는 파일 업로드

cd webrtc-app

# 의존성 설치
npm install --production
```

## 3. 환경 변수 설정

```bash
# .env 파일 생성
cp .env.example .env
nano .env
```

`.env` 파일 내용:
```env
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
DOMAIN=yourdomain.com
```

## 4. HTTPS 설정 (권장)

WebRTC는 프로덕션 환경에서 HTTPS가 필수입니다.

### Let's Encrypt 사용 (무료 SSL)

```bash
# Certbot 설치
sudo apt-get update
sudo apt-get install -y certbot

# SSL 인증서 발급
sudo certbot certonly --standalone -d yourdomain.com

# 인증서 경로 확인
sudo ls -la /etc/letsencrypt/live/yourdomain.com/
```

`.env` 파일에 추가:
```env
SSL_KEY=/etc/letsencrypt/live/yourdomain.com/privkey.pem
SSL_CERT=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
```

**중요**: 인증서 파일 읽기 권한 설정
```bash
sudo chmod 644 /etc/letsencrypt/live/yourdomain.com/privkey.pem
sudo chmod 644 /etc/letsencrypt/live/yourdomain.com/fullchain.pem
```

또는 Node.js 사용자에게 읽기 권한 부여:
```bash
sudo chown -R $USER:$USER /etc/letsencrypt/live/yourdomain.com/
```

### 자체 인증서 사용

인증서 파일을 서버에 업로드하고 `.env`에 경로 설정:
```env
SSL_KEY=/path/to/private.key
SSL_CERT=/path/to/certificate.crt
```

## 5. PM2로 서버 실행

```bash
# 로그 디렉터리 생성
mkdir -p logs

# PM2로 서버 시작
npm run pm2:start

# 또는 직접 실행
pm2 start ecosystem.config.js --env production

# 서버 상태 확인
pm2 status

# 로그 확인
pm2 logs webrtc-server

# 서버 재시작
npm run pm2:restart
```

## 6. 방화벽 설정

```bash
# UFW 사용 예시
sudo ufw allow 3000/tcp
sudo ufw allow 80/tcp    # HTTP (Let's Encrypt 인증용)
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

## 7. Nginx 리버스 프록시 설정 (선택사항)

Nginx를 사용하여 80/443 포트로 프록시 설정:

```nginx
# /etc/nginx/sites-available/webrtc
server {
    listen 80;
    server_name yourdomain.com;
    
    # Let's Encrypt 인증용
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    # HTTP to HTTPS 리다이렉트
    location / {
        return 301 https://$server_name$request_uri;
    }
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # WebSocket 업그레이드
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# 설정 활성화
sudo ln -s /etc/nginx/sites-available/webrtc /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

이 경우 `.env`에서 `PORT=3000`으로 설정하고 Nginx가 외부 포트를 처리합니다.

## 8. 자동 재시작 설정

```bash
# PM2를 시스템 부팅 시 자동 시작
pm2 startup
pm2 save
```

## 9. SSL 인증서 자동 갱신 (Let's Encrypt)

```bash
# Crontab에 추가
sudo crontab -e

# 다음 줄 추가 (매월 1일 새벽 3시에 갱신)
0 3 1 * * certbot renew --quiet && pm2 restart webrtc-server
```

## 10. 모니터링

```bash
# PM2 모니터링 대시보드
pm2 monit

# 서버 상태 확인
pm2 status
pm2 info webrtc-server

# 로그 실시간 확인
pm2 logs webrtc-server --lines 100
```

## 문제 해결

### 포트가 이미 사용 중인 경우
```bash
sudo lsof -i :3000
# 프로세스 종료 후 재시작
```

### 권한 오류
```bash
# Node.js 사용자에게 적절한 권한 부여
sudo chown -R $USER:$USER /var/www/webrtc-app
```

### WebSocket 연결 실패
- 방화벽에서 WebSocket 포트 열기
- Nginx 설정에서 WebSocket 업그레이드 확인
- SSL 인증서 경로 확인

## 보안 체크리스트

- [ ] HTTPS 사용 (프로덕션 필수)
- [ ] 방화벽 설정 완료
- [ ] .env 파일 보안 (git에 커밋하지 않기)
- [ ] SSL 인증서 자동 갱신 설정
- [ ] 정기적인 보안 업데이트


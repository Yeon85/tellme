const express = require('express');
const http = require('http');
const https = require('https');
const fs = require('fs');
const WebSocket = require('ws');
const path = require('path');
require('dotenv').config();

const app = express();

// HTTPS 설정 (프로덕션 환경)
let server;
let wss;

if (process.env.NODE_ENV === 'production' && process.env.SSL_KEY && process.env.SSL_CERT) {
    // HTTPS 서버 생성
    const options = {
        key: fs.readFileSync(process.env.SSL_KEY),
        cert: fs.readFileSync(process.env.SSL_CERT)
    };
    server = https.createServer(options, app);
    wss = new WebSocket.Server({ server });
    console.log('HTTPS 서버 모드로 실행 중');
} else {
    // HTTP 서버 (개발 환경)
    server = http.createServer(app);
    wss = new WebSocket.Server({ server });
    console.log('HTTP 서버 모드로 실행 중 (개발)');
}

// 보안 헤더 설정
app.use((req, res, next) => {
    // CORS 설정
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    
    // 보안 헤더
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'DENY');
    res.header('X-XSS-Protection', '1; mode=block');
    
    if (process.env.NODE_ENV === 'production') {
        // HTTPS 강제 (프로덕션)
        res.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    
    next();
});

// 정적 파일 서빙
app.use(express.static(path.join(__dirname)));

// WebSocket 연결 관리
const clients = new Map();
let clientIdCounter = 0;

wss.on('connection', (ws) => {
    const clientId = ++clientIdCounter;
    clients.set(clientId, ws);
    
    console.log(`클라이언트 ${clientId} 연결됨 (총 ${clients.size}명)`);

    // 클라이언트에게 ID 전송
    ws.send(JSON.stringify({
        type: 'connection',
        clientId: clientId
    }));

    // 다른 클라이언트들에게 새 사용자 알림
    broadcastToOthers(clientId, {
        type: 'user-joined',
        clientId: clientId
    });

    // 메시지 수신 처리
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            console.log(`클라이언트 ${clientId}로부터 메시지 수신:`, data.type);

            // 다른 모든 클라이언트에게 메시지 브로드캐스트
            broadcastToOthers(clientId, data);
        } catch (error) {
            console.error('메시지 파싱 오류:', error);
        }
    });

    // 연결 종료 처리
    ws.on('close', () => {
        clients.delete(clientId);
        console.log(`클라이언트 ${clientId} 연결 종료 (남은 클라이언트: ${clients.size}명)`);

        // 다른 클라이언트들에게 사용자 나감 알림
        broadcastToOthers(clientId, {
            type: 'user-left',
            clientId: clientId
        });
    });

    // 오류 처리
    ws.on('error', (error) => {
        console.error(`클라이언트 ${clientId} 오류:`, error);
    });
});

// 다른 클라이언트들에게 메시지 브로드캐스트
function broadcastToOthers(senderId, message) {
    clients.forEach((client, id) => {
        if (id !== senderId && client.readyState === WebSocket.OPEN) {
            try {
                client.send(JSON.stringify(message));
            } catch (error) {
                console.error(`클라이언트 ${id}에게 메시지 전송 실패:`, error);
            }
        }
    });
}

// 루트 경로
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 서버 시작
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
    const protocol = process.env.NODE_ENV === 'production' && process.env.SSL_KEY ? 'https' : 'http';
    const hostname = HOST === '0.0.0.0' ? 'localhost' : HOST;
    
    console.log('='.repeat(50));
    console.log(`서버가 포트 ${PORT}에서 실행 중입니다`);
    console.log(`프로토콜: ${protocol.toUpperCase()}`);
    console.log(`환경: ${process.env.NODE_ENV || 'development'}`);
    console.log(`접속 URL: ${protocol}://${hostname}:${PORT}`);
    
    if (process.env.NODE_ENV === 'production') {
        console.log(`외부 접속: ${protocol}://${process.env.DOMAIN || 'YOUR_DOMAIN'}:${PORT}`);
    }
    console.log('='.repeat(50));
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM 신호 수신, 서버 종료 중...');
    server.close(() => {
        console.log('서버가 정상적으로 종료되었습니다');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT 신호 수신, 서버 종료 중...');
    server.close(() => {
        console.log('서버가 정상적으로 종료되었습니다');
        process.exit(0);
    });
});


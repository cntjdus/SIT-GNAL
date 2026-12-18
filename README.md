# 🚇 SIT:GNAL

> **Sit + Signal, 좌석 위에서 시작되는 작은 배려**
>
> IoT 기반 교통약자 배려석 모니터링 및 배려 요청 알림 서비스

## 📌 프로젝트 소개

**SIT:GNAL**은 대중교통 내 교통약자의 좌석 이용 과정에서 발생하는 불편함을 해결하기 위한 IoT 기반 서비스입니다.

아두이노 센서를 활용하여 좌석의 착석 여부를 감지하고, LED와 진동모터를 통해 교통약자의 배려 요청을 전달합니다. 모바일 웹에서는 좌석 상태, 알림 내역 및 하드웨어 작동 상태를 확인할 수 있습니다.

기술을 통해 직접적인 자리 양보 요청의 부담을 줄이고, 자발적인 배려 문화를 형성하는 것을 목표로 합니다.

## ✨ 주요 기능

| 기능 | 설명 |
| --- | --- |
| 좌석 착석 감지 | 조도센서를 활용한 좌석 착석 여부 감지 |
| 노약자 배려 요청 | 버튼 입력을 통한 배려 요청 및 노란색 LED 점등 |
| 임산부 배려 요청 | RFID/NFC 카드 태그 및 분홍색 LED 점등 |
| 진동 알림 | 진동모터를 통한 착석자 대상 배려 요청 전달 |
| 좌석 모니터링 | 모바일 웹을 통한 좌석 상태 확인 |
| 알림 센터 | 좌석 상태 변경 및 배려 요청 알림 확인 |
| 시스템 모니터링 | 센서 측정값 및 하드웨어 작동 상태 확인 |
| 다크 모드 | 전역 테마 변경 및 사용자 설정 유지 |

## 🛠️ Tech Stack

### Frontend

![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

### Backend

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)

### Hardware

![Arduino](https://img.shields.io/badge/Arduino-00878F?style=for-the-badge&logo=arduino&logoColor=white)
![C++](https://img.shields.io/badge/C++-00599C?style=for-the-badge&logo=cplusplus&logoColor=white)

### Design & Collaboration

![Figma](https://img.shields.io/badge/Figma-F24E1E?style=for-the-badge&logo=figma&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![Codex](https://img.shields.io/badge/Codex-000000?style=for-the-badge&logo=openai&logoColor=white)

## 🔌 Hardware Components

| 부품 | 역할 |
| --- | --- |
| Arduino | 센서 데이터 수집 및 장치 제어 |
| 조도센서 (CDS) | 좌석 착석 여부 감지 |
| Push Button | 노약자 배려 요청 |
| RFID/NFC Module | 임산부 카드 태그 감지 |
| NeoPixel LED | 좌석 및 배려 요청 상태 표시 |
| Vibration Motor | 착석자 대상 진동 알림 |

## 📱 Service Pages

| 페이지 | 경로 | 주요 기능 |
| --- | --- | --- |
| Home | `/` | 서비스 메인 화면 및 좌석 현황 |
| Seats | `/seats` | 좌석별 착석 및 배려 요청 상태 |
| Notifications | `/notifications` | 알림 내역 확인 |
| Settings | `/settings` | 사용자 환경 설정 및 다크 모드 |
| Monitoring | `/settings/monitoring` | 실시간 시스템 및 센서 상태 확인 |

## 🏗️ System Architecture

```mermaid
flowchart LR
    A[조도센서] --> D[Arduino]
    B[Button] --> D
    C[RFID/NFC] --> D
    D --> E[NeoPixel LED]
    D --> F[Vibration Motor]
    D -- USB Serial JSON --> G[Backend API<br/>FastAPI]
    G -- REST / WebSocket --> H[Mobile Web]
```

## 📂 Project Structure

```text
SIT-GNAL/
├── backend/          # FastAPI: 시리얼 수신, REST·WebSocket (backend/README.md)
│   ├── app/
│   └── tests/
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   ├── contexts/
    │   ├── data/
    │   ├── hooks/
    │   ├── pages/
    │   ├── services/
    │   ├── styles/
    │   ├── types/
    │   ├── App.tsx
    │   └── main.tsx
    └── package.json
```

## 🚀 Getting Started

### 의존성 설치

```bash
cd frontend
npm install
```

### 개발 서버 실행

```bash
npm run dev
```

### 프로덕션 빌드

```bash
npm run build
```

### 백엔드 실행

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000                        # 가짜 아두이노
SITGNAL_SERIAL_PORT=COM3 uvicorn app.main:app --port 8000        # 실제 아두이노
```

자세한 API와 시리얼 규격은 [backend/README.md](backend/README.md)를 참고하세요.

## 📊 Development Status

- [x] 서비스 기획 및 UI/UX 디자인
- [x] 프론트엔드 페이지 구현
- [x] 공용 컴포넌트 및 라우팅 구성
- [x] 전역 다크 모드 구현
- [x] Mock Data 기반 모니터링
- [ ] 아두이노 하드웨어 최종 구현 및 검증
- [x] 백엔드 API 구현 (시리얼 수신, REST, WebSocket, 가짜 아두이노)
- [x] 프론트엔드와 백엔드 API 연동
- [ ] 실시간 센서 데이터 연동
- [ ] 통합 테스트 및 배포

> 백엔드를 켜면 프론트엔드가 실시간 데이터를 표시하고, 꺼져 있으면 Mock Data로 동작합니다. 백엔드는 아두이노 없이도 같은 규격의 가짜 데이터로 실행할 수 있습니다.

<div align="center">

**Small Signal, Greater Consideration.**

작은 신호가 만드는 더 큰 배려, SIT:GNAL.

</div>

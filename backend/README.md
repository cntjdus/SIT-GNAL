# SIT:GNAL Backend

아두이노가 USB 시리얼로 보내는 JSON을 받아, 프론트엔드가 쓰는 데이터 형식(`frontend/src/types/*.js`)으로 바꿔 REST API와 WebSocket으로 내보냅니다.

```
Arduino ──USB Serial(JSON 한 줄, 0.1초)──▶ FastAPI ──REST / WebSocket──▶ React
```

아두이노가 없어도 같은 규격의 데이터를 만드는 **가짜 아두이노(mock)** 로 바로 실행됩니다. 프론트 개발과 시연 백업에 그대로 쓸 수 있습니다.

## 실행

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# 가짜 아두이노 (기본값)
uvicorn app.main:app --reload --port 8000

# 실제 아두이노
SITGNAL_SERIAL_PORT=/dev/cu.usbmodem1101 uvicorn app.main:app --port 8000   # macOS
set SITGNAL_SERIAL_PORT=COM3 && uvicorn app.main:app --port 8000            # Windows (cmd)
```

- 동작 확인: http://localhost:8000/api/health
- API 문서(자동 생성): http://localhost:8000/docs
- 아두이노 IDE의 시리얼 모니터가 열려 있으면 포트를 쓸 수 없습니다. 꼭 닫고 실행하세요.

### 배포된 서버에 실제 아두이노 값 보내기

배포된 백엔드(`https://sitgnal-backend.onrender.com`)는 `SITGNAL_SERIAL_PORT=remote`로 켜져 있어서 가짜 데이터를 만들지 않습니다. 아무도 값을 보내지 않으면 좌석은 연결 안 됨으로 표시됩니다.

아두이노를 USB로 꽂은 컴퓨터에서 백엔드를 켤 때 `SITGNAL_FORWARD_URL`을 넣으면, 시리얼로 받은 줄을 0.2초마다 배포된 서버의 `POST /api/ingest`로 보냅니다. 그러면 배포된 화면(`https://sit-gnal.vercel.app`)에 실제 값이 나옵니다.

```bash
set SITGNAL_SERIAL_PORT=COM3
set SITGNAL_FORWARD_URL=https://sitgnal-backend.onrender.com
uvicorn app.main:app --port 8000
```

Windows에서는 저장소 루트의 `run-arduino.bat`을 더블클릭하고 포트 이름만 입력하면 됩니다.

| 환경 변수 | 설명 |
| --- | --- |
| `SITGNAL_SERIAL_PORT` | `mock` 가짜 아두이노, `remote` 다른 컴퓨터가 보내 주는 값만 받음, 그 외에는 시리얼 포트 이름 |
| `SITGNAL_FORWARD_URL` | 시리얼로 받은 줄을 함께 보낼 백엔드 주소 |
| `SITGNAL_INGEST_TOKEN` | 넣으면 `/api/ingest`가 같은 값의 `X-Ingest-Token` 헤더를 요구함. 받는 쪽과 보내는 쪽에 같은 값을 넣음 |

테스트: `pip install -r requirements-dev.txt && pytest`

## 아두이노 시리얼 규격

115200 baud, 0.1초마다 JSON 한 줄. 그 외의 출력(디버그 문장 등)은 무시됩니다.

```json
{"t":12500,"light":235,"dist":12.4,"occupied":true,"request":"pregnant","state":"waiting","vib":true}
```

| 필드 | 값 | 설명 |
| --- | --- | --- |
| `t` | 정수 | `millis()` |
| `light` | 0~1023 | 조도센서 ADC 값 |
| `dist` | cm | 초음파 거리 |
| `occupied` | true / false | 펌웨어가 확정한 착석 여부 |
| `request` | `none` / `elderly` / `pregnant` | 요청 종류 (버튼 / 현재 펌웨어에서는 시리얼 테스트 명령 p) |
| `state` | `idle` / `waiting` / `available` | 펌웨어 상태 |
| `vib` | true / false | 지금 진동 모터가 켜져 있는지 |

펌웨어 동작 규칙(가짜 아두이노도 똑같이 동작):

- `idle`: LED·진동 꺼짐. 요청이 오면 착석 중이면 `waiting`, 공석이면 `available`
- `waiting`: 요청 색 점멸 + 진동(0.2초 두 번, 3초 간격, 최대 10초). 공석 감지 → `available`, 취소 버튼·30초 → `idle`
- `available`: 요청 색 점등, 진동 없음. 착석 감지·30초 → `idle`
- 요청 처리 중에는 새 요청을 무시

## API

| 메서드 | 경로 | 내용 |
| --- | --- | --- |
| GET | `/api/state` | 처음 화면을 열 때 필요한 전부: `seats`, `monitoring`, `notifications`, `serverTime` |
| GET | `/api/seats` | `SeatStatus[]` |
| GET | `/api/seats/01` | `SeatStatus` |
| GET | `/api/monitoring` | `SystemMonitoringData` (센서 기록 5분 포함) |
| GET | `/api/notifications` | `Notification[]` (최신순) |
| PATCH | `/api/notifications/{id}/read` | 알림 읽음 처리 |
| POST | `/api/notifications/read-all` | 전체 읽음 |
| POST | `/api/ingest` | 시리얼 줄 받기 `{"lines": ["{...}", ...]}` (remote일 때만) |
| POST | `/api/mock/action` | 가짜 아두이노 조작 `{"action": "sit" \| "leave" \| "elderly" \| "pregnant" \| "cancel"}` (mock일 때만) |
| GET | `/api/health` | 연결 상태, 받은/버린 프레임 수 |
| WS | `/ws` | 실시간 업데이트 (아래) |

### WebSocket `/ws`

접속하자마자 `snapshot`을 한 번 보내고, 이후 바뀔 때마다 메시지를 보냅니다.

| `type` | 언제 | `data` |
| --- | --- | --- |
| `snapshot` | 접속 직후 | `/api/state`와 같음 |
| `seat` | 착석·요청·상태·진동·연결이 바뀔 때 | `SeatStatus` |
| `telemetry` | 1초마다 | `controller`, `readings`(센서별 최신값과 `chartDomain`), `seat`, `detections`, `output`, `currentState`, `events` |
| `notification` | 새 알림이 생길 때 | `Notification` |

`telemetry.readings`의 값을 각 센서 `history` 끝에 붙이고, 5분(301개)을 넘으면 앞에서 지우면 됩니다.

### 프론트 연동

프론트는 `frontend/src/hooks/useBackend.js`에서 `/ws`에 접속해 좌석·모니터링·알림을 받습니다. 개발 서버(`npm run dev`)는 `/api`와 `/ws`를 `localhost:8000`으로 넘기도록 설정되어 있습니다(`frontend/vite.config.js`). 백엔드에 연결하지 못하면 프론트엔드가 재연결 상태를 표시합니다. 이미 받은 데이터는 마지막 수신 데이터로 표시합니다.

두 터미널에서 각각 실행하면 됩니다.

```bash
cd backend && uvicorn app.main:app --port 8000
cd frontend && npm run dev          # http://localhost:5173
```

## 설정 (환경 변수)

| 변수 | 기본값 | 설명 |
| --- | --- | --- |
| `SITGNAL_SERIAL_PORT` | `mock` | 시리얼 포트 이름. `mock`이면 가짜 아두이노 |
| `SITGNAL_BAUD` | `115200` | |
| `SITGNAL_CONTROLLER` | `Arduino Uno` | 모니터링 화면에 표시할 보드 이름 |
| `SITGNAL_LIGHT_THRESHOLD` | `180` | 조도 임계값 (펌웨어 값과 맞추기) |
| `SITGNAL_DISTANCE_THRESHOLD` | `20` | 거리 임계값 cm (펌웨어 값과 맞추기) |
| `SITGNAL_LED_BRIGHTNESS` | `72` | 요청 중 LED 밝기 % (펌웨어 `setBrightness`와 맞추기) |
| `SITGNAL_CONNECTION_TIMEOUT` | `2` | 이 초 동안 데이터가 없으면 "연결 끊김" |
| `SITGNAL_MOCK_AUTOPLAY` | `1` | `0`이면 가짜 아두이노가 시나리오를 스스로 돌리지 않음 |
| `SITGNAL_RECORD_CSV` | (없음) | 파일 경로를 넣으면 받은 프레임을 CSV로 저장 (임계값 측정용) |
| `SITGNAL_CORS_ORIGINS` | `http://localhost:5173,...` | 프론트 주소 |

## 구조

```
backend/
├── app/
│   ├── config.py     # 환경 변수
│   ├── protocol.py   # 시리얼 JSON 규격 검사
│   ├── store.py      # 프레임 → SeatStatus·모니터링·알림 변환
│   ├── sources.py    # 시리얼 읽기 스레드, 가짜 아두이노, 펌웨어 상태 머신
│   └── main.py       # FastAPI (REST + WebSocket)
└── tests/            # pytest
```

알려진 한계: 조도와 거리만으로 판단하므로 가방과 사람을 구분하지 못합니다. 알림은 서버 메모리에만 있어서 서버를 다시 켜면 비워집니다.

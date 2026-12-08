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
| `request` | `none` / `elderly` / `pregnant` | 요청 종류 (버튼 / 등록된 NFC 카드) |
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

### 프론트 연동할 때 바꿀 것

1. **목업 대신 API 사용**: `App.jsx`의 `mockSeatData`, `mockNotificationData` 자리를 `/api/state` + `/ws`로 받은 값으로 바꿉니다. `useSystemMonitoring`의 데모 타이머 대신 `telemetry` 메시지를 쓰면 됩니다.
2. **`ledMode: "solid"` 처리**: 요청은 있는데 좌석이 비어 있는 `available` 상태는 LED가 깜빡이지 않고 켜져 있어서 `ledMode`가 `"solid"`로 옵니다. 지금 프론트는 `"breathing"`일 때만 불빛을 그리므로(`hasPinkSignal`, `SeatStatusCard`, `MonitoringDetails`), `"solid"`도 켜진 것으로 처리해야 합니다.
3. **노란색 요청**: 프론트는 지금 핑크(임산부)만 그리고 있습니다. `priorityRequest: "elderly"`일 때 노란색 불빛도 필요합니다.
4. **개발 서버 프록시** (`frontend/vite.config.js`):

   ```js
   server: {
     proxy: {
       '/api': 'http://localhost:8000',
       '/ws': { target: 'ws://localhost:8000', ws: true },
     },
   },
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

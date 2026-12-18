"""환경 변수로 바꿀 수 있는 설정값."""
from __future__ import annotations

import os
from dataclasses import dataclass


def _float(name: str, default: float) -> float:
    return float(os.environ.get(name, default))


def _int(name: str, default: int) -> int:
    return int(os.environ.get(name, default))


@dataclass(frozen=True)
class Settings:
    # "mock"이면 가짜 아두이노, "remote"이면 다른 컴퓨터가 /api/ingest로 보내 주는 데이터만 받는다.
    # 그 외에는 시리얼 포트 이름 (예: COM3, /dev/cu.usbmodem1101)
    serial_port: str = os.environ.get("SITGNAL_SERIAL_PORT", "mock")
    baud_rate: int = _int("SITGNAL_BAUD", 115200)
    controller_name: str = os.environ.get("SITGNAL_CONTROLLER", "Arduino Uno")
    seat_id: str = os.environ.get("SITGNAL_SEAT_ID", "01")

    # 화면 표시에 쓰는 임계값. 펌웨어에 넣은 값과 같게 맞춘다.
    light_threshold: float = _float("SITGNAL_LIGHT_THRESHOLD", 180)
    distance_threshold: float = _float("SITGNAL_DISTANCE_THRESHOLD", 20)

    # 요청 중일 때 LED 밝기(%). 펌웨어의 setBrightness 값과 맞춘다.
    led_brightness: int = _int("SITGNAL_LED_BRIGHTNESS", 72)

    # 그래프용 기록: 1초에 한 점, 5분 보관
    history_interval: float = _float("SITGNAL_HISTORY_INTERVAL", 1.0)
    history_seconds: int = _int("SITGNAL_HISTORY_SECONDS", 300)

    # 이 시간 동안 데이터가 안 오면 연결 끊김으로 본다
    connection_timeout: float = _float("SITGNAL_CONNECTION_TIMEOUT", 2.0)
    max_notifications: int = _int("SITGNAL_MAX_NOTIFICATIONS", 100)

    # 가짜 아두이노가 시나리오를 스스로 반복할지 여부
    mock_autoplay: bool = os.environ.get("SITGNAL_MOCK_AUTOPLAY", "1") != "0"

    # 값을 넣으면 받은 프레임을 CSV로 저장 (데이터 수집용)
    record_csv: str | None = os.environ.get("SITGNAL_RECORD_CSV") or None

    # 값을 넣으면 시리얼로 받은 줄을 그 주소의 백엔드(/api/ingest)로도 보낸다. 예: https://sitgnal-backend.onrender.com
    forward_url: str | None = os.environ.get("SITGNAL_FORWARD_URL") or None
    # 값을 넣으면 /api/ingest가 같은 값의 X-Ingest-Token 헤더를 요구한다 (보내는 쪽도 같은 값을 쓴다)
    ingest_token: str | None = os.environ.get("SITGNAL_INGEST_TOKEN") or None

    # 프론트 개발 서버 주소 (쉼표로 여러 개)
    cors_origins: tuple[str, ...] = tuple(
        o.strip() for o in os.environ.get(
            "SITGNAL_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",") if o.strip()
    )

    @property
    def is_mock(self) -> bool:
        return self.serial_port.lower() == "mock"

    @property
    def is_remote(self) -> bool:
        return self.serial_port.lower() == "remote"


settings = Settings()

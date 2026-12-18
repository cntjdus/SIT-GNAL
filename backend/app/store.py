"""아두이노 프레임을 받아 프론트가 쓰는 데이터 형식으로 바꾸고, 알림을 만든다.

프론트 타입 정의(frontend/src/types/*.js)와 필드 이름을 그대로 맞춘다.
이 객체는 이벤트 루프 한 곳에서만 호출한다(스레드 안전하지 않음).
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass
from datetime import datetime, timezone
from itertools import count
from typing import Any, Callable

from .config import Settings
from .protocol import Frame

Listener = Callable[[dict[str, Any]], None]

STATE_NAMES = {"idle": "IDLE", "waiting": "REQUEST_WAITING", "available": "AVAILABLE"}
LED_MODES = {"idle": None, "waiting": "breathing", "available": "solid"}
REQUEST_LABELS = {"elderly": "노약자", "pregnant": "임산부"}
# 펌웨어는 0.2초짜리 펄스를 3초마다 보낸다. 화면에서는 펄스 사이에도 "작동 중"으로 보이게 유지한다.
VIBRATION_HOLD = 3.5


def iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class Reading:
    timestamp: str
    value: float


class SeatStore:
    def __init__(self, settings: Settings, clock: Callable[[], datetime] = utcnow):
        self.s = settings
        self.clock = clock
        self.is_demo = settings.is_mock

        self.connection = "connecting"
        self.frame: Frame | None = None
        self.last_frame_at: datetime | None = None
        self.seat_updated_at: datetime | None = None
        self.requested_at: datetime | None = None
        self.occupied_at: datetime | None = None
        self.last_vib_at: datetime | None = None
        self.vibration_active: bool | None = None

        limit = int(settings.history_seconds / settings.history_interval) + 1
        self.history: dict[str, deque[Reading]] = {
            "light": deque(maxlen=limit),
            "distance": deque(maxlen=limit),
        }
        self.last_history_at: datetime | None = None

        self.notifications: deque[dict[str, Any]] = deque(maxlen=settings.max_notifications)
        self._ids = count(1)
        self.listeners: list[Listener] = []
        self.frames_received = 0
        self.frames_rejected = 0

    # ------------------------------------------------------------------ 입력
    def apply(self, frame: Frame) -> None:
        """새 프레임 하나를 반영한다."""
        now = self.clock()
        prev = self.frame
        self.frame = frame
        self.last_frame_at = now
        self.frames_received += 1

        if self.connection != "connected":
            self._set_connection("connected", now)

        if frame.vib:
            self.last_vib_at = now
        vibration = frame.state == "waiting" and self.last_vib_at is not None and (
            now - self.last_vib_at).total_seconds() <= VIBRATION_HOLD
        seat_changed = prev is None or (
            prev.occupied != frame.occupied
            or prev.request != frame.request
            or prev.state != frame.state
            or vibration != self.vibration_active
        )
        self.vibration_active = vibration

        if prev is None:
            if frame.occupied:
                self.occupied_at = now
            if frame.request != "none":
                self.requested_at = now
        else:
            if frame.occupied != prev.occupied:
                if frame.occupied:
                    self.occupied_at = now
                    self._notify("seat_occupied", f"스마트 배려석 {self.s.seat_id}에 착석했어요",
                                 "착석이 감지되었습니다.", now)
                else:
                    self.occupied_at = None
                    self._notify("seat_available", f"스마트 배려석 {self.s.seat_id}이 비었어요",
                                 "현재 이용 가능 여부를 확인해 주세요.", now)
            if frame.request != prev.request:
                if prev.request == "none":
                    self.requested_at = now
                    if frame.request == "pregnant":
                        self._notify("pregnant_request", "임산부 요청이 감지되었어요",
                                     "등록된 카드가 인식되어 핑크색 LED가 켜졌습니다.", now)
                    else:
                        self._notify("elderly_request", "노약자 요청이 감지되었어요",
                                     "좌석의 요청 버튼이 눌려 노란색 LED가 켜졌습니다.", now)
                elif frame.request == "none":
                    self.requested_at = None
                    self._notify("request_completed", "좌석 요청이 종료되었어요",
                                 f"스마트 배려석 {self.s.seat_id}의 요청 신호가 종료되었습니다.", now)

        if seat_changed:
            self.seat_updated_at = now
            self._emit({"type": "seat", "data": self.seat()})

        if self.last_history_at is None or (now - self.last_history_at).total_seconds() >= self.s.history_interval:
            self.last_history_at = now
            ts = iso(now)
            light = Reading(ts, frame.light)
            dist = Reading(ts, frame.dist)
            self.history["light"].append(light)
            self.history["distance"].append(dist)
            self._emit({"type": "telemetry", "data": self.telemetry([
                {"id": "light", **light.__dict__, "chartDomain": self._domain("light")},
                {"id": "distance", **dist.__dict__, "chartDomain": self._domain("distance")},
            ])})

    def reject(self) -> None:
        self.frames_rejected += 1

    def check_timeout(self) -> None:
        """일정 시간 프레임이 없으면 연결 끊김으로 바꾼다."""
        if self.connection != "connected" or self.last_frame_at is None:
            return
        now = self.clock()
        if (now - self.last_frame_at).total_seconds() > self.s.connection_timeout:
            self._set_connection("disconnected", now)

    def source_lost(self) -> None:
        """시리얼 포트를 잃었을 때."""
        if self.connection != "disconnected":
            self._set_connection("disconnected", self.clock())

    def mark_read(self, notification_id: str) -> dict[str, Any] | None:
        for item in self.notifications:
            if item["id"] == notification_id:
                item["isRead"] = True
                return item
        return None

    def mark_all_read(self) -> int:
        changed = 0
        for item in self.notifications:
            if not item["isRead"]:
                item["isRead"] = True
                changed += 1
        return changed

    # ------------------------------------------------------------------ 출력
    def seat(self) -> dict[str, Any]:
        """frontend/src/types/seat.js 의 SeatStatus"""
        f = self.frame
        return {
            "id": self.s.seat_id,
            "occupancy": "unknown" if f is None else ("occupied" if f.occupied else "available"),
            "priorityRequest": "none" if f is None else f.request,
            "connectionStatus": self.connection,
            "ledMode": None if f is None else LED_MODES[f.state],
            "vibrationActive": None if f is None else self.vibration_active,
            "requestedAt": iso(self.requested_at) if self.requested_at else None,
            "updatedAt": iso(self.seat_updated_at) if self.seat_updated_at else None,
            "isDemo": self.is_demo,
        }

    def _details(self) -> dict[str, Any]:
        f = self.frame
        if f is None:
            detections = {"light": "unknown", "combined": "unknown"}
        else:
            detections = {
                "light": "occupied" if f.light < self.s.light_threshold else "available",
                "combined": "occupied" if f.occupied else "available",
            }
        events: list[dict[str, Any]] = []
        if f is not None and f.occupied and self.occupied_at:
            events.append({"type": "occupancy", "timestamp": iso(self.occupied_at), "label": "착석 감지"})
        if f is not None and f.request != "none" and self.requested_at:
            events.append({
                "type": "request",
                "timestamp": iso(self.requested_at),
                "label": f"{REQUEST_LABELS[f.request]} 요청",
                "tone": "pink" if f.request == "pregnant" else "yellow",
            })
        return {
            "detections": detections,
            "output": {"brightness": 0 if f is None or f.state == "idle" else self.s.led_brightness},
            "currentState": None if f is None else STATE_NAMES[f.state],
            "events": events,
        }

    def _controller(self) -> dict[str, str | None]:
        return {"name": self.s.controller_name, "updatedAt": iso(self.last_frame_at) if self.last_frame_at else None}

    def telemetry(self, readings: list[dict[str, Any]]) -> dict[str, Any]:
        """웹소켓으로 1초마다 보내는 증분 데이터."""
        return {"controller": self._controller(), "readings": readings, "seat": self.seat(), **self._details()}

    def monitoring(self) -> dict[str, Any]:
        """frontend/src/types/monitoring.js 의 SystemMonitoringData"""
        sensors = [
            {
                "id": "light", "name": "조도센서", "unit": "ADC", "precision": 0,
                "threshold": self.s.light_threshold, "showThresholdUnit": False,
                "chartDomain": self._domain("light"),
                "history": [r.__dict__ for r in self.history["light"]],
            },
            {
                "id": "distance", "name": "거리센서", "unit": "cm", "precision": 1,
                "threshold": self.s.distance_threshold, "showThresholdUnit": True,
                "chartDomain": self._domain("distance"),
                "history": [r.__dict__ for r in self.history["distance"]],
            },
        ]
        return {"controller": self._controller(), "sensors": sensors, "isDemo": self.is_demo,
                "seat": self.seat(), **self._details()}

    def _domain(self, sensor: str) -> list[float]:
        """그래프 세로축 범위: 기록된 값과 임계값이 모두 보이도록 여유를 둔다."""
        threshold = self.s.light_threshold if sensor == "light" else self.s.distance_threshold
        values = [r.value for r in self.history[sensor]] + [threshold]
        low, high = min(values), max(values)
        pad = max((high - low) * 0.15, 5 if sensor == "light" else 2)
        return [round(max(0.0, low - pad), 1), round(high + pad, 1)]

    def notification_list(self) -> list[dict[str, Any]]:
        return sorted(self.notifications, key=lambda n: n["createdAt"], reverse=True)

    def snapshot(self) -> dict[str, Any]:
        return {
            "seats": [self.seat()],
            "monitoring": self.monitoring(),
            "notifications": self.notification_list(),
            "serverTime": iso(self.clock()),
        }

    # ------------------------------------------------------------------ 내부
    def _set_connection(self, status: str, now: datetime) -> None:
        prev = self.connection
        self.connection = status
        if status == "connected":
            self._notify("device_connected", "좌석이 연결되었어요", "실시간 상태를 받아오고 있어요.", now)
        elif status == "disconnected" and prev == "connected":
            self._notify("device_disconnected", "연결 상태가 변경되었어요",
                         "연결이 끊어져 실시간 상태를 확인할 수 없어요.", now)
        self._emit({"type": "seat", "data": self.seat()})

    def _notify(self, kind: str, title: str, message: str, now: datetime) -> None:
        item = {
            "id": f"notice-{next(self._ids):04d}",
            "type": kind,
            "title": title,
            "message": message,
            "createdAt": iso(now),
            "isRead": False,
            "seatId": self.s.seat_id,
        }
        self.notifications.append(item)
        self._emit({"type": "notification", "data": item})

    def _emit(self, message: dict[str, Any]) -> None:
        for listener in list(self.listeners):
            listener(message)

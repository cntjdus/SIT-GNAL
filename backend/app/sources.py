"""데이터 입력원: 실제 시리얼 포트, 또는 같은 규격의 JSON을 만드는 가짜 아두이노."""
from __future__ import annotations

import asyncio
import json
import logging
import queue
import random
import threading
import time
import urllib.request
from typing import Callable

from .protocol import Frame, FrameError, parse_frame

log = logging.getLogger("sitgnal.source")

OnLine = Callable[[str], None]


# ---------------------------------------------------------------------- 펌웨어 상태 머신
class SeatFSM:
    """펌웨어 동작 규칙을 그대로 옮긴 것 (가짜 아두이노와 테스트에서 사용).

    idle: LED·진동 꺼짐. 요청이 오면 착석 중이면 waiting, 공석이면 available
    waiting: 요청 색 점멸 + 진동(0.2초 두 번, 3초 간격, 최대 10초). 공석 → available, 취소·30초 → idle
    available: 요청 색 점등, 진동 없음. 착석 감지·30초 → idle
    요청 처리 중에는 새 요청을 무시한다.
    """

    TIMEOUT = 30.0
    VIB_LIMIT = 10.0
    VIB_PERIOD = 3.0

    def __init__(self) -> None:
        self.state = "idle"
        self.request = "none"
        self.entered = 0.0

    def press(self, kind: str, occupied: bool, now: float) -> None:
        if self.state != "idle":
            return
        self.request = kind
        self._enter("waiting" if occupied else "available", now)

    def cancel(self, now: float) -> None:
        if self.state != "idle":
            self._idle(now)

    def update(self, occupied: bool, now: float) -> None:
        elapsed = now - self.entered
        if self.state == "waiting":
            if not occupied:
                self._enter("available", now)
            elif elapsed >= self.TIMEOUT:
                self._idle(now)
        elif self.state == "available":
            if occupied or elapsed >= self.TIMEOUT:
                self._idle(now)

    def vibrating(self, now: float) -> bool:
        if self.state != "waiting":
            return False
        elapsed = now - self.entered
        if elapsed >= self.VIB_LIMIT:
            return False
        phase = elapsed % self.VIB_PERIOD
        return phase < 0.2 or 0.4 <= phase < 0.6

    def _enter(self, state: str, now: float) -> None:
        self.state = state
        self.entered = now

    def _idle(self, now: float) -> None:
        self.request = "none"
        self._enter("idle", now)


# ---------------------------------------------------------------------- 가짜 아두이노
class MockArduino:
    """규격과 똑같은 JSON 줄을 0.1초마다 만든다. 프론트 개발과 시연 백업용."""

    # (시나리오 시작 후 초, 동작)
    SCRIPT = [
        (3, "sit"), (10, "pregnant"), (24, "leave"), (32, "sit"), (38, "leave"),
        (44, "elderly"), (50, "sit"), (56, "elderly"), (64, "cancel"), (68, "leave"),
    ]
    LOOP = 72.0

    EMPTY = (282.0, 38.0)
    SEATED = (142.0, 12.5)

    def __init__(self, light_threshold: float = 180, distance_threshold: float = 20,
                 autoplay: bool = True, seed: int | None = None) -> None:
        self.light_threshold = light_threshold
        self.distance_threshold = distance_threshold
        self.autoplay = autoplay
        self.rng = random.Random(seed)
        self.fsm = SeatFSM()
        self.seated = False
        self.light, self.dist = self.EMPTY
        self.occupied = False
        self._pending_since: float | None = None
        self._script_start: float | None = None
        self._script_index = 0
        self._start = time.monotonic()

    def act(self, action: str, now: float | None = None) -> None:
        """sit / leave / elderly / pregnant / cancel"""
        now = time.monotonic() if now is None else now
        if action == "sit":
            self.seated = True
        elif action == "leave":
            self.seated = False
        elif action in ("elderly", "pregnant"):
            self.fsm.press(action, self.occupied, now)
        elif action == "cancel":
            self.fsm.cancel(now)
        else:
            raise ValueError(f"unknown action: {action}")

    def stop_autoplay(self) -> None:
        self.autoplay = False

    def step(self, now: float | None = None) -> Frame:
        now = time.monotonic() if now is None else now
        self._run_script(now)

        target_light, target_dist = self.SEATED if self.seated else self.EMPTY
        self.light += (target_light - self.light) * 0.25 + self.rng.uniform(-2.5, 2.5)
        self.dist += (target_dist - self.dist) * 0.25 + self.rng.uniform(-0.3, 0.3)
        self.dist = max(self.dist, 2.0)

        # 조도와 거리가 모두 착석 조건이면 착석, 모두 아니면 공석, 엇갈리면 유지. 0.5초 유지되면 확정
        light_hit = self.light < self.light_threshold
        dist_hit = self.dist < self.distance_threshold
        candidate = self.occupied
        if light_hit and dist_hit:
            candidate = True
        elif not light_hit and not dist_hit:
            candidate = False
        if candidate != self.occupied:
            if self._pending_since is None:
                self._pending_since = now
            elif now - self._pending_since >= 0.5:
                self.occupied = candidate
                self._pending_since = None
        else:
            self._pending_since = None

        self.fsm.update(self.occupied, now)
        return Frame(
            t=int((now - self._start) * 1000),
            light=round(self.light),
            dist=round(self.dist, 1),
            occupied=self.occupied,
            request=self.fsm.request,
            state=self.fsm.state,
            vib=self.fsm.vibrating(now),
        )

    def _run_script(self, now: float) -> None:
        if not self.autoplay:
            return
        if self._script_start is None:
            self._script_start = now
        elapsed = now - self._script_start
        while self._script_index < len(self.SCRIPT) and elapsed >= self.SCRIPT[self._script_index][0]:
            self.act(self.SCRIPT[self._script_index][1], now)
            self._script_index += 1
        if elapsed >= self.LOOP:
            self._script_start = now
            self._script_index = 0


async def run_mock(mock: MockArduino, on_line: OnLine, interval: float = 0.1) -> None:
    while True:
        on_line(mock.step().to_json())
        await asyncio.sleep(interval)


# ---------------------------------------------------------------------- 실제 시리얼
class SerialReader(threading.Thread):
    """백그라운드 스레드에서 시리얼 줄을 읽어 이벤트 루프로 넘긴다. 끊기면 2초마다 다시 연결."""

    def __init__(self, port: str, baud: int, loop: asyncio.AbstractEventLoop,
                 on_line: OnLine, on_lost: Callable[[], None]) -> None:
        super().__init__(daemon=True, name="serial-reader")
        self.port, self.baud, self.loop = port, baud, loop
        self.on_line, self.on_lost = on_line, on_lost
        self._stop = threading.Event()

    def stop(self) -> None:
        self._stop.set()

    def run(self) -> None:
        import serial  # pyserial

        while not self._stop.is_set():
            try:
                with serial.Serial(self.port, self.baud, timeout=1) as conn:
                    log.info("serial opened: %s @ %d", self.port, self.baud)
                    conn.reset_input_buffer()
                    while not self._stop.is_set():
                        raw = conn.readline()
                        if raw:
                            self.loop.call_soon_threadsafe(self.on_line, raw.decode("utf-8", "replace"))
            except Exception as exc:  # noqa: BLE001 — 포트 오류는 모두 재연결로 처리
                log.warning("serial error on %s: %s", self.port, exc)
                self.loop.call_soon_threadsafe(self.on_lost)
                self._stop.wait(2.0)


# ---------------------------------------------------------------------- 다른 백엔드로 전달
def post_lines(url: str, token: str | None, lines: list[str]) -> None:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["X-Ingest-Token"] = token
    body = json.dumps({"lines": lines}).encode("utf-8")
    request = urllib.request.Request(url.rstrip("/") + "/api/ingest", data=body, headers=headers, method="POST")
    with urllib.request.urlopen(request, timeout=5) as response:
        response.read()


class Forwarder(threading.Thread):
    """시리얼로 받은 줄을 모아 0.2초마다 다른 백엔드(/api/ingest)로 보낸다.

    보내지 못한 줄은 버린다. 실시간 표시용이라 밀린 데이터를 나중에 보내는 것은 의미가 없다.
    """

    MAX_BATCH = 50

    def __init__(self, url: str, token: str | None = None, interval: float = 0.2,
                 send: Callable[[str, str | None, list[str]], None] = post_lines) -> None:
        super().__init__(daemon=True, name="forwarder")
        self.url, self.token, self.interval, self.send = url, token, interval, send
        self.lines: queue.Queue[str] = queue.Queue(maxsize=500)
        self._stop = threading.Event()
        self._failing = False

    def put(self, line: str) -> None:
        try:
            self.lines.put_nowait(line)
        except queue.Full:
            pass

    def stop(self) -> None:
        self._stop.set()

    def flush(self) -> int:
        batch: list[str] = []
        while True:
            try:
                batch.append(self.lines.get_nowait())
            except queue.Empty:
                break
        batch = batch[-self.MAX_BATCH:]
        if not batch:
            return 0
        try:
            self.send(self.url, self.token, batch)
        except Exception as exc:  # noqa: BLE001 — 네트워크 오류는 모두 다음 주기에 다시 시도
            if not self._failing:
                log.warning("forward to %s failed: %s", self.url, exc)
            self._failing = True
            return 0
        if self._failing:
            log.info("forward to %s recovered", self.url)
        self._failing = False
        return len(batch)

    def run(self) -> None:
        while not self._stop.wait(self.interval):
            self.flush()


def handle_line(line: str, apply: Callable[[Frame], None], reject: Callable[[], None]) -> None:
    try:
        apply(parse_frame(line))
    except FrameError as exc:
        if line.strip():
            log.debug("rejected line %r: %s", line.strip()[:120], exc)
        reject()

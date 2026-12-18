"""SIT:GNAL 백엔드: 아두이노(USB 시리얼) → FastAPI → REST + WebSocket → React

실행:  uvicorn app.main:app --reload            (가짜 아두이노)
       SITGNAL_SERIAL_PORT=COM3 uvicorn app.main:app   (실제 아두이노)
"""
from __future__ import annotations

import asyncio
import csv
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .config import Settings, settings as default_settings
from .protocol import Frame
from .sources import Forwarder, MockArduino, SerialReader, handle_line, run_mock
from .store import SeatStore

log = logging.getLogger("sitgnal")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


class MockAction(BaseModel):
    action: Literal["sit", "leave", "elderly", "pregnant", "cancel"]
    stopAutoplay: bool = True


class IngestBody(BaseModel):
    lines: list[str] = Field(max_length=200)


class Hub:
    """웹소켓 클라이언트마다 큐 하나. 느린 클라이언트는 오래된 메시지를 버린다."""

    def __init__(self) -> None:
        self.queues: set[asyncio.Queue[dict[str, Any]]] = set()

    def publish(self, message: dict[str, Any]) -> None:
        for q in list(self.queues):
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            q.put_nowait(message)


class Recorder:
    """받은 프레임을 CSV에 한 줄씩 저장 (임계값 측정·데이터 수집용)."""

    FIELDS = ["received_at", "t", "light", "dist", "occupied", "request", "state", "vib"]

    def __init__(self, path: str) -> None:
        p = Path(path)
        new = not p.exists()
        self.file = p.open("a", newline="", encoding="utf-8")
        self.writer = csv.writer(self.file)
        if new:
            self.writer.writerow(self.FIELDS)

    def write(self, f: Frame) -> None:
        self.writer.writerow([datetime.now(timezone.utc).isoformat(), f.t, f.light, f.dist,
                              int(f.occupied), f.request, f.state, int(f.vib)])
        self.file.flush()

    def close(self) -> None:
        self.file.close()


def create_app(cfg: Settings = default_settings, start_source: bool = True) -> FastAPI:
    store = SeatStore(cfg)
    hub = Hub()
    store.listeners.append(hub.publish)
    recorder = Recorder(cfg.record_csv) if cfg.record_csv else None
    mock = MockArduino(cfg.light_threshold, cfg.distance_threshold, cfg.mock_autoplay) if cfg.is_mock else None

    def apply(frame: Frame) -> None:
        store.apply(frame)
        if recorder:
            recorder.write(frame)

    def on_line(line: str) -> None:
        handle_line(line, apply, store.reject)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        tasks: list[asyncio.Task] = []
        reader: SerialReader | None = None
        forwarder: Forwarder | None = None
        if start_source:
            if mock:
                log.info("source: mock Arduino (autoplay=%s)", cfg.mock_autoplay)
                tasks.append(asyncio.create_task(run_mock(mock, on_line)))
            elif cfg.is_remote:
                log.info("source: remote (waiting for POST /api/ingest)")
            else:
                log.info("source: serial %s @ %d", cfg.serial_port, cfg.baud_rate)
                on_serial_line = on_line
                if cfg.forward_url:
                    log.info("forwarding serial lines to %s", cfg.forward_url)
                    forwarder = Forwarder(cfg.forward_url, cfg.ingest_token)
                    forwarder.start()

                    def on_serial_line(line: str, forward=forwarder.put) -> None:
                        on_line(line)
                        forward(line)

                reader = SerialReader(cfg.serial_port, cfg.baud_rate, asyncio.get_running_loop(),
                                      on_serial_line, store.source_lost)
                reader.start()

            async def watchdog() -> None:
                while True:
                    await asyncio.sleep(0.5)
                    store.check_timeout()

            tasks.append(asyncio.create_task(watchdog()))
        try:
            yield
        finally:
            for t in tasks:
                t.cancel()
            if reader:
                reader.stop()
            if forwarder:
                forwarder.stop()
            if recorder:
                recorder.close()

    app = FastAPI(title="SIT:GNAL backend", version="1.0.0", lifespan=lifespan)
    app.state.store = store
    app.state.mock = mock
    app.state.on_line = on_line
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(cfg.cors_origins),
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health() -> dict[str, Any]:
        return {
            "ok": True,
            "source": "mock" if mock else "remote" if cfg.is_remote else cfg.serial_port,
            "connection": store.connection,
            "framesReceived": store.frames_received,
            "framesRejected": store.frames_rejected,
        }

    @app.get("/api/state")
    def state() -> dict[str, Any]:
        """화면 전체에 필요한 데이터 한 번에 (처음 열 때)."""
        return store.snapshot()

    @app.get("/api/seats")
    def seats() -> list[dict[str, Any]]:
        return [store.seat()]

    @app.get("/api/seats/{seat_id}")
    def seat(seat_id: str) -> dict[str, Any]:
        if seat_id != cfg.seat_id:
            raise HTTPException(404, "seat not found")
        return store.seat()

    @app.get("/api/monitoring")
    def monitoring() -> dict[str, Any]:
        return store.monitoring()

    @app.get("/api/notifications")
    def notifications() -> list[dict[str, Any]]:
        return store.notification_list()

    @app.patch("/api/notifications/{notification_id}/read")
    def read_notification(notification_id: str) -> dict[str, Any]:
        item = store.mark_read(notification_id)
        if item is None:
            raise HTTPException(404, "notification not found")
        return item

    @app.post("/api/notifications/read-all")
    def read_all() -> dict[str, int]:
        return {"updated": store.mark_all_read()}

    @app.post("/api/mock/action")
    def mock_action(body: MockAction) -> dict[str, Any]:
        """가짜 아두이노 조작 (SITGNAL_SERIAL_PORT=mock 일 때만)."""
        if mock is None:
            raise HTTPException(409, "mock source is not active")
        if body.stopAutoplay:
            mock.stop_autoplay()
        mock.act(body.action)
        return {"ok": True, "autoplay": mock.autoplay}

    @app.post("/api/ingest")
    def ingest(body: IngestBody, x_ingest_token: str | None = Header(default=None)) -> dict[str, int]:
        """아두이노를 꽂은 컴퓨터가 시리얼 줄을 보내 준다 (SITGNAL_SERIAL_PORT=remote 일 때만)."""
        if not cfg.is_remote:
            raise HTTPException(409, "remote source is not active")
        if cfg.ingest_token and x_ingest_token != cfg.ingest_token:
            raise HTTPException(401, "invalid ingest token")
        for line in body.lines:
            on_line(line)
        return {"accepted": len(body.lines)}

    @app.websocket("/ws")
    async def ws(socket: WebSocket) -> None:
        await socket.accept()
        queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=256)
        hub.queues.add(queue)
        async def send_updates() -> None:
            await socket.send_json({"type": "snapshot", "data": store.snapshot()})
            while True:
                await socket.send_json(await queue.get())

        async def wait_for_disconnect() -> None:
            while (await socket.receive())["type"] != "websocket.disconnect":
                pass

        tasks = [asyncio.create_task(send_updates()), asyncio.create_task(wait_for_disconnect())]
        try:
            done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                task.result()
        except WebSocketDisconnect:
            pass
        finally:
            hub.queues.discard(queue)
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)

    return app


app = create_app()

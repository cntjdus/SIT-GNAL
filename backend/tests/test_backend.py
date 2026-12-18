from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.protocol import Frame, FrameError, parse_frame
from app.sources import Forwarder, MockArduino, SeatFSM
from app.store import SeatStore

SAMPLE = '{"t":12500,"light":235,"dist":12.4,"occupied":true,"request":"pregnant","state":"waiting","vib":true}'


class Clock:
    def __init__(self):
        self.now = datetime(2026, 12, 8, 7, 42, tzinfo=timezone.utc)

    def __call__(self):
        return self.now

    def tick(self, seconds):
        self.now += timedelta(seconds=seconds)


def frame(**kw):
    base = dict(t=0, light=280, dist=38.0, occupied=False, request="none", state="idle", vib=False)
    base.update(kw)
    return Frame(**base)


# ---------------------------------------------------------------- 규격
def test_parse_sample_line():
    f = parse_frame(SAMPLE + "\r\n")
    assert f == Frame(12500, 235, 12.4, True, "pregnant", "waiting", True)


@pytest.mark.parametrize("line", [
    "", "booting...", "{", '{"t":1}', SAMPLE.replace('"pregnant"', '"child"'),
    SAMPLE.replace('"waiting"', '"busy"'), SAMPLE.replace("true,", '"yes",', 1),
])
def test_parse_rejects_bad_lines(line):
    with pytest.raises(FrameError):
        parse_frame(line)


# ---------------------------------------------------------------- 상태 변환과 알림
def test_seat_status_matches_frontend_shape():
    clock = Clock()
    store = SeatStore(Settings(serial_port="COM3"), clock)
    assert store.seat()["occupancy"] == "unknown"
    assert store.seat()["connectionStatus"] == "connecting"

    store.apply(parse_frame(SAMPLE))
    seat = store.seat()
    assert set(seat) == {"id", "occupancy", "priorityRequest", "connectionStatus", "ledMode",
                         "vibrationActive", "requestedAt", "updatedAt", "isDemo"}
    assert seat["occupancy"] == "occupied"
    assert seat["priorityRequest"] == "pregnant"
    assert seat["connectionStatus"] == "connected"
    assert seat["ledMode"] == "breathing"
    assert seat["vibrationActive"] is True
    assert seat["requestedAt"] == "2026-12-08T07:42:00.000Z"
    assert seat["isDemo"] is False


def test_transitions_create_notifications_in_order():
    clock = Clock()
    store = SeatStore(Settings(serial_port="COM3"), clock)
    steps = [
        frame(),                                                            # 연결
        frame(occupied=True, light=140, dist=12),                           # 착석
        frame(occupied=True, request="pregnant", state="waiting", vib=True),  # 임산부 요청
        frame(occupied=False, request="pregnant", state="available"),       # 일어남
        frame(occupied=True, request="pregnant", state="available"),        # 다른 사람 착석
        frame(occupied=True, request="none", state="idle"),                 # 요청 종료
    ]
    for f in steps:
        clock.tick(1)
        store.apply(f)
    types = [n["type"] for n in sorted(store.notifications, key=lambda n: n["id"])]
    assert types == ["device_connected", "seat_occupied", "pregnant_request",
                     "seat_available", "seat_occupied", "request_completed"]
    assert store.seat()["requestedAt"] is None


def test_available_state_reports_solid_led_and_brightness():
    store = SeatStore(Settings(serial_port="COM3"), Clock())
    store.apply(frame(request="elderly", state="available"))
    assert store.seat()["ledMode"] == "solid"
    m = store.monitoring()
    assert m["currentState"] == "AVAILABLE"
    assert m["output"]["brightness"] == 72
    assert m["events"][0]["tone"] == "yellow"


def test_timeout_marks_disconnected_once():
    clock = Clock()
    store = SeatStore(Settings(serial_port="COM3", connection_timeout=2), clock)
    store.apply(frame())
    clock.tick(1)
    store.check_timeout()
    assert store.connection == "connected"
    clock.tick(2)
    store.check_timeout()
    store.check_timeout()
    assert store.connection == "disconnected"
    assert [n["type"] for n in store.notifications].count("device_disconnected") == 1
    clock.tick(1)
    store.apply(frame())
    assert store.connection == "connected"


def test_history_sampled_once_per_interval_and_trimmed():
    clock = Clock()
    store = SeatStore(Settings(serial_port="COM3", history_interval=1, history_seconds=5), clock)
    for _ in range(100):  # 10초 동안 0.1초마다
        clock.tick(0.1)
        store.apply(frame())
    light = store.monitoring()["sensors"][0]
    assert len(light["history"]) == 6
    low, high = light["chartDomain"]
    assert low < 180 < high and low < 280 < high


def test_listener_receives_seat_telemetry_and_notification():
    store = SeatStore(Settings(serial_port="COM3"), Clock())
    got = []
    store.listeners.append(got.append)
    store.apply(frame())
    kinds = {m["type"] for m in got}
    assert {"seat", "telemetry", "notification"} <= kinds
    tele = next(m for m in got if m["type"] == "telemetry")["data"]
    assert [r["id"] for r in tele["readings"]] == ["light", "distance"]


def test_vibration_stays_on_between_pulses_then_stops():
    clock = Clock()
    store = SeatStore(Settings(serial_port="COM3"), clock)
    store.apply(frame(occupied=True, request="pregnant", state="waiting", vib=True))
    clock.tick(2.0)
    store.apply(frame(occupied=True, request="pregnant", state="waiting", vib=False))
    assert store.seat()["vibrationActive"] is True       # 펄스 사이
    clock.tick(2.0)
    store.apply(frame(occupied=True, request="pregnant", state="waiting", vib=False))
    assert store.seat()["vibrationActive"] is False      # 10초 제한 이후처럼 펄스가 멈춤


def test_mark_read():
    store = SeatStore(Settings(serial_port="COM3"), Clock())
    store.apply(frame())
    nid = store.notification_list()[0]["id"]
    assert store.mark_read(nid)["isRead"] is True
    assert store.mark_read("nope") is None


# ---------------------------------------------------------------- 펌웨어 규칙 (가짜 아두이노)
def test_fsm_rules():
    fsm = SeatFSM()
    fsm.press("pregnant", occupied=True, now=0)
    assert (fsm.state, fsm.request) == ("waiting", "pregnant")
    assert fsm.vibrating(0.1) and not fsm.vibrating(0.3) and fsm.vibrating(0.5)
    assert not fsm.vibrating(11)                     # 최대 10초
    fsm.press("elderly", occupied=True, now=1)       # 처리 중 새 요청 무시
    assert fsm.request == "pregnant"
    fsm.update(occupied=False, now=2)
    assert fsm.state == "available" and not fsm.vibrating(2.1)
    fsm.update(occupied=True, now=3)
    assert fsm.state == "idle" and fsm.request == "none"

    fsm.press("elderly", occupied=False, now=10)
    fsm.update(occupied=False, now=40.1)             # 30초 경과
    assert fsm.state == "idle"


def test_mock_arduino_detects_sitting_and_request():
    mock = MockArduino(autoplay=False, seed=1)
    now = 0.0
    for _ in range(10):
        now += 0.1
        assert not mock.step(now).occupied
    mock.act("sit", now)
    for _ in range(40):
        now += 0.1
        f = mock.step(now)
    assert f.occupied and f.light < 180 and f.dist < 20
    mock.act("pregnant", now)
    now += 0.1
    f = mock.step(now)
    assert (f.request, f.state) == ("pregnant", "waiting")


# ---------------------------------------------------------------- API
@pytest.fixture
def client():
    app = create_app(Settings(serial_port="mock", mock_autoplay=False), start_source=False)
    with TestClient(app) as c:
        yield c, app


def test_rest_endpoints(client):
    c, app = client
    app.state.on_line(SAMPLE)
    app.state.on_line("garbage")
    assert c.get("/api/health").json()["framesRejected"] == 1
    assert c.get("/api/seats").json()[0]["priorityRequest"] == "pregnant"
    assert c.get("/api/seats/01").status_code == 200
    assert c.get("/api/seats/99").status_code == 404
    mon = c.get("/api/monitoring").json()
    assert mon["isDemo"] is True and mon["currentState"] == "REQUEST_WAITING"
    state = c.get("/api/state").json()
    assert set(state) == {"seats", "monitoring", "notifications", "serverTime"}
    nid = state["notifications"][0]["id"]
    assert c.patch(f"/api/notifications/{nid}/read").json()["isRead"] is True
    assert c.patch("/api/notifications/x/read").status_code == 404


def test_mock_action_endpoint(client):
    c, app = client
    assert c.post("/api/mock/action", json={"action": "sit"}).json()["autoplay"] is False
    assert c.post("/api/mock/action", json={"action": "jump"}).status_code == 422


def test_websocket_sends_snapshot_then_updates(client):
    c, app = client
    with c.websocket_connect("/ws") as ws:
        first = ws.receive_json()
        assert first["type"] == "snapshot"
        c.portal.call(app.state.on_line, SAMPLE)  # 이벤트 루프 스레드에서 실행
        kinds = {ws.receive_json()["type"] for _ in range(3)}
        assert "seat" in kinds


# ---------------------------------------------------------------- 원격 입력
def test_ingest_is_rejected_unless_remote(client):
    c, app = client
    assert c.post("/api/ingest", json={"lines": [SAMPLE]}).status_code == 409


def test_remote_source_shows_nothing_until_lines_arrive():
    app = create_app(Settings(serial_port="remote"), start_source=False)
    with TestClient(app) as c:
        health = c.get("/api/health").json()
        assert health["source"] == "remote" and health["framesReceived"] == 0
        assert c.get("/api/seats").json()[0]["connectionStatus"] != "connected"
        assert c.get("/api/notifications").json() == []
        assert c.post("/api/ingest", json={"lines": [SAMPLE, "garbage"]}).json() == {"accepted": 2}
        health = c.get("/api/health").json()
        assert (health["framesReceived"], health["framesRejected"]) == (1, 1)
        seat = c.get("/api/seats").json()[0]
        assert seat["connectionStatus"] == "connected" and seat["priorityRequest"] == "pregnant"
        assert c.get("/api/monitoring").json()["isDemo"] is False


def test_ingest_token():
    app = create_app(Settings(serial_port="remote", ingest_token="abc"), start_source=False)
    with TestClient(app) as c:
        assert c.post("/api/ingest", json={"lines": [SAMPLE]}).status_code == 401
        assert c.post("/api/ingest", json={"lines": [SAMPLE]}, headers={"X-Ingest-Token": "abc"}).status_code == 200


def test_forwarder_batches_and_drops_on_failure():
    sent = []
    fw = Forwarder("https://example.test", "tok", send=lambda url, token, lines: sent.append((url, token, lines)))
    assert fw.flush() == 0
    fw.put("a"); fw.put("b")
    assert fw.flush() == 2 and sent == [("https://example.test", "tok", ["a", "b"])]

    def fail(url, token, lines):
        raise OSError("offline")

    fw.send = fail
    fw.put("c")
    assert fw.flush() == 0 and fw.lines.empty()

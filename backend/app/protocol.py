"""아두이노 시리얼 규격.

115200 baud, 0.1초마다 JSON 한 줄. 예:
{"t":12500,"light":235,"dist":12.4,"occupied":true,"request":"pregnant","state":"waiting","vib":true}
"""
from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from typing import Literal

Request = Literal["none", "elderly", "pregnant"]
State = Literal["idle", "waiting", "available"]

REQUESTS = ("none", "elderly", "pregnant")
STATES = ("idle", "waiting", "available")


@dataclass(frozen=True)
class Frame:
    t: int            # 아두이노 millis()
    light: float      # 조도 ADC 값 (0~1023)
    dist: float       # 초음파 거리 cm
    occupied: bool    # 펌웨어가 확정한 착석 여부
    request: Request
    state: State
    vib: bool         # 진동 모터 작동 중

    def to_json(self) -> str:
        return json.dumps(asdict(self), separators=(",", ":"))


class FrameError(ValueError):
    pass


def parse_frame(line: str) -> Frame:
    """한 줄을 Frame으로 바꾼다. 규격에 안 맞으면 FrameError."""
    line = line.strip()
    if not line.startswith("{"):
        raise FrameError("not a JSON object")
    try:
        raw = json.loads(line)
    except json.JSONDecodeError as exc:
        raise FrameError(f"invalid JSON: {exc}") from exc
    if not isinstance(raw, dict):
        raise FrameError("not a JSON object")

    try:
        request = raw["request"]
        state = raw["state"]
        if request not in REQUESTS:
            raise FrameError(f"unknown request: {request!r}")
        if state not in STATES:
            raise FrameError(f"unknown state: {state!r}")
        occupied = raw["occupied"]
        vib = raw["vib"]
        if not isinstance(occupied, bool) or not isinstance(vib, bool):
            raise FrameError("occupied and vib must be true/false")
        return Frame(
            t=int(raw["t"]),
            light=float(raw["light"]),
            dist=float(raw["dist"]),
            occupied=occupied,
            request=request,
            state=state,
            vib=vib,
        )
    except KeyError as exc:
        raise FrameError(f"missing field: {exc.args[0]}") from exc
    except (TypeError, ValueError) as exc:
        if isinstance(exc, FrameError):
            raise
        raise FrameError(f"bad value: {exc}") from exc

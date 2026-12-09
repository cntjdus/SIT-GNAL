// SIT:GNAL 좌석 펌웨어 (Arduino Uno)
// 115200 baud로 0.1초마다 JSON 한 줄을 보낸다. 그 외에는 아무것도 출력하지 않는다.
// {"t":12500,"light":235,"dist":12.4,"occupied":true,"request":"pregnant","state":"waiting","vib":true}
//
// NFC(MFRC522) 카드 리더는 아직 연결하지 않는다. D9~D13은 리더용으로 비워 둔다.
// 리더를 붙이기 전까지 임산부 요청은 시리얼 모니터에서 p 를 보내서 시험한다. (e: 노약자, c: 취소)

#include <Adafruit_NeoPixel.h>

// ---- 핀
const uint8_t PIN_BTN_ELDERLY = 2;   // 노약자 요청 버튼 (다른 쪽 다리는 GND)
const uint8_t PIN_BTN_CANCEL  = 3;   // 취소 버튼 (다른 쪽 다리는 GND)
const uint8_t PIN_VIB         = 5;   // 진동 모듈 IN
const uint8_t PIN_RING        = 6;   // NeoPixel 링 DI (330Ω 저항을 거쳐서)
const uint8_t PIN_TRIG        = 7;   // 초음파 Trig
const uint8_t PIN_ECHO        = 8;   // 초음파 Echo
const uint8_t PIN_LIGHT       = A0;  // 조도센서 분압 중간점

// ---- 조정값 (모형에서 측정한 뒤 바꾼다. 백엔드의 임계값과 같게 맞춘다)
const int   LIGHT_THRESHOLD = 180;    // 이 값보다 어두우면 착석 조건
const float DIST_THRESHOLD  = 20.0;   // 이 값(cm)보다 가까우면 착석 조건
const uint8_t RING_PIXELS   = 12;
const uint8_t RING_BRIGHTNESS = 184;  // 72%

// ---- 시간 (ms)
const unsigned long REPORT_INTERVAL = 100;
const unsigned long SENSE_INTERVAL  = 50;
const unsigned long OCCUPANCY_HOLD  = 500;    // 0.5초 유지되면 착석/공석 확정
const unsigned long REQUEST_TIMEOUT = 30000;  // 30초 지나면 요청 종료
const unsigned long VIB_LIMIT       = 10000;  // 진동은 최대 10초
const unsigned long VIB_PERIOD      = 3000;   // 3초마다 0.2초씩 두 번
const unsigned long BREATH_PERIOD   = 3200;
const unsigned long DEBOUNCE        = 30;

enum State   : uint8_t { IDLE, WAITING, AVAILABLE };
enum Request : uint8_t { NONE, ELDERLY, PREGNANT };

Adafruit_NeoPixel ring(RING_PIXELS, PIN_RING, NEO_GRB + NEO_KHZ800);

State state = IDLE;
Request request = NONE;
unsigned long stateSince = 0;

int lightValue = 1023;
float distValue = 400.0;
bool occupied = false;
bool pendingActive = false;
unsigned long pendingSince = 0;
bool vibOn = false;

unsigned long lastSense = 0;
unsigned long lastReport = 0;

struct Button {
  uint8_t pin;
  bool stable;
  bool lastRead;
  unsigned long changedAt;

  void begin() {
    pinMode(pin, INPUT_PULLUP);
    stable = lastRead = HIGH;
    changedAt = 0;
  }

  // 눌린 순간에만 true
  bool pressed(unsigned long now) {
    bool reading = digitalRead(pin);
    if (reading != lastRead) {
      lastRead = reading;
      changedAt = now;
    }
    if (now - changedAt >= DEBOUNCE && reading != stable) {
      stable = reading;
      return stable == LOW;
    }
    return false;
  }
};

Button btnElderly = { PIN_BTN_ELDERLY, HIGH, HIGH, 0 };
Button btnCancel  = { PIN_BTN_CANCEL, HIGH, HIGH, 0 };

// 매개변수를 uint8_t로 받는다: 직접 만든 타입을 쓰면 아두이노 자동 프로토타입이 타입 선언보다 앞에 생겨 오류가 날 수 있다
void enterState(uint8_t next, unsigned long now) {
  state = (State)next;
  stateSince = now;
  if (next == IDLE) request = NONE;
}

void startRequest(uint8_t kind, unsigned long now) {
  if (state != IDLE) return;  // 요청 처리 중에는 새 요청을 무시한다
  request = (Request)kind;
  enterState(occupied ? WAITING : AVAILABLE, now);
}

float readDistance() {
  digitalWrite(PIN_TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(PIN_TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(PIN_TRIG, LOW);
  unsigned long echo = pulseIn(PIN_ECHO, HIGH, 12000UL);  // 약 2m까지만 기다린다
  if (echo == 0) return 400.0;                            // 반사 없음
  return echo * 0.0343 / 2.0;
}

void senseOccupancy(unsigned long now) {
  lightValue = analogRead(PIN_LIGHT);
  distValue = readDistance();

  bool lightHit = lightValue < LIGHT_THRESHOLD;
  bool distHit = distValue < DIST_THRESHOLD;
  bool candidate = occupied;                 // 두 센서가 엇갈리면 이전 상태 유지
  if (lightHit && distHit) candidate = true;
  else if (!lightHit && !distHit) candidate = false;

  if (candidate == occupied) {
    pendingActive = false;
  } else if (!pendingActive) {
    pendingActive = true;
    pendingSince = now;
  } else if (now - pendingSince >= OCCUPANCY_HOLD) {
    occupied = candidate;
    pendingActive = false;
  }
}

void updateState(unsigned long now) {
  unsigned long elapsed = now - stateSince;
  if (state == WAITING) {
    if (!occupied) enterState(AVAILABLE, now);
    else if (elapsed >= REQUEST_TIMEOUT) enterState(IDLE, now);
  } else if (state == AVAILABLE) {
    if (occupied || elapsed >= REQUEST_TIMEOUT) enterState(IDLE, now);
  }
}

void updateOutputs(unsigned long now) {
  unsigned long elapsed = now - stateSince;

  vibOn = false;
  if (state == WAITING && elapsed < VIB_LIMIT) {
    unsigned long phase = elapsed % VIB_PERIOD;
    vibOn = phase < 200 || (phase >= 400 && phase < 600);
  }
  digitalWrite(PIN_VIB, vibOn ? HIGH : LOW);

  uint8_t level = 0;                       // 0~255
  if (state == AVAILABLE) {
    level = 255;                           // 점등
  } else if (state == WAITING) {           // 호흡형 점멸
    unsigned long phase = elapsed % BREATH_PERIOD;
    unsigned long half = BREATH_PERIOD / 2;
    unsigned long ramp = phase < half ? phase : BREATH_PERIOD - phase;
    level = 40 + (uint8_t)(215UL * ramp / half);
  }
  uint8_t r = 0, g = 0, b = 0;
  if (request == ELDERLY)  { r = 255; g = 204; b = 0; }
  if (request == PREGNANT) { r = 255; g = 105; b = 180; }
  uint32_t color = ring.Color((uint16_t)r * level / 255, (uint16_t)g * level / 255, (uint16_t)b * level / 255);
  for (uint8_t i = 0; i < RING_PIXELS; i++) ring.setPixelColor(i, color);
  ring.show();
}

void report(unsigned long now) {
  Serial.print(F("{\"t\":"));
  Serial.print(now);
  Serial.print(F(",\"light\":"));
  Serial.print(lightValue);
  Serial.print(F(",\"dist\":"));
  Serial.print(distValue, 1);
  Serial.print(F(",\"occupied\":"));
  Serial.print(occupied ? F("true") : F("false"));
  Serial.print(F(",\"request\":\""));
  Serial.print(request == ELDERLY ? F("elderly") : request == PREGNANT ? F("pregnant") : F("none"));
  Serial.print(F("\",\"state\":\""));
  Serial.print(state == WAITING ? F("waiting") : state == AVAILABLE ? F("available") : F("idle"));
  Serial.print(F("\",\"vib\":"));
  Serial.print(vibOn ? F("true") : F("false"));
  Serial.println(F("}"));
}

void setup() {
  Serial.begin(115200);
  btnElderly.begin();
  btnCancel.begin();
  pinMode(PIN_VIB, OUTPUT);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  digitalWrite(PIN_VIB, LOW);
  ring.begin();
  ring.setBrightness(RING_BRIGHTNESS);
  ring.clear();
  ring.show();
}

void loop() {
  unsigned long now = millis();

  if (now - lastSense >= SENSE_INTERVAL) {
    lastSense = now;
    senseOccupancy(now);
  }

  if (btnElderly.pressed(now)) startRequest(ELDERLY, now);
  if (btnCancel.pressed(now) && state != IDLE) enterState(IDLE, now);

  // 카드 리더를 붙이기 전까지의 시험용 입력
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == 'p') startRequest(PREGNANT, now);
    else if (c == 'e') startRequest(ELDERLY, now);
    else if (c == 'c' && state != IDLE) enterState(IDLE, now);
  }

  updateState(now);
  updateOutputs(now);

  if (now - lastReport >= REPORT_INTERVAL) {
    lastReport = now;
    report(now);
  }
}

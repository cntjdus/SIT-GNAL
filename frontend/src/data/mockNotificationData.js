/** @import { Notification } from '../types/notification.js' */

export const mockNotificationReferenceTime = new Date('2026-12-08T16:42:30+09:00')

/** @type {Notification[]} */
export const mockNotificationData = [
  {
    id: 'notice-05',
    type: 'pregnant_request',
    title: '임산부 요청이 감지되었어요',
    message: '등록된 카드의 RFID 태그가 인식되어 핑크색 LED가 켜졌습니다.',
    createdAt: '2026-12-08T16:42:00+09:00',
    isRead: false,
    seatId: '01',
  },
  {
    id: 'notice-04',
    type: 'seat_available',
    title: '스마트 배려석 01이 비었어요',
    message: '현재 이용 가능 여부를 확인해 주세요.',
    createdAt: '2026-12-08T15:18:00+09:00',
    isRead: false,
    seatId: '01',
  },
  {
    id: 'notice-03',
    type: 'elderly_request',
    title: '노약자 요청이 감지되었어요',
    message: '좌석의 요청 버튼이 눌려 노란색 LED가 켜졌습니다.',
    createdAt: '2026-12-08T13:04:00+09:00',
    isRead: true,
    seatId: '01',
  },
  {
    id: 'notice-02',
    type: 'request_completed',
    title: '좌석 요청이 종료되었어요',
    message: '스마트 배려석 01의 요청 신호가 종료되었습니다.',
    createdAt: '2026-12-07T18:20:00+09:00',
    isRead: true,
    seatId: '01',
  },
  {
    id: 'notice-01',
    type: 'device_disconnected',
    title: '연결 상태가 변경되었어요',
    message: '연결이 일시적으로 끊어져 실시간 상태를 확인할 수 없었습니다.',
    createdAt: '2026-12-07T09:42:00+09:00',
    isRead: true,
    seatId: '01',
  },
]

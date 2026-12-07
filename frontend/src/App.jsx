import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.jsx'
import { mockSeatData } from './data/mockSeatData.js'
import { HomePage } from './pages/HomePage.jsx'
import { SeatStatusPage } from './pages/SeatStatusPage.jsx'
import './App.css'

const seats = [mockSeatData]

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage seat={mockSeatData} routes={{ seats: '/seats' }} />} />
          <Route path="seats" element={<SeatStatusPage seats={seats} />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

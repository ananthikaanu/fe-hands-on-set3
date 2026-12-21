import { NavLink, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import RoomBooking from './pages/RoomBooking'

export default function App() {
  return (
    <div className="app">
      <nav className="nav">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/rooms">Room Booking</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<RoomBooking />} />
        </Routes>
      </main>
    </div>
  )
}

import { NavLink, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import RoomBooking from './pages/RoomBooking'
import FindATime from './pages/FindATime'

export default function App() {
  return (
    <div className="app">
      <nav className="nav">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/rooms">Room Booking</NavLink>
        <NavLink to="/find-a-time">Find a Time</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/rooms" element={<RoomBooking />} />
          <Route path="/find-a-time" element={<FindATime />} />
        </Routes>
      </main>
    </div>
  )
}

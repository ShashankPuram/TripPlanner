import React from 'react'
import Navbar from './components/Navbar'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Footer from './components/Footer'
import HeroSection from './components/HeroSection'
import Dashboard from './pages/Dashboard'
import FindPartners from './pages/FindPartners'
import LocalConnect from './pages/LocalConnect'
import CreateTrip from './pages/CreateTrip'
import TripDetails from "./pages/TripDetails"
import PartnerRequest from './pages/PartnerRequest'
import PublicTrips from './pages/PublicTrips'
import GuideRequest from './pages/GuideRequest'
import TripPlanner from "./pages/TripPlanner";
import Expenses from "./pages/Expenses";
import Profile from "./pages/Profile";

const App = () => {
  const isAdminRoute = useLocation().pathname.startsWith('/admin')

  return (
    <>
      <Toaster />
      {!isAdminRoute && <Navbar />}

      <Routes>

        {/* HOMEPAGE FIXED — Added pt-24 wrapper to avoid being hidden under navbar */}
        <Route
          path="/"
          element={
            <div className="pt-24">
              <HeroSection />
              <Dashboard />
            </div>
          }
        />

        <Route path='/dashboard' element={<Dashboard />} />
        <Route path='/profile' element={<Profile />} />
        <Route path='/CreateTrip' element={<CreateTrip />} />
        <Route path='/public-trips' element={<PublicTrips />} />

        <Route path="/find-partners" element={<FindPartners />} />
        <Route path="/partner/:partnerId" element={<PartnerRequest />} />

        <Route path="/LocalConnect" element={<LocalConnect />} />
        <Route path="/guide/:guideId" element={<GuideRequest/>} />

        <Route path="/trip/:tripId" element={<TripDetails />} />
        <Route path="/trip-plan/:groupId" element={<TripPlanner />} />
        <Route path="/expenses/:tripId" element={<Expenses />} />

      </Routes>

      {!isAdminRoute && <Footer />}
    </>
  )
}

export default App

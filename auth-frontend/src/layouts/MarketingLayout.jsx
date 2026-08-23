import React from 'react'
import { Outlet } from 'react-router-dom'
import UtilityBar from '../components/marketing/UtilityBar'
import MarketingNav from '../components/marketing/MarketingNav'
import Footer from '../components/marketing/Footer'

export default function MarketingLayout() {
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-ink antialiased">
      <UtilityBar />
      <MarketingNav />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

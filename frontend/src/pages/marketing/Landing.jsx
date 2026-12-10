import { useEffect } from 'react'
import HeroStats from '../../components/marketing/HeroStats'
import LandingSections from '../../components/marketing/LandingSections'
import SentinelChat from '../../components/SentinelChat'

export default function Landing() {
  useEffect(() => {
    document.title = 'Opterio | Human Risk Management & Security Awareness Platform'
    const metaDesc = document.querySelector('meta[name="description"]')
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Opterio helps modern enterprise security teams defend against AI phishing, voice deepfakes, and human security risks with automated micro-learning.'
      )
    } else {
      const meta = document.createElement('meta')
      meta.name = 'description'
      meta.content = 'Opterio helps modern enterprise security teams defend against AI phishing, voice deepfakes, and human security risks with automated micro-learning.'
      document.head.appendChild(meta)
    }
  }, [])

  return (
    <>
      <HeroStats />
      <LandingSections />
      <SentinelChat context="anonymous" layout="floating" />
    </>
  )
}

import React from 'react'
import { Target, MailCheck, ShieldAlert, Award } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

export default function Simulations() {
  const user = useAuthStore((state) => state.user)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display font-bold text-2xl text-ink">Phishing Simulations</h2>
        <p className="text-xs text-ink/70 mt-1">
          Learn how simulated phishing exercises protect your organization from real-world threats.
        </p>
      </div>

      <div className="bg-white border border-black/10 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-coral/10 flex items-center justify-center text-coral shrink-0">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-ink">Simulated Phishing Readiness</h3>
            <p className="text-xs text-ink/70 mt-1 max-w-2xl leading-relaxed">
              Your security team sends periodic simulated emails to help you recognize red flags like mismatched domain URLs, urgent credential requests, and suspicious attachments.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-black/10">
          <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5 space-y-2">
            <MailCheck className="w-5 h-5 text-coral" />
            <h4 className="font-bold text-xs text-ink">1. Receive & Inspect</h4>
            <p className="text-[11px] text-ink/70">Check sender addresses carefully before clicking links or downloading files.</p>
          </div>

          <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5 space-y-2">
            <ShieldAlert className="w-5 h-5 text-sage" />
            <h4 className="font-bold text-xs text-ink">2. Report Suspicious Email</h4>
            <p className="text-[11px] text-ink/70">Use the Opterio report button in your inbox to flag potential phishing instantly.</p>
          </div>

          <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5 space-y-2">
            <Award className="w-5 h-5 text-coral" />
            <h4 className="font-bold text-xs text-ink">3. Earn Risk Score Boosts</h4>
            <p className="text-[11px] text-ink/70">Reporting simulations improves your organizational risk score and behavior rating.</p>
          </div>
        </div>

        <div className="p-4 bg-peach/20 rounded-xl border border-coral/20 text-xs text-ink/80 flex items-center justify-between">
          <span>Active target email address: <strong>{user?.email}</strong></span>
          <span className="font-bold text-coral">Targeting Active</span>
        </div>
      </div>
    </div>
  )
}

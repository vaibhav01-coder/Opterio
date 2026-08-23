import { ShieldAlert, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

export default function AccessDenied({ message }) {
  const navigate = useNavigate()

  return (
    <div className="min-h-[400px] flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white border border-black/10 rounded-2xl p-8 shadow-sm">
        <div className="w-14 h-14 bg-rose/10 text-rose rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldAlert size={28} />
        </div>
        <h2 className="font-display font-bold text-2xl text-ink mb-2">Access Denied</h2>
        <p className="text-ink/70 text-sm mb-6">
          {message || "You don't have authorization or access permissions to view this resource."}
        </p>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-white font-semibold text-sm hover:bg-black/90 transition-colors"
        >
          <ArrowLeft size={16} />
          Go Back
        </button>
      </div>
    </div>
  )
}

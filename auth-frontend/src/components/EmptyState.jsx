import { Inbox } from 'lucide-react'

export default function EmptyState({
  title = 'No items found',
  message = 'There is currently no data or items to display here.',
  icon: Icon = Inbox,
  action,
  className = '',
}) {
  return (
    <div className={`p-8 text-center bg-white border border-black/10 rounded-2xl max-w-md mx-auto my-6 shadow-xs ${className}`}>
      <div className="w-12 h-12 rounded-full bg-black/5 text-ink/60 flex items-center justify-center mx-auto mb-3">
        <Icon size={24} />
      </div>
      <h3 className="font-display font-bold text-lg text-ink mb-1">{title}</h3>
      <p className="text-xs text-ink/60 font-normal leading-relaxed mb-4">{message}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

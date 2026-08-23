export default function Skeleton({ shape = 'card', count = 1, className = '' }) {
  const items = Array.from({ length: count })

  const renderShape = (idx) => {
    switch (shape) {
      case 'table-row':
        return (
          <div key={idx} className={`w-full h-12 bg-black/5 rounded-xl animate-pulse flex items-center px-4 gap-4 ${className}`}>
            <div className="w-8 h-8 rounded-full bg-black/10 flex-shrink-0" />
            <div className="h-4 bg-black/10 rounded w-1/4" />
            <div className="h-4 bg-black/10 rounded w-1/3" />
            <div className="h-4 bg-black/10 rounded w-1/6 ml-auto" />
          </div>
        )

      case 'chart':
        return (
          <div key={idx} className={`w-full h-64 bg-black/5 rounded-2xl p-6 animate-pulse flex flex-col justify-between ${className}`}>
            <div className="flex justify-between items-center">
              <div className="h-4 bg-black/10 rounded w-1/3" />
              <div className="h-4 bg-black/10 rounded w-1/6" />
            </div>
            <div className="h-36 bg-black/10 rounded-xl w-full" />
            <div className="flex justify-between gap-2">
              <div className="h-3 bg-black/10 rounded w-1/12" />
              <div className="h-3 bg-black/10 rounded w-1/12" />
              <div className="h-3 bg-black/10 rounded w-1/12" />
              <div className="h-3 bg-black/10 rounded w-1/12" />
            </div>
          </div>
        )

      case 'card':
      default:
        return (
          <div key={idx} className={`w-full h-36 bg-black/5 rounded-2xl p-6 animate-pulse space-y-3 ${className}`}>
            <div className="h-4 bg-black/10 rounded w-1/3" />
            <div className="h-8 bg-black/10 rounded w-1/2" />
            <div className="h-3 bg-black/10 rounded w-2/3" />
          </div>
        )
    }
  }

  return <div className="space-y-3 w-full">{items.map((_, i) => renderShape(i))}</div>
}

export function SkeletonRow({ className = '' }) {
  return <Skeleton shape="table-row" count={1} className={className} />
}

export function SkeletonStatRow({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} shape="card" />
      ))}
    </div>
  )
}

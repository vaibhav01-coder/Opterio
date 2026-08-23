export default function FullPageLoader({ message }) {
  return (
    <div className="page-loader">
      <div className="page-loader__panel">
        <div className="page-loader__mark" />
        <p>{message}</p>
      </div>
    </div>
  )
}

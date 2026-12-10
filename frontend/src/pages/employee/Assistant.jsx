import SentinelChat from '../../components/SentinelChat'

export default function AssistantPage() {
  return (
    <div className="h-[calc(100vh-120px)] w-full flex flex-col">
      <SentinelChat context="authenticated" layout="full" />
    </div>
  )
}

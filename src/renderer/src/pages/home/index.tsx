import { useRef } from 'react'

export default function Page() {
  const webviewRef = useRef<HTMLDivElement>(null)

  const handleCreateContentView = () => {
    const rect = webviewRef.current?.getBoundingClientRect()
    if (!rect) return

    const { width, height, left, top } = rect

    window.electron.ipcRenderer.invoke('create-content-view', {
      width,
      height,
      x: left,
      y: top
    })
  }

  return (
    <div className="flex h-full flex-1 flex-col">
      <button onClick={handleCreateContentView}>创建</button>

      <div ref={webviewRef} className="w-full h-full"></div>
    </div>
  )
}

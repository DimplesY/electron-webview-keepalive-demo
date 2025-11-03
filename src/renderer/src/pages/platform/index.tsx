import { useWebview } from '@renderer/atoms/webview'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

export default function Page() {
  const location = useLocation()
  const webviewRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<'vertical' | 'horizontal'>('vertical')

  const { createWebView, showWebView, hideWebView, webviews } = useWebview()

  const toggleLayout = () => {
    setLayout((prev) => (prev === 'vertical' ? 'horizontal' : 'vertical'))
  }

  useEffect(() => {
    showWebView(0, webviewRef)
  }, [layout])

  useEffect(() => {
    const task =
      webviews.length <= 0
        ? createWebView({
            partition: 'persist:electron-webview-request',
            src: `https://reactrouter.com/start/data/routing#dynamic-segments`
          })
        : Promise.resolve()

    task.then(() => {
      showWebView(0, webviewRef)
    })

    const handleResize = () => {
      showWebView(0, webviewRef)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      hideWebView(0)
      window.removeEventListener('resize', handleResize)
    }
  }, [location.pathname])

  return (
    <div className={`w-full h-full flex  ${layout == 'horizontal' ? 'flex-row' : 'flex-col'}`}>
      <div
        className={`${layout == 'horizontal' ? 'w-30 h-full border-r border-gray-200 border-solid' : 'w-full h-10'}`}
      >
        <button onClick={toggleLayout}>Switch Layout</button>
      </div>

      <div ref={webviewRef} className="w-full h-full"></div>
    </div>
  )
}

import { useWebview } from '@renderer/atoms/webview'
import { createPortal } from 'react-dom'

export function WebviewProvider({ children }: React.PropsWithChildren) {
  const { webviews } = useWebview()

  const WebviewPortal = createPortal(
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none">{webviews}</div>,
    document.body
  )

  return (
    <>
      {children}
      {WebviewPortal}
    </>
  )
}

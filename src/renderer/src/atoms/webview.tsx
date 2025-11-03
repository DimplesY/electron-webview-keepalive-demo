import { WebviewTag } from 'electron'
import { atom, useAtom } from 'jotai'
import { RefObject, useCallback } from 'react'

const kebabRE = /\B([A-Z])/g

function kebabCase(str: string) {
  return str.replace(kebabRE, '-$1').toLowerCase()
}

interface WebviewInfo {
  webview: WebviewTag
  eventListeners: Map<string, EventListenerOrEventListenerObject>
}

export const webviewRefs: WebviewInfo[] = []

export const webviewsAtom = atom<React.ReactElement[]>([])
export const currentWebViewAtom = atom<WebviewTag | null>(null)

export const registerWebviewRef = (ref: WebviewTag) => {
  webviewRefs.push({
    webview: ref,
    eventListeners: new Map()
  })
}

export const unregisterWebviewEvents = (webview: WebviewTag) => {
  const webviewInfo = webviewRefs.find((info) => info.webview === webview)
  if (webviewInfo) {
    webviewInfo.eventListeners.forEach((listener, eventName) => {
      webviewInfo.webview.removeEventListener(eventName, listener)
    })
    webviewInfo.eventListeners.clear()

    const index = webviewRefs.findIndex((info) => info.webview === webview)
    if (index > -1) {
      webviewRefs.splice(index, 1)
    }
  }
}

export const removeWebviewEventListener = (
  webview: WebviewTag,
  eventName: string,
  listener: EventListenerOrEventListenerObject
) => {
  const webviewInfo = webviewRefs.find((info) => info.webview === webview)
  if (webviewInfo) {
    webviewInfo.webview.removeEventListener(eventName, listener)
    webviewInfo.eventListeners.delete(eventName)
  }
}

export const cleanupAllWebviews = () => {
  webviewRefs.forEach((webviewInfo) => {
    unregisterWebviewEvents(webviewInfo.webview)
    Object.assign(webviewInfo.webview.style, {
      display: 'none',
      width: 0,
      height: 0
    })
  })

  webviewRefs.length = 0
}

export interface WebviewProps {
  partition: string
  src: string
  [key: `on${string & Capitalize<string>}`]: (...args: unknown[]) => void
}

export const useWebview = () => {
  const [webviews, setWebviews] = useAtom(webviewsAtom)
  const [currentWebView, setCurrentWebView] = useAtom(currentWebViewAtom)

  const showWebView = (index: number, el: RefObject<HTMLDivElement | null>) => {
    if (!el?.current || index >= webviewRefs.length) return
    const { width, height, left, top } = el.current.getBoundingClientRect()

    webviewRefs.forEach((webviewInfo, idx) => {
      Object.assign(webviewInfo.webview.style, {
        zIndex: idx === index ? 1 : 0,
        width: `${width}px`,
        height: `${height}px`,
        left: `${left}px`,
        top: `${top}px`
      })
    })

    if (index < webviewRefs.length) {
      setCurrentWebView(webviewRefs[index].webview)
    }
  }

  const hideWebView = (index: number) => {
    if (index >= webviewRefs.length) return

    Object.assign(webviewRefs[index].webview.style, {
      zIndex: 0,
      width: 0,
      height: 0,
      left: 0,
      top: 0
    })
  }

  const destroyWebView = useCallback(
    (index: number) => {
      if (index >= webviewRefs.length) return

      const webviewInfo = webviewRefs[index]

      // 注销所有事件
      unregisterWebviewEvents(webviewInfo.webview)

      // 隐藏并移除样式
      Object.assign(webviewInfo.webview.style, {
        display: 'none',
        width: 0,
        height: 0
      })

      // 更新状态
      setWebviews((prev) => {
        const newWebviews = [...prev]
        newWebviews.splice(index, 1)
        return newWebviews
      })

      // 如果当前激活的是被销毁的 webview，则清空
      if (currentWebView === webviewInfo.webview) {
        setCurrentWebView(null)
      }
    },
    [webviews, setWebviews, currentWebView, setCurrentWebView]
  )

  const createWebView = useCallback(
    (props: WebviewProps) => {
      const { resolve, promise } = Promise.withResolvers<WebviewTag>()

      const handleLoaded = (ref: WebviewTag) => {
        const webviewInfo = webviewRefs.find((info) => info.webview === ref)
        if (!webviewInfo) return

        const handlers = Object.entries(props ?? {}).filter(([key]) => key.startsWith('on'))

        handlers.forEach(([key, value]) => {
          const eventName = kebabCase(key.replace('on', ''))
          const listener = value as EventListener

          ref.addEventListener(eventName, listener)
          webviewInfo.eventListeners.set(eventName, listener)
        })

        const domReadyListener = () => {
          console.log('dom-ready')
          resolve(ref)
        }

        ref.addEventListener('dom-ready', domReadyListener)
        webviewInfo.eventListeners.set('dom-ready', domReadyListener)
      }

      const webview = (
        <webview
          key={webviews.length + 1}
          ref={(ref) => {
            if (ref) {
              registerWebviewRef(ref as WebviewTag)
              handleLoaded(ref as WebviewTag)
            }
          }}
          style={{
            width: 0,
            height: 0,
            boxSizing: 'border-box',
            position: 'absolute',
            pointerEvents: 'auto'
          }}
          {...props}
        />
      )

      setWebviews([...webviews, webview])

      return promise
    },
    [webviews, setWebviews]
  )

  return {
    createWebView,
    showWebView,
    hideWebView,
    destroyWebView,
    webviews,
    currentWebView
  }
}

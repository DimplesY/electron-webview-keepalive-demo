import {
  BrowserWindow,
  WebContentsView,
  Rectangle,
  WebContentsViewConstructorOptions
} from 'electron'
import { join } from 'path'

type WebViewId = string

interface WebViewItem {
  id: WebViewId
  url: string
  contentView: WebContentsView
  bounds: Rectangle
}

interface WebViewConfig extends WebContentsViewConstructorOptions {
  preloadScriptPath?: string
  devTools?: boolean
}

// 配置管理类 - 单一职责
class WebViewConfiguration {
  private static defaultConfig: WebViewConfig = {
    webPreferences: {
      preload: join(__dirname, '../preload/webview.js'),
      sandbox: false,
      webviewTag: true,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  }

  public static getConfig(
    customConfig?: Partial<WebViewConfig>
  ): WebContentsViewConstructorOptions {
    const config = { ...this.defaultConfig, ...customConfig }

    // 处理自定义 preload 路径
    if (customConfig?.preloadScriptPath) {
      config.webPreferences = {
        ...config.webPreferences,
        preload: join(__dirname, customConfig.preloadScriptPath)
      }
    }

    return config
  }
}

// 状态管理类 - 单一职责
class WebViewStateManager {
  private webViewItems: Map<WebViewId, WebViewItem> = new Map()
  private currentWebViewId: WebViewId | null = null

  public saveWebView(contentView: WebContentsView, url: string, bounds: Rectangle): WebViewId {
    const id = crypto.randomUUID()
    this.webViewItems.set(id, {
      id,
      url,
      contentView,
      bounds
    })
    return id
  }

  public getWebView(id: WebViewId): WebViewItem | undefined {
    return this.webViewItems.get(id)
  }

  public getCurrentWebView(): WebViewItem | undefined {
    return this.currentWebViewId ? this.webViewItems.get(this.currentWebViewId) : undefined
  }

  public setCurrentWebView(id: WebViewId): boolean {
    if (this.webViewItems.has(id)) {
      this.currentWebViewId = id
      return true
    }
    return false
  }

  public getAllWebViews(): WebViewItem[] {
    return Array.from(this.webViewItems.values())
  }

  public removeWebView(id: WebViewId): boolean {
    if (id === this.currentWebViewId) {
      this.currentWebViewId = null
    }
    return this.webViewItems.delete(id)
  }
}

// WebView 创建器 - 单一职责
class WebViewCreator {
  constructor(private config?: Partial<WebViewConfig>) {}

  public async createWebView(
    window: BrowserWindow,
    url: string,
    bounds: Rectangle
  ): Promise<WebContentsView> {
    try {
      const contentView = new WebContentsView(WebViewConfiguration.getConfig(this.config))

      // 验证父窗口
      if (!window.contentView) {
        throw new Error('BrowserWindow does not have a contentView')
      }

      // 添加到窗口
      window.contentView.addChildView(contentView)
      contentView.setBounds(bounds)

      // 异步加载 URL
      await contentView.webContents.loadURL(url)

      // 可选开发者工具
      if (this.config?.devTools !== false) {
        contentView.webContents.openDevTools({ mode: 'detach' })
      }

      return contentView
    } catch (error) {
      console.error('Failed to create WebContentsView:', error)
      throw new Error(
        `WebView creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      )
    }
  }
}

// 主服务类 - 协调其他类
class WebContentsViewService {
  private static instance: WebContentsViewService
  private stateManager: WebViewStateManager
  private webViewCreator: WebViewCreator

  private constructor(config?: Partial<WebViewConfig>) {
    this.stateManager = new WebViewStateManager()
    this.webViewCreator = new WebViewCreator(config)
  }

  public static getInstance(config?: Partial<WebViewConfig>): WebContentsViewService {
    if (!WebContentsViewService.instance) {
      WebContentsViewService.instance = new WebContentsViewService(config)
    }
    return WebContentsViewService.instance
  }

  public getCurrentContentView(): WebContentsView | null {
    const current = this.stateManager.getCurrentWebView()
    return current?.contentView || null
  }

  public setCurrentContentView(contentView: WebContentsView): boolean {
    // 查找对应的 webView
    for (const item of this.stateManager.getAllWebViews()) {
      if (item.contentView === contentView) {
        return this.stateManager.setCurrentWebView(item.id)
      }
    }
    return false
  }

  public saveCurrentWebView(): WebViewId | null {
    const current = this.stateManager.getCurrentWebView()
    if (current) {
      return current.id
    }
    return null
  }

  public async createAndSaveWebView(
    window: BrowserWindow,
    url: string,
    bounds: Rectangle
  ): Promise<{ id: WebViewId; contentView: WebContentsView }> {
    const contentView = await this.webViewCreator.createWebView(window, url, bounds)
    const id = this.stateManager.saveWebView(contentView, url, bounds)
    this.stateManager.setCurrentWebView(id)

    return { id, contentView }
  }

  public getWebViewById(id: WebViewId): WebViewItem | undefined {
    return this.stateManager.getWebView(id)
  }

  public removeWebView(id: WebViewId): boolean {
    const item = this.stateManager.getWebView(id)
    if (item) {
      // 安全移除视图
      item.contentView.webContents.close()
      return this.stateManager.removeWebView(id)
    }
    return false
  }

  public getWebViewCount(): number {
    return this.stateManager.getAllWebViews().length
  }
}

// 工厂函数，提供更灵活的创建方式
export const createWebContentsViewService = (
  config?: Partial<WebViewConfig>
): WebContentsViewService => {
  return WebContentsViewService.getInstance(config)
}
// 默认导出单例
export const webContentsViewService = createWebContentsViewService()

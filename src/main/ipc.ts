import { BrowserWindow, ipcMain } from 'electron'
import { webContentsViewService } from './service'

export function registerIPC(window: BrowserWindow) {
  // 创建 content view
  ipcMain.handle('create-content-view', async (_event, bounds: Electron.Rectangle) => {
    await webContentsViewService.createAndSaveWebView(window, 'https://www.baidu.com', bounds)
  })
  // 显示 content view
  ipcMain.handle('show-content-view', () => {})
  // 隐藏 content view
  ipcMain.handle('hide-content-view', () => {})
  // 销毁 content view
  ipcMain.handle('destroy-content-view', () => {})
}

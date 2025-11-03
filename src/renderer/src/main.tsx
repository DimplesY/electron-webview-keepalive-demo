import './styles/globals.css'

import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { WebviewProvider } from './providers/webview-provider'
import { lazy } from 'react'

const root = createRoot(document.getElementById('root')!)

const router = createBrowserRouter([
  {
    path: '/',
    Component: lazy(() => import('./layout/root')),
    children: [
      {
        index: true,
        Component: lazy(() => import('./pages/home'))
      },
      {
        path: ':platform',
        Component: lazy(() => import('./pages/platform'))
      }
    ]
  }
])

root.render(
  <WebviewProvider>
    <RouterProvider router={router} />
  </WebviewProvider>
)

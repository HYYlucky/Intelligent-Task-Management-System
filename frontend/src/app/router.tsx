import { createBrowserRouter } from 'react-router-dom'

import { RootLayout } from './root-layout'
import { HomePage } from '../pages/home-page'
import { TasksPage } from '../pages/tasks-page'
import { AIPage } from '../pages/ai-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'ai', element: <AIPage /> },
    ],
  },
])

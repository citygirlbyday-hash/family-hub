import './App.css'
import { useState, useEffect } from 'react'
import Schedule from './components/Schedule'
import TodoList from './components/TodoList'
import Menu from './components/Menu'
import ShoppingList from './components/ShoppingList'
import TodayView from './components/TodayView'
import Highlights from './components/Highlights'

const _now = new Date()
const weekday = _now.toLocaleDateString('en-US', { weekday: 'long' })
const dateStr = _now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

const SCHEDULE_KEY = 'familyhub-schedule'
const TODOS_KEY = 'familyhub-todos'
const MENU_KEY = 'familyhub-menu'

const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MEALS = ['Breakfast', 'Lunch', 'Dinner']
const emptyMenu = () =>
  Object.fromEntries(FULL_DAYS.map(day => [day, Object.fromEntries(MEALS.map(meal => [meal, '']))]))

function loadSchedule(stored) {
  const parsed = JSON.parse(stored)
  if (!parsed.events) return { events: parsed, recurring: [], done: {} }
  return { events: parsed.events || {}, recurring: parsed.recurring || [], done: parsed.done || {} }
}

const DEFAULT_TASKS = [
  { id: 1, text: 'Groceries', done: false, doneAt: null, assignedTo: '', recurrence: 'none' },
  { id: 2, text: 'Pick up kids at 3pm', done: false, doneAt: null, assignedTo: '', recurrence: 'none' },
]

const TABS = [
  { id: 'today', label: 'Today' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'todos', label: 'To-Dos' },
  { id: 'shopping', label: 'Shopping' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('today')

  const [scheduleData, setScheduleData] = useState(() => {
    try {
      const stored = localStorage.getItem(SCHEDULE_KEY)
      return stored ? loadSchedule(stored) : { events: {}, recurring: [], done: {} }
    } catch {
      return { events: {}, recurring: [], done: {} }
    }
  })

  const [tasks, setTasks] = useState(() => {
    try {
      const stored = localStorage.getItem(TODOS_KEY)
      return stored ? JSON.parse(stored) : DEFAULT_TASKS
    } catch {
      return DEFAULT_TASKS
    }
  })

  useEffect(() => {
    localStorage.setItem(SCHEDULE_KEY, JSON.stringify(scheduleData))
  }, [scheduleData])

  useEffect(() => {
    localStorage.setItem(TODOS_KEY, JSON.stringify(tasks))
  }, [tasks])

  const [menuData, setMenuData] = useState(() => {
    try {
      const stored = localStorage.getItem(MENU_KEY)
      return stored ? JSON.parse(stored) : emptyMenu()
    } catch {
      return emptyMenu()
    }
  })

  useEffect(() => {
    localStorage.setItem(MENU_KEY, JSON.stringify(menuData))
  }, [menuData])

  return (
    <div className="dashboard">
      <header>
        <h1>Family Hub</h1>
        <p className="date-day">{weekday}</p>
        <p className="date-full">{dateStr}</p>
      </header>

      <nav className="tab-bar" aria-label="Main sections">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'tab-btn--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main>
        <div className={`today-section ${activeTab === 'today' ? 'active' : ''}`}>
          <Highlights scheduleData={scheduleData} tasks={tasks} menu={menuData} />
          <div className="today-wrapper">
            <TodayView
              scheduleData={scheduleData}
              setScheduleData={setScheduleData}
              tasks={tasks}
              setTasks={setTasks}
              menu={menuData}
            />
          </div>
        </div>
        <div className="top-row">
          <div className={`top-panel ${activeTab === 'schedule' ? 'active' : ''}`}>
            <Schedule scheduleData={scheduleData} setScheduleData={setScheduleData} />
          </div>
          <div className={`top-panel ${activeTab === 'todos' ? 'active' : ''}`}>
            <TodoList tasks={tasks} setTasks={setTasks} />
          </div>
          <div className={`top-panel ${activeTab === 'shopping' ? 'active' : ''}`}>
            <ShoppingList />
          </div>
        </div>
        <Menu menu={menuData} setMenu={setMenuData} />
      </main>
    </div>
  )
}

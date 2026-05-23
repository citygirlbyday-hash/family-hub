function toKey(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseTime(timeStr) {
  if (!timeStr || !timeStr.trim()) return Infinity
  const s = timeStr.trim().toUpperCase()
  const isPM = s.includes('PM')
  const isAM = s.includes('AM')
  const digits = s.replace(/[^0-9:]/g, '').trim()
  if (!digits) return Infinity
  const parts = digits.split(':')
  let hours = parseInt(parts[0], 10)
  const mins = parts[1] ? parseInt(parts[1], 10) : 0
  if (isNaN(hours)) return Infinity
  if (isPM && hours < 12) hours += 12
  if (isAM && hours === 12) hours = 0
  return hours * 60 + mins
}

function isTemplateApplicable(template, dateKey) {
  if (dateKey < template.startDate) return false
  if (template.recurrence === 'daily') return true
  if (template.recurrence === 'weekly') {
    const start = new Date(template.startDate + 'T12:00:00')
    const view = new Date(dateKey + 'T12:00:00')
    const diffDays = Math.round((view - start) / 86400000)
    return diffDays % 7 === 0
  }
  return false
}

function isEffectivelyDone(task) {
  const recurrence = task.recurrence || 'none'
  if (recurrence === 'none') return task.done || false
  if (!task.doneAt) return false
  if (recurrence === 'daily') {
    return new Date(task.doneAt).toDateString() === new Date().toDateString()
  }
  if (recurrence === 'weekly') {
    return Date.now() - task.doneAt < 7 * 24 * 60 * 60 * 1000
  }
  return false
}

const MEALS = ['Breakfast', 'Lunch', 'Dinner']

export default function TodayView({ scheduleData, setScheduleData, tasks, setTasks, menu }) {
  const todayKey = toKey(new Date())
  const todayFullDay = new Date().toLocaleDateString('en-US', { weekday: 'long' })
  const todayMeals = menu[todayFullDay] || {}

  const dayEvents = (scheduleData.events[todayKey] || []).map(e => ({ ...e, isRecurring: false }))
  const recurringForDay = scheduleData.recurring
    .filter(t => isTemplateApplicable(t, todayKey))
    .map(t => ({ ...t, done: scheduleData.done[`${t.id}_${todayKey}`] || false, isRecurring: true }))
  const todayItems = [...dayEvents, ...recurringForDay]
    .sort((a, b) => parseTime(a.time) - parseTime(b.time))

  const pendingTasks = tasks.filter(t => !isEffectivelyDone(t))

  function toggleEvent(item) {
    if (item.isRecurring) {
      const compKey = `${item.id}_${todayKey}`
      setScheduleData(prev => ({
        ...prev,
        done: { ...prev.done, [compKey]: !prev.done[compKey] },
      }))
    } else {
      setScheduleData(prev => ({
        ...prev,
        events: {
          ...prev.events,
          [todayKey]: prev.events[todayKey].map(e => e.id === item.id ? { ...e, done: !e.done } : e),
        },
      }))
    }
  }

  function toggleTask(id) {
    setTasks(prev => prev.map(t => {
      if (t.id !== id) return t
      const recurrence = t.recurrence || 'none'
      const isDone = isEffectivelyDone(t)
      if (recurrence === 'none') return { ...t, done: !isDone }
      return { ...t, doneAt: isDone ? null : Date.now() }
    }))
  }

  return (
    <>
      <div className="card card--schedule">
        <h2>📅 Today's Schedule</h2>
        {todayItems.length === 0 ? (
          <p className="empty-msg">Nothing scheduled for today.</p>
        ) : (
          <ul className="schedule-list">
            {todayItems.map(item => (
              <li key={item.id} className={`schedule-item ${item.done ? 'done' : ''}`}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleEvent(item)}
                  aria-label={item.text}
                />
                <span className="event-content">
                  {item.time
                    ? <><span className="event-time">{item.time}</span><span className="event-sep"> • </span></>
                    : null}
                  <span className="event-text">{item.text}</span>
                  {item.assignedTo
                    ? <span className="event-member"> — {item.assignedTo}</span>
                    : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card card--todos">
        <h2>✅ Today's Tasks</h2>
        {pendingTasks.length === 0 ? (
          <p className="empty-msg">All caught up!</p>
        ) : (
          <ul className="task-list">
            {pendingTasks.map(task => (
              <li key={task.id}>
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => toggleTask(task.id)}
                  aria-label={task.text}
                />
                <span className="task-content">
                  <span className="task-text">{task.text}</span>
                  {task.assignedTo
                    ? <span className="task-member"> — {task.assignedTo}</span>
                    : null}
                  {task.recurrence && task.recurrence !== 'none'
                    ? <span className="recurrence-badge">{task.recurrence === 'daily' ? 'Daily' : 'Weekly'}</span>
                    : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card card--menu">
        <h2>🍽 Today's Menu</h2>
        <ul className="today-menu-list">
          {MEALS.map(meal => (
            <li key={meal} className="today-menu-item">
              <span className="today-menu-label">{meal}</span>
              {todayMeals[meal]
                ? <span className="today-menu-value">{todayMeals[meal]}</span>
                : <span className="today-menu-empty">Not planned</span>}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

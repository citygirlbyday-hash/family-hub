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

const SPECIAL_KEYWORDS = ['birthday', 'anniversary', 'graduation', 'party', 'celebration', 'wedding']

export default function Highlights({ scheduleData, tasks, menu }) {
  const todayKey = toKey(new Date())
  const todayFullDay = new Date().toLocaleDateString('en-US', { weekday: 'long' })
  const highlights = []

  // 1. Pending recurring tasks (priority 1 — most urgent)
  const pendingRecurring = tasks.filter(t => t.recurrence !== 'none' && !isEffectivelyDone(t))
  if (pendingRecurring.length === 1) {
    const t = pendingRecurring[0]
    const who = t.assignedTo ? ` · ${t.assignedTo}` : ''
    highlights.push({
      icon: '⚠️',
      text: `${t.text}${who} not done yet`,
      priority: 1,
      cls: 'highlight--warn',
    })
  } else if (pendingRecurring.length > 1) {
    highlights.push({
      icon: '⚠️',
      text: `${pendingRecurring.length} recurring tasks still pending`,
      priority: 1,
      cls: 'highlight--warn',
    })
  }

  // 2. Today's upcoming schedule events with a time (priority 2)
  const dayEvents = (scheduleData.events[todayKey] || []).map(e => ({ ...e, isRecurring: false }))
  const recurringForDay = scheduleData.recurring
    .filter(t => isTemplateApplicable(t, todayKey))
    .map(t => ({ ...t, done: scheduleData.done[`${t.id}_${todayKey}`] || false, isRecurring: true }))
  const upcomingEvents = [...dayEvents, ...recurringForDay]
    .filter(item => !item.done && item.time)
    .sort((a, b) => parseTime(a.time) - parseTime(b.time))
    .slice(0, 2)

  upcomingEvents.forEach(item => {
    const who = item.assignedTo ? ` · ${item.assignedTo}` : ''
    highlights.push({
      icon: '📅',
      text: `${item.text}${who} at ${item.time}`,
      priority: 2,
      cls: 'highlight--event',
    })
  })

  // 3. Tonight's dinner (priority 3)
  const todayMeals = menu[todayFullDay] || {}
  if (todayMeals['Dinner']) {
    highlights.push({
      icon: '🍽️',
      text: `Dinner: ${todayMeals['Dinner']}`,
      priority: 3,
      cls: 'highlight--menu',
    })
  }

  // 4. Special events (birthdays etc.) in next 7 days (priority 4)
  for (let i = 1; i <= 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const k = toKey(d)
    const events = scheduleData.events[k] || []
    const special = events.filter(e =>
      SPECIAL_KEYWORDS.some(kw => e.text.toLowerCase().includes(kw))
    )
    if (special.length > 0) {
      const dayLabel = i === 1 ? 'tomorrow' : d.toLocaleDateString('en-US', { weekday: 'long' })
      highlights.push({
        icon: '🎉',
        text: `${special[0].text} · ${dayLabel}`,
        priority: 4,
        cls: 'highlight--special',
      })
    }
    if (highlights.length >= 5) break
  }

  const shown = highlights.sort((a, b) => a.priority - b.priority).slice(0, 5)

  if (shown.length === 0) return null

  return (
    <div className="card card--highlights">
      <h2>🌟 Today's Highlights</h2>
      <ul className="highlights-list">
        {shown.map((h, i) => (
          <li key={i} className={`highlight-item ${h.cls}`}>
            <span className="highlight-icon">{h.icon}</span>
            <span className="highlight-text">{h.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

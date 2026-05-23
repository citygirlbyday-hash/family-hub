import { useState } from 'react'
import { familyMembers } from '../data/familyMembers'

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

function formatLabel(date) {
  const todayKey = toKey(new Date())
  const key = toKey(date)
  const diff = (new Date(key) - new Date(todayKey)) / 86400000
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  if (diff === 0) return `Today · ${weekday}`
  if (diff === 1) return `Tomorrow · ${weekday}`
  if (diff === -1) return `Yesterday · ${weekday}`
  return weekday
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

export default function Schedule({ scheduleData, setScheduleData }) {
  const [current, setCurrent] = useState(new Date())
  const [input, setInput] = useState('')
  const [timeInput, setTimeInput] = useState('')
  const [memberInput, setMemberInput] = useState('')
  const [recurrenceInput, setRecurrenceInput] = useState('none')
  const [editing, setEditing] = useState(null)
  const [editDraft, setEditDraft] = useState({ time: '', text: '', assignedTo: '' })

  const key = toKey(current)

  const dayEvents = (scheduleData.events[key] || []).map(e => ({ ...e, isRecurring: false }))
  const recurringForDay = scheduleData.recurring
    .filter(t => isTemplateApplicable(t, key))
    .map(t => ({ ...t, done: scheduleData.done[`${t.id}_${key}`] || false, isRecurring: true }))
  const allItems = [...dayEvents, ...recurringForDay]
    .sort((a, b) => parseTime(a.time) - parseTime(b.time))

  function navigate(offset) {
    setEditing(null)
    setCurrent(prev => {
      const d = new Date(prev)
      d.setDate(d.getDate() + offset)
      return d
    })
  }

  function addItem() {
    const text = input.trim()
    if (!text) return
    if (recurrenceInput !== 'none') {
      setScheduleData(prev => ({
        ...prev,
        recurring: [...prev.recurring, {
          id: Date.now(),
          time: timeInput.trim(),
          text,
          assignedTo: memberInput,
          recurrence: recurrenceInput,
          startDate: key,
        }],
      }))
    } else {
      setScheduleData(prev => ({
        ...prev,
        events: {
          ...prev.events,
          [key]: [...(prev.events[key] || []), {
            id: Date.now(),
            time: timeInput.trim(),
            text,
            assignedTo: memberInput,
            done: false,
          }],
        },
      }))
    }
    setInput('')
    setTimeInput('')
    setMemberInput('')
    setRecurrenceInput('none')
  }

  function toggleItem(item) {
    if (item.isRecurring) {
      const compKey = `${item.id}_${key}`
      setScheduleData(prev => ({
        ...prev,
        done: { ...prev.done, [compKey]: !prev.done[compKey] },
      }))
    } else {
      setScheduleData(prev => ({
        ...prev,
        events: {
          ...prev.events,
          [key]: prev.events[key].map(e => e.id === item.id ? { ...e, done: !e.done } : e),
        },
      }))
    }
  }

  function deleteItem(item) {
    if (item.isRecurring) {
      setScheduleData(prev => ({
        ...prev,
        recurring: prev.recurring.filter(t => t.id !== item.id),
      }))
    } else {
      setScheduleData(prev => ({
        ...prev,
        events: {
          ...prev.events,
          [key]: prev.events[key].filter(e => e.id !== item.id),
        },
      }))
    }
  }

  function startEdit(item) {
    setEditing(item.id)
    setEditDraft({ time: item.time || '', text: item.text, assignedTo: item.assignedTo || '' })
  }

  function saveEdit() {
    const text = editDraft.text.trim()
    if (!text) return
    const isTemplate = scheduleData.recurring.some(t => t.id === editing)
    if (isTemplate) {
      setScheduleData(prev => ({
        ...prev,
        recurring: prev.recurring.map(t =>
          t.id === editing
            ? { ...t, time: editDraft.time.trim(), text, assignedTo: editDraft.assignedTo }
            : t
        ),
      }))
    } else {
      setScheduleData(prev => ({
        ...prev,
        events: {
          ...prev.events,
          [key]: prev.events[key].map(e =>
            e.id === editing
              ? { ...e, time: editDraft.time.trim(), text, assignedTo: editDraft.assignedTo }
              : e
          ),
        },
      }))
    }
    setEditing(null)
  }

  function cancelEdit() {
    setEditing(null)
  }

  const isToday = key === toKey(new Date())

  return (
    <div className="card card--schedule">
      <h2>📅 Schedule</h2>
      <div className="nav-row">
        <button className="nav-btn" onClick={() => navigate(-1)} aria-label="Previous day">‹</button>
        <span className="nav-label">{formatLabel(current)}</span>
        <button className="nav-btn" onClick={() => navigate(1)} aria-label="Next day">›</button>
      </div>
      <div className="nav-today">
        <button
          className={`today-btn ${isToday ? 'today-btn--active' : ''}`}
          onClick={() => { setEditing(null); setCurrent(new Date()) }}
          disabled={isToday}
        >
          Today
        </button>
      </div>

      {allItems.length === 0 ? (
        <p className="empty-msg schedule-empty">No events scheduled for this day.</p>
      ) : (
        <ul className="schedule-list">
          {allItems.map(item => {
            const isEditing = editing === item.id
            return (
              <li key={item.id} className={`schedule-item ${item.done ? 'done' : ''} ${isEditing ? 'is-editing' : ''}`}>
                {isEditing ? (
                  <div className="inline-edit">
                    <input
                      autoFocus
                      type="text"
                      className="inline-edit-input inline-edit-title"
                      value={editDraft.text}
                      onChange={e => setEditDraft(prev => ({ ...prev, text: e.target.value }))}
                      placeholder="Event title"
                      onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
                    />
                    <div className="inline-edit-bottom">
                      <input
                        type="text"
                        className="inline-edit-input inline-edit-time"
                        value={editDraft.time}
                        onChange={e => setEditDraft(prev => ({ ...prev, time: e.target.value }))}
                        placeholder="Time (optional)"
                        onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
                      />
                      <select
                        className="event-select"
                        value={editDraft.assignedTo}
                        onChange={e => setEditDraft(prev => ({ ...prev, assignedTo: e.target.value }))}
                      >
                        <option value="">Anyone</option>
                        {familyMembers.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                      <button className="save-btn" onClick={saveEdit}>Save</button>
                      <button className="cancel-btn" onClick={cancelEdit}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => toggleItem(item)}
                      aria-label={item.text}
                    />
                    <span
                      className="event-content"
                      onClick={() => startEdit(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={e => e.key === 'Enter' && startEdit(item)}
                    >
                      {item.time
                        ? <><span className="event-time">{item.time}</span><span className="event-sep"> • </span></>
                        : null}
                      <span className="event-text">{item.text}</span>
                      {item.assignedTo
                        ? <span className="event-member"> — {item.assignedTo}</span>
                        : null}
                      {item.recurrence && item.recurrence !== 'none'
                        ? <span className="recurrence-badge">{item.recurrence === 'daily' ? 'Daily' : 'Weekly'}</span>
                        : null}
                    </span>
                    <button
                      className="delete-btn"
                      onClick={() => deleteItem(item)}
                      aria-label="Delete"
                    >×</button>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="event-input">
        <input
          type="text"
          placeholder="Event title…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addItem()}
        />
        <div className="event-input-bottom">
          <input
            type="text"
            placeholder="Time (optional)"
            value={timeInput}
            onChange={e => setTimeInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addItem()}
          />
          <select
            className="event-select"
            value={memberInput}
            onChange={e => setMemberInput(e.target.value)}
          >
            <option value="">Anyone</option>
            {familyMembers.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <select
            className="recurrence-select"
            value={recurrenceInput}
            onChange={e => setRecurrenceInput(e.target.value)}
          >
            <option value="none">Once</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
          <button onClick={addItem}>Add</button>
        </div>
      </div>
    </div>
  )
}

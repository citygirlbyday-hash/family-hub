import { familyMembers } from '../data/familyMembers'
import { useState } from 'react'

export function isEffectivelyDone(task) {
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

export default function TodoList({ tasks, setTasks }) {
  const [input, setInput] = useState('')
  const [memberInput, setMemberInput] = useState('')
  const [recurrenceInput, setRecurrenceInput] = useState('none')
  const [editing, setEditing] = useState(null)
  const [editDraft, setEditDraft] = useState({ text: '', assignedTo: '' })

  function addTask() {
    const text = input.trim()
    if (!text) return
    setTasks(prev => [...prev, {
      id: Date.now(),
      text,
      done: false,
      doneAt: null,
      assignedTo: memberInput,
      recurrence: recurrenceInput,
    }])
    setInput('')
    setMemberInput('')
    setRecurrenceInput('none')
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

  function deleteTask(id) {
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  function startEdit(task) {
    setEditing(task.id)
    setEditDraft({ text: task.text, assignedTo: task.assignedTo || '' })
  }

  function saveEdit() {
    const text = editDraft.text.trim()
    if (!text) return
    setTasks(prev => prev.map(t =>
      t.id === editing ? { ...t, text, assignedTo: editDraft.assignedTo } : t
    ))
    setEditing(null)
  }

  function cancelEdit() {
    setEditing(null)
  }

  return (
    <div className="card card--todos">
      <h2>✅ To-Dos</h2>
      {tasks.length === 0 && <p className="empty-msg">No tasks yet.</p>}
      <ul className="task-list">
        {tasks.map(task => {
          const isDone = isEffectivelyDone(task)
          const isEditing = editing === task.id
          return (
            <li key={task.id} className={`${isDone ? 'done' : ''} ${isEditing ? 'is-editing' : ''}`}>
              {isEditing ? (
                <div className="inline-edit">
                  <input
                    autoFocus
                    type="text"
                    className="inline-edit-input inline-edit-title"
                    value={editDraft.text}
                    onChange={e => setEditDraft(prev => ({ ...prev, text: e.target.value }))}
                    placeholder="Task title"
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
                  />
                  <div className="inline-edit-bottom">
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
                    checked={isDone}
                    onChange={() => toggleTask(task.id)}
                    aria-label={task.text}
                  />
                  <span
                    className="task-content"
                    onClick={() => startEdit(task)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && startEdit(task)}
                  >
                    <span className="task-text">{task.text}</span>
                    {task.assignedTo
                      ? <span className="task-member"> — {task.assignedTo}</span>
                      : null}
                    {task.recurrence && task.recurrence !== 'none'
                      ? <span className="recurrence-badge">{task.recurrence === 'daily' ? 'Daily' : 'Weekly'}</span>
                      : null}
                  </span>
                  <button className="delete-btn" onClick={() => deleteTask(task.id)} aria-label="Delete">×</button>
                </>
              )}
            </li>
          )
        })}
      </ul>
      <div className="todo-input">
        <input
          type="text"
          placeholder="Add a task…"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addTask()}
        />
        <div className="todo-input-bottom">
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
          <button onClick={addTask}>Add</button>
        </div>
      </div>
    </div>
  )
}

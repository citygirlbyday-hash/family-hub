import { useState, Fragment } from 'react'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MEALS = ['Breakfast', 'Lunch', 'Dinner']

export default function Menu({ menu, setMenu }) {

  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')

  function startEdit(day, meal) {
    setEditing({ day, meal })
    setDraft(menu[day][meal])
  }

  function commit() {
    if (!editing) return
    const { day, meal } = editing
    setMenu(prev => ({
      ...prev,
      [day]: { ...prev[day], [meal]: draft.trim() },
    }))
    setEditing(null)
    setDraft('')
  }

  function cancel() {
    setEditing(null)
    setDraft('')
  }

  function clearCell(day, meal, e) {
    e.stopPropagation()
    setMenu(prev => ({
      ...prev,
      [day]: { ...prev[day], [meal]: '' },
    }))
  }

  function handleKey(e) {
    if (e.key === 'Enter') commit()
    if (e.key === 'Escape') cancel()
  }

  return (
    <div className="card menu-card card--menu">
      <h2>🍽 Weekly Menu</h2>
      <div className="menu-scroll">
        <div className="menu-matrix">

          {/* Header row */}
          <div className="matrix-corner" />
          {FULL_DAYS.map((day, i) => (
            <div key={day} className="matrix-day-header">{DAYS[i]}</div>
          ))}

          {/* Meal rows */}
          {MEALS.map(meal => (
            <Fragment key={meal}>
              <div className="matrix-meal-label">{meal}</div>
              {FULL_DAYS.map(day => {
                const isEditing = editing?.day === day && editing?.meal === meal
                const value = menu[day][meal]
                return (
                  <div
                    key={day}
                    className={`matrix-cell ${value ? 'has-value' : 'empty'} ${isEditing ? 'is-editing' : ''}`}
                    onClick={() => !isEditing && startEdit(day, meal)}
                  >
                    {isEditing ? (
                      <input
                        autoFocus
                        type="text"
                        value={draft}
                        onChange={e => setDraft(e.target.value)}
                        onBlur={commit}
                        onKeyDown={handleKey}
                        placeholder="Add meal…"
                        onClick={e => e.stopPropagation()}
                      />
                    ) : value ? (
                      <>
                        <span className="cell-text">{value}</span>
                        <button
                          className="cell-clear"
                          onClick={e => clearCell(day, meal, e)}
                          aria-label="Remove"
                        >×</button>
                      </>
                    ) : (
                      <span className="cell-placeholder">+</span>
                    )}
                  </div>
                )
              })}
            </Fragment>
          ))}

        </div>
      </div>
    </div>
  )
}

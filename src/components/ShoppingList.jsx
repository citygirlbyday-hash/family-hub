import { useState, useEffect } from 'react'

const STORAGE_KEY = 'familyhub-shopping'
const CATEGORIES = ['Grocery', 'Other']

const emptyList = () =>
  Object.fromEntries(CATEGORIES.map(cat => [cat, []]))

export default function ShoppingList() {
  const [lists, setLists] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : emptyList()
    } catch {
      return emptyList()
    }
  })
  const [inputs, setInputs] = useState({ Grocery: '', Other: '' })

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lists))
  }, [lists])

  function addItem(cat) {
    const text = inputs[cat].trim()
    if (!text) return
    setLists(prev => ({
      ...prev,
      [cat]: [...prev[cat], { id: Date.now(), text, done: false }],
    }))
    setInputs(prev => ({ ...prev, [cat]: '' }))
  }

  function toggleItem(cat, id) {
    setLists(prev => ({
      ...prev,
      [cat]: prev[cat].map(item => item.id === id ? { ...item, done: !item.done } : item),
    }))
  }

  function deleteItem(cat, id) {
    setLists(prev => ({
      ...prev,
      [cat]: prev[cat].filter(item => item.id !== id),
    }))
  }

  return (
    <div className="card card--shopping">
      <h2>🛒 Shopping List</h2>
      {CATEGORIES.map((cat, i) => (
        <div key={cat} className={`shop-category ${i < CATEGORIES.length - 1 ? 'shop-category--border' : ''}`}>
          <h3 className="shop-heading">{cat}</h3>
          {lists[cat].length === 0 && <p className="empty-msg">No items yet.</p>}
          <ul className="task-list">
            {lists[cat].map(item => (
              <li key={item.id} className={item.done ? 'done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleItem(cat, item.id)}
                  />
                  <span>{item.text}</span>
                </label>
                <button
                  className="delete-btn"
                  onClick={() => deleteItem(cat, item.id)}
                  aria-label="Delete"
                >×</button>
              </li>
            ))}
          </ul>
          <div className="input-row input-row--below">
            <input
              type="text"
              placeholder={`Add ${cat.toLowerCase()} item…`}
              value={inputs[cat]}
              onChange={e => setInputs(prev => ({ ...prev, [cat]: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && addItem(cat)}
            />
            <button onClick={() => addItem(cat)}>Add</button>
          </div>
        </div>
      ))}
    </div>
  )
}

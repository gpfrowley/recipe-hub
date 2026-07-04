import { useState } from 'react'
import { UNITS, CATEGORIES, emptyIngredient, emptyRecipe } from '../data/nutritionConstants'

const inputClass = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const labelClass = 'block text-xs font-medium text-gray-600 mb-1'

export default function RecipeForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial || emptyRecipe())

  const setField = (field, value) => setForm(f => ({ ...f, [field]: value }))
  const setMacro = (field, value) => setForm(f => ({ ...f, macrosPerServing: { ...f.macrosPerServing, [field]: value } }))

  const setIngredient = (id, patch) => {
    setForm(f => ({
      ...f,
      ingredients: f.ingredients.map(ing => (ing.id === id ? { ...ing, ...patch } : ing)),
    }))
  }
  const addIngredientRow = () => setForm(f => ({ ...f, ingredients: [...f.ingredients, emptyIngredient()] }))
  const removeIngredientRow = (id) => setForm(f => ({ ...f, ingredients: f.ingredients.filter(ing => ing.id !== id) }))

  const canSave = form.name.trim().length > 0 && Number(form.batchServings) > 0

  const handleSave = () => {
    const cleanedIngredients = form.ingredients
      .filter(ing => ing.name.trim().length > 0)
      .map(ing => ({ ...ing, qty: Number(ing.qty) || 0 }))
    onSave({
      ...form,
      name: form.name.trim(),
      batchServings: Number(form.batchServings) || 1,
      macrosPerServing: {
        calories: Number(form.macrosPerServing.calories) || 0,
        protein: Number(form.macrosPerServing.protein) || 0,
        carbs: Number(form.macrosPerServing.carbs) || 0,
        fat: Number(form.macrosPerServing.fat) || 0,
      },
      ingredients: cleanedIngredients,
    })
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-3 space-y-4">
      <div>
        <label className={labelClass}>Recipe name</label>
        <input type="text" value={form.name} onChange={e => setField('name', e.target.value)} placeholder="e.g. Beef & lentil ragu" className={inputClass} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>Category</label>
          <select value={form.category} onChange={e => setField('category', e.target.value)} className={inputClass}>
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Servings per full batch</label>
          <input type="text" inputMode="numeric" value={form.batchServings} onChange={e => setField('batchServings', e.target.value)} className={inputClass} />
        </div>
      </div>

      <div>
        <label className={labelClass}>Macros per serving</label>
        <div className="grid grid-cols-4 gap-2">
          {['calories', 'protein', 'carbs', 'fat'].map(field => (
            <div key={field}>
              <input
                type="text"
                inputMode="decimal"
                placeholder={field === 'calories' ? 'kcal' : `${field[0].toUpperCase()}${field.slice(1)} g`}
                value={form.macrosPerServing[field]}
                onChange={e => setMacro(field, e.target.value)}
                className={`${inputClass} text-center`}
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className={labelClass + ' mb-0'}>Ingredients (for one full batch)</label>
          <button onClick={addIngredientRow} className="text-xs text-blue-600 font-medium">+ Add ingredient</button>
        </div>
        <div className="space-y-2">
          {form.ingredients.map(ing => (
            <div key={ing.id} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ingredient"
                value={ing.name}
                onChange={e => setIngredient(ing.id, { name: e.target.value })}
                className={`${inputClass} flex-1`}
              />
              <input
                type="text"
                inputMode="decimal"
                placeholder="Qty"
                value={ing.qty}
                onChange={e => setIngredient(ing.id, { qty: e.target.value })}
                className={`${inputClass} w-16 text-center`}
              />
              <select value={ing.unit} onChange={e => setIngredient(ing.id, { unit: e.target.value })} className={`${inputClass} w-20`}>
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
              <button onClick={() => removeIngredientRow(ing.id)} className="text-gray-400 hover:text-red-500 px-1" aria-label="Remove ingredient">✕</button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass}>Prep notes</label>
        <textarea value={form.prepNotes} onChange={e => setField('prepNotes', e.target.value)} rows={2} className={inputClass} placeholder="Batch cook method, order of operations..." />
      </div>
      <div>
        <label className={labelClass}>Freezer notes</label>
        <textarea value={form.freezerNotes} onChange={e => setField('freezerNotes', e.target.value)} rows={2} className={inputClass} placeholder="How it holds up frozen, reheat instructions, anything to add fresh after thawing..." />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={handleSave}
          disabled={!canSave}
          className="flex-1 bg-blue-600 disabled:bg-gray-300 text-white rounded-lg py-2 text-sm font-semibold"
        >
          Save recipe
        </button>
        <button onClick={onCancel} className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-semibold">
          Cancel
        </button>
      </div>
    </div>
  )
}

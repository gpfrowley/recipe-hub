import { useState } from 'react'

const categoryLabel = { lunch: 'Lunch', dinner: 'Dinner', either: 'Lunch or Dinner' }

export default function RecipeCard({ recipe, onEdit, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const m = recipe.macrosPerServing || {}

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-3">
      <div className="flex items-start justify-between">
        <div className="flex-1 cursor-pointer" onClick={() => setExpanded(x => !x)}>
          <h3 className="text-base font-bold text-gray-900">{recipe.name}</h3>
          <div className="text-xs text-gray-500">{categoryLabel[recipe.category] || recipe.category} · {recipe.batchServings} servings/batch</div>
        </div>
        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 whitespace-nowrap">
          {m.calories || 0} kcal
        </span>
      </div>

      <div className="flex gap-3 mt-2 text-xs text-gray-500">
        <span>P {m.protein || 0}g</span>
        <span>C {m.carbs || 0}g</span>
        <span>F {m.fat || 0}g</span>
        <span className="ml-auto text-blue-600 cursor-pointer" onClick={() => setExpanded(x => !x)}>
          {expanded ? 'Hide details' : 'Show details'}
        </span>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
          <div>
            <div className="text-xs font-medium text-gray-600 mb-1">Ingredients (full batch)</div>
            <ul className="text-sm text-gray-700 space-y-0.5">
              {(recipe.ingredients || []).map(ing => (
                <li key={ing.id}>{ing.qty} {ing.unit} {ing.name}</li>
              ))}
            </ul>
          </div>
          {recipe.prepNotes && (
            <div>
              <div className="text-xs font-medium text-gray-600 mb-1">Prep</div>
              <p className="text-sm text-gray-600">{recipe.prepNotes}</p>
            </div>
          )}
          {recipe.freezerNotes && (
            <div>
              <div className="text-xs font-medium text-gray-600 mb-1">Freezer notes</div>
              <p className="text-sm text-gray-600">{recipe.freezerNotes}</p>
            </div>
          )}
          <div className="flex gap-4 pt-1">
            <button onClick={() => onEdit(recipe)} className="text-sm text-blue-600 underline">Edit</button>
            <button onClick={() => onDelete(recipe.id)} className="text-sm text-red-500 underline">Delete</button>
          </div>
        </div>
      )}
    </div>
  )
}

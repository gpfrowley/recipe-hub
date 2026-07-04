import { useState, useMemo } from 'react'
import { RecipeProvider, useRecipes } from './context/RecipeContext'
import RecipeForm from './components/RecipeForm'
import RecipeCard from './components/RecipeCard'

const TABS = [
  { id: 'recipes', label: 'Recipes' },
  { id: 'plan', label: 'Meal Plan' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'goals', label: 'Goals' },
]

function round1(n) {
  return Math.round(n * 10) / 10
}

const inputClass = 'border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

// Suggested portion multiplier: how many standard servings of this recipe
// make up one eating portion, given per-meal calorie/protein targets.
// Uses whichever macro requires the larger multiplier, so both targets are met
// (protein is usually the binding constraint for training-focused meals).
function suggestedPortion(recipe, goals) {
  const m = recipe.macrosPerServing || {}
  const targets = []
  if (goals.calories && m.calories > 0) targets.push(Number(goals.calories) / m.calories)
  if (goals.protein && m.protein > 0) targets.push(Number(goals.protein) / m.protein)
  if (targets.length === 0) return 1
  return Math.max(...targets)
}

function RecipeHub() {
  const { recipes, addRecipe, importRecipes, updateRecipe, deleteRecipe, mealPlan, setMealPlanEntry, clearMealPlan, goals, updateGoals } = useRecipes()
  const [tab, setTab] = useState('recipes')
  const [formOpen, setFormOpen] = useState(false)
  const [editingRecipe, setEditingRecipe] = useState(null)
  const [checkedIngredients, setCheckedIngredients] = useState({})
  const [importText, setImportText] = useState('')
  const [importMsg, setImportMsg] = useState('')

  const openNewForm = () => { setEditingRecipe(null); setFormOpen(true) }
  const openEditForm = (recipe) => { setEditingRecipe(recipe); setFormOpen(true) }

  const handleSaveRecipe = (data) => {
    if (editingRecipe) updateRecipe(editingRecipe.id, data)
    else addRecipe(data)
    setFormOpen(false)
    setEditingRecipe(null)
  }

  const handleDeleteRecipe = (id) => {
    if (confirm('Delete this recipe? This also removes it from the meal plan.')) deleteRecipe(id)
  }

  const handleImport = () => {
    try {
      const parsed = JSON.parse(importText)
      const count = importRecipes(parsed)
      setImportMsg(`Imported ${count} recipe${count === 1 ? '' : 's'}.`)
      setImportText('')
    } catch (e) {
      setImportMsg('Could not parse that JSON — check it\'s valid and try again.')
    }
  }

  const exportJson = () => {
    const text = JSON.stringify(recipes.map(({ id, ...rest }) => rest), null, 2)
    navigator.clipboard?.writeText(text)
    setImportMsg('Recipes copied to clipboard as JSON.')
  }

  // Per-recipe computed plan data: portion size, batches required, macros per meal
  const planData = useMemo(() => {
    return recipes.map(r => {
      const entry = mealPlan[r.id]
      const portionMultiplier = entry?.portionMultiplier ?? round1(suggestedPortion(r, goals))
      const mealsPlanned = entry?.mealsPlanned ?? 0
      const totalServingsNeeded = portionMultiplier * mealsPlanned
      const batchesNeeded = r.batchServings > 0 ? Math.ceil(totalServingsNeeded / r.batchServings) : 0
      const m = r.macrosPerServing || {}
      return {
        recipe: r,
        portionMultiplier,
        mealsPlanned,
        batchesNeeded,
        perMeal: {
          calories: m.calories * portionMultiplier,
          protein: m.protein * portionMultiplier,
          carbs: m.carbs * portionMultiplier,
          fat: m.fat * portionMultiplier,
        },
      }
    })
  }, [recipes, mealPlan, goals])

  const activePlanEntries = planData.filter(p => p.mealsPlanned > 0)

  const planSummary = useMemo(() => {
    return activePlanEntries.reduce((acc, p) => {
      acc.meals += p.mealsPlanned
      acc.calories += p.perMeal.calories * p.mealsPlanned
      acc.protein += p.perMeal.protein * p.mealsPlanned
      acc.carbs += p.perMeal.carbs * p.mealsPlanned
      acc.fat += p.perMeal.fat * p.mealsPlanned
      return acc
    }, { meals: 0, calories: 0, protein: 0, carbs: 0, fat: 0 })
  }, [activePlanEntries])

  const shoppingList = useMemo(() => {
    const map = new Map()
    activePlanEntries.forEach(({ recipe, batchesNeeded }) => {
      ;(recipe.ingredients || []).forEach(ing => {
        const key = `${ing.name.trim().toLowerCase()}|${ing.unit}`
        const qty = (Number(ing.qty) || 0) * batchesNeeded
        if (map.has(key)) {
          map.get(key).qty += qty
        } else {
          map.set(key, { name: ing.name.trim(), unit: ing.unit, qty })
        }
      })
    })
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [activePlanEntries])

  const toggleChecked = (key) => setCheckedIngredients(prev => ({ ...prev, [key]: !prev[key] }))

  const copyShoppingList = () => {
    const text = shoppingList.map(item => `${round1(item.qty)} ${item.unit} ${item.name}`).join('\n')
    navigator.clipboard?.writeText(text)
  }

  const hasGoals = goals.calories || goals.protein

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-4 pb-20">
        <h1 className="text-xl font-bold text-gray-900 mb-4">Recipe Hub</h1>

        <div className="flex bg-gray-100 rounded-lg p-1 mb-4">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tab === t.id ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'recipes' && (
          <div>
            {formOpen && (
              <RecipeForm
                initial={editingRecipe}
                onSave={handleSaveRecipe}
                onCancel={() => { setFormOpen(false); setEditingRecipe(null) }}
              />
            )}
            {!formOpen && (
              <div className="flex gap-2 mb-3">
                <button onClick={openNewForm} className="flex-1 bg-blue-600 text-white rounded-lg py-2.5 text-sm font-semibold">
                  + Add recipe manually
                </button>
              </div>
            )}

            {!formOpen && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-3">
                <h3 className="text-sm font-bold text-gray-900 mb-1">Import from Claude</h3>
                <p className="text-xs text-gray-500 mb-2">
                  Ask Claude to build a recipe (with macros calculated) and paste the JSON it gives you here.
                </p>
                <textarea
                  value={importText}
                  onChange={e => setImportText(e.target.value)}
                  rows={4}
                  placeholder='[{"name": "...", "category": "dinner", ...}]'
                  className={`${inputClass} w-full font-mono text-xs`}
                />
                <div className="flex gap-2 mt-2">
                  <button onClick={handleImport} disabled={!importText.trim()} className="flex-1 bg-gray-900 disabled:bg-gray-300 text-white rounded-lg py-2 text-xs font-semibold">
                    Import
                  </button>
                  <button onClick={exportJson} disabled={recipes.length === 0} className="flex-1 bg-gray-100 disabled:text-gray-300 text-gray-700 rounded-lg py-2 text-xs font-semibold">
                    Export existing as JSON
                  </button>
                </div>
                {importMsg && <p className="text-xs text-gray-500 mt-2">{importMsg}</p>}
              </div>
            )}

            {recipes.length === 0 && !formOpen && (
              <p className="text-sm text-gray-400 text-center py-8">No recipes yet. Add your rotation to get started.</p>
            )}
            {recipes.map(r => (
              <RecipeCard key={r.id} recipe={r} onEdit={openEditForm} onDelete={handleDeleteRecipe} />
            ))}
          </div>
        )}

        {tab === 'plan' && (
          <div>
            {recipes.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">Add recipes first, then build this month's batch here.</p>
            )}
            {!hasGoals && recipes.length > 0 && (
              <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mb-3">
                Set your per-meal calorie/protein targets in the Goals tab to auto-suggest portion sizes.
              </p>
            )}
            {planData.map(p => {
              const { recipe: r, portionMultiplier, mealsPlanned, batchesNeeded, perMeal } = p
              return (
                <div key={r.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{r.name}</div>
                      <div className="text-xs text-gray-500">
                        {Math.round(perMeal.calories)} kcal · {round1(perMeal.protein)}g protein per meal
                      </div>
                    </div>
                    {mealsPlanned > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 whitespace-nowrap">
                        {batchesNeeded} batch{batchesNeeded === 1 ? '' : 'es'}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-gray-500 mb-1">Portion size (× standard serving)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={portionMultiplier}
                        onChange={e => setMealPlanEntry(r.id, { portionMultiplier: Number(e.target.value) || 0, mealsPlanned })}
                        className={`${inputClass} w-full text-center`}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-gray-500 mb-1">Meals planned this cycle</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={mealsPlanned}
                        onChange={e => setMealPlanEntry(r.id, { portionMultiplier, mealsPlanned: Number(e.target.value) || 0 })}
                        className={`${inputClass} w-full text-center`}
                      />
                    </div>
                  </div>
                </div>
              )
            })}

            {activePlanEntries.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 mt-4">
                <h3 className="text-sm font-bold text-gray-900 mb-2">This cycle — {planSummary.meals} meals</h3>
                <div className="grid grid-cols-4 gap-2 text-center text-xs text-gray-600">
                  <div><div className="font-bold text-gray-900">{Math.round(planSummary.calories)}</div>kcal total</div>
                  <div><div className="font-bold text-gray-900">{round1(planSummary.protein)}g</div>protein</div>
                  <div><div className="font-bold text-gray-900">{round1(planSummary.carbs)}g</div>carbs</div>
                  <div><div className="font-bold text-gray-900">{round1(planSummary.fat)}g</div>fat</div>
                </div>
                <button onClick={clearMealPlan} className="text-xs text-red-500 underline mt-3">Clear plan</button>
              </div>
            )}
          </div>
        )}

        {tab === 'shopping' && (
          <div>
            {shoppingList.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-8">Build a meal plan to generate a shopping list.</p>
            )}
            {shoppingList.length > 0 && (
              <>
                <button onClick={copyShoppingList} className="w-full bg-gray-100 text-gray-700 rounded-lg py-2 text-sm font-semibold mb-3">
                  Copy list
                </button>
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 divide-y divide-gray-100">
                  {shoppingList.map(item => {
                    const key = `${item.name.toLowerCase()}|${item.unit}`
                    return (
                      <label key={key} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!checkedIngredients[key]}
                          onChange={() => toggleChecked(key)}
                          className="w-4 h-4"
                        />
                        <span className={`flex-1 text-sm ${checkedIngredients[key] ? 'line-through text-gray-300' : 'text-gray-800'}`}>
                          {item.name}
                        </span>
                        <span className="text-sm font-semibold text-gray-500">{round1(item.qty)} {item.unit}</span>
                      </label>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'goals' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
            <h3 className="text-sm font-bold text-gray-900 mb-1">Per-meal targets</h3>
            <p className="text-xs text-gray-500 mb-3">
              Used to suggest a portion size for each recipe (the larger of the two required multipliers is used, so both targets are met).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Calories per meal</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goals.calories}
                  onChange={e => updateGoals({ calories: e.target.value })}
                  className={`${inputClass} w-full`}
                  placeholder="e.g. 700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Protein per meal (g)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goals.protein}
                  onChange={e => updateGoals({ protein: e.target.value })}
                  className={`${inputClass} w-full`}
                  placeholder="e.g. 45"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <RecipeProvider>
      <RecipeHub />
    </RecipeProvider>
  )
}

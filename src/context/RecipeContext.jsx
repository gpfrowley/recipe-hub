import { createContext, useContext, useCallback } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

const RecipeContext = createContext(null)

const DEFAULT_GOALS = { calories: '', protein: '' }

export function RecipeProvider({ children }) {
  const [recipes, setRecipes] = useLocalStorage('rh_recipes', [])
  // mealPlan: { [recipeId]: { portionMultiplier, mealsPlanned } }
  // portionMultiplier = how many "standard servings" make up one eating portion
  // mealsPlanned = how many times you'll eat that portion this cook cycle
  const [mealPlan, setMealPlan] = useLocalStorage('rh_mealPlan', {})
  // goals: per-meal calorie/protein targets, used to suggest portionMultiplier
  const [goals, setGoals] = useLocalStorage('rh_goals', DEFAULT_GOALS)

  const addRecipe = useCallback((recipe) => {
    const id = recipe.id || `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    setRecipes(prev => [...prev, { ...recipe, id }])
    return id
  }, [setRecipes])

  // Bulk import — used by the "Import from Claude" JSON paste feature.
  // Accepts a single recipe object or an array of them. Always assigns fresh IDs
  // so importing never collides with existing recipes.
  const importRecipes = useCallback((data) => {
    const list = Array.isArray(data) ? data : [data]
    setRecipes(prev => {
      const withIds = list.map((r, i) => ({
        ...r,
        id: `recipe-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      }))
      return [...prev, ...withIds]
    })
    return list.length
  }, [setRecipes])

  const updateRecipe = useCallback((id, data) => {
    setRecipes(prev => prev.map(r => (r.id === id ? { ...r, ...data, id } : r)))
  }, [setRecipes])

  const deleteRecipe = useCallback((id) => {
    setRecipes(prev => prev.filter(r => r.id !== id))
    setMealPlan(prev => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [setRecipes, setMealPlan])

  const setMealPlanEntry = useCallback((recipeId, patch) => {
    setMealPlan(prev => {
      const current = prev[recipeId] || { portionMultiplier: 1, mealsPlanned: 0 }
      const next = { ...current, ...patch }
      if (!next.mealsPlanned || next.mealsPlanned <= 0) {
        if (!(recipeId in prev)) return prev
        const copy = { ...prev }
        delete copy[recipeId]
        return copy
      }
      return { ...prev, [recipeId]: next }
    })
  }, [setMealPlan])

  const clearMealPlan = useCallback(() => setMealPlan({}), [setMealPlan])

  const updateGoals = useCallback((patch) => {
    setGoals(prev => ({ ...prev, ...patch }))
  }, [setGoals])

  return (
    <RecipeContext.Provider value={{
      recipes,
      addRecipe,
      importRecipes,
      updateRecipe,
      deleteRecipe,
      mealPlan,
      setMealPlanEntry,
      clearMealPlan,
      goals,
      updateGoals,
    }}>
      {children}
    </RecipeContext.Provider>
  )
}

export function useRecipes() {
  const ctx = useContext(RecipeContext)
  if (!ctx) throw new Error('useRecipes must be used within RecipeProvider')
  return ctx
}

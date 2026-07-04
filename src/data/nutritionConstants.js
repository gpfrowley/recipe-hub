export const UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'piece', 'can', 'pack']

export const CATEGORIES = [
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'either', label: 'Lunch or Dinner' },
]

export function emptyIngredient() {
  return { id: `ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: '', qty: '', unit: 'g' }
}

export function emptyRecipe() {
  return {
    id: null,
    name: '',
    category: 'dinner',
    batchServings: 5,
    macrosPerServing: { calories: '', protein: '', carbs: '', fat: '' },
    ingredients: [emptyIngredient()],
    prepNotes: '',
    freezerNotes: '',
  }
}

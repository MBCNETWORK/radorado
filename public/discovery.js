// Only catalog IDs can be returned. A stale or malformed history is harmless.
export function draw(ids, recent, current, random = Math.random) {
  const catalog = new Set(ids)
  const history = Array.isArray(recent) ? recent : []
  const seen = new Set(history.filter(id => catalog.has(id)))
  const choices = [...catalog].filter(id => id !== current)
  if (!choices.length) return null

  let pool = choices.filter(id => !seen.has(id))
  if (!pool.length) {
    const last = history.at(-1)
    seen.clear()
    pool = choices.length > 1 ? choices.filter(id => id !== last) : choices
  }
  const id = pool[Math.floor(random() * pool.length)]
  return {id, recent: [...seen, id]}
}

// Normalize the lookup copy only. The displayed title and query stay intact.
export function searchText(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase()
}

// One insertion, deletion, replacement or adjacent swap in a title word.
function nearWord(a, b) {
  if (a.length > b.length) return nearWord(b, a)
  if (b.length - a.length > 1 || a.length < 4 || b.length > 40) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1)
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

export function searchCollection(index, query) {
  const text = searchText(query)
  if (!text) {
    const hits = ['Books','Art','Photography','Apps']
      .map(category => index.find(item => item.category === category)).filter(Boolean)
    return {hits, suggested: false}
  }
  const words = text.split(' ')
  const ranked = [], suggestions = []
  const allowSuggestion = text.length <= 80 && /^[a-z ]+$/.test(text)
  for (const item of index) {
    const title = searchText(item.title)
    const tags = searchText(item.category + ' ' + (item.keywords || ''))
    const missing = words.filter(w => !title.includes(w) && !tags.includes(w))
    if (!missing.length) {
      const score = words.every(w => title.includes(w)) ? 3 : item.category === 'Pages' ? 1 : 2
      ranked.push({item, score})
    } else if (!ranked.length && allowSuggestion && missing.length === 1 && suggestions.length < 5 &&
      title.split(/[^a-z0-9]+/).some(t => /^[a-z]+$/.test(t) && nearWord(missing[0], t))) {
      suggestions.push(item)
    }
  }
  if (ranked.length) {
    return {hits: ranked.sort((a,b) => b.score - a.score).map(r => r.item), suggested: false}
  }
  return {hits: suggestions, suggested: suggestions.length > 0}
}

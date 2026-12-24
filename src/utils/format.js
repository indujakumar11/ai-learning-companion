export const formatDate = (time) => new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

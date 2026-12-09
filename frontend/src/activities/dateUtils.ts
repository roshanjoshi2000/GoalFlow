export function localDate(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function currentWeek() {
  const today = new Date()
  const monday = new Date(today)

  monday.setDate(
    today.getDate() - ((today.getDay() + 6) % 7)
  )

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday)

    date.setDate(monday.getDate() + index)

    return {
      date: localDate(date),
      label: date.toLocaleDateString('en-GB', {
        weekday: 'short',
      }),
      isFuture: localDate(date) > localDate(today),
      isToday: localDate(date) === localDate(today),
    }
  })
}

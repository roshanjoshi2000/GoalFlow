const base = 'http://localhost:5000/api'

async function request(path, method, body, token) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? {
        Authorization: `Bearer ${token}`
      } : {})
    },
    ...(body ? {
      body: JSON.stringify(body)
    } : {})
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(JSON.stringify(data))
  }

  return data
}

async function run() {
  const email = `analytics-test-${Date.now()}@example.com`
  const password = 'AnalyticsTest2026!'

  const account = await request(
    '/auth/register',
    'POST',
    {
      fullName: 'Analytics Test User',
      email,
      password
    }
  )

  const token = account.token

  const result = await request(
    '/goals',
    'POST',
    {
      title: 'Historical Study Test',
      category: 'Education',
      trackingType: 'duration',
      target: 100,
      unit: 'minutes',
      frequency: 'daily',
      weight: 1,
      startDate: '2026-12-01'
    },
    token
  )

  const goal = result.goal
  const values = [80,100,40,60,90,70,50,80,30]

  for (let i = 0; i < values.length; i++) {
    const date = `2026-12-${String(i + 1).padStart(2,'0')}`

    await request(
      '/activities',
      'POST',
      {
        goalId: goal.id,
        value: values[i],
        activityDate: date,
        notes: 'Controlled historical test data'
      },
      token
    )

    console.log(`CREATED | ${date} | ${values[i]} minutes`)
  }

  const scores = []

  for (let i = 0; i < values.length; i++) {
    const date = `2026-12-${String(i + 1).padStart(2,'0')}`

    const result = await request(
      `/activities/summary?date=${date}`,
      'GET',
      null,
      token
    )

    if (result.summary.score !== values[i]) {
      throw new Error(`Incorrect score for ${date}`)
    }

    scores.push(result.summary.score)
    console.log(`PASS | ${date} | ${result.summary.score}%`)
  }

  const average = list => Math.round(
    list.reduce((sum, value) => sum + value, 0) / list.length
  )

  console.log('\n===== ANALYTICS TEST ACCOUNT =====')
  console.log('Email:', email)
  console.log('Password:', password)

  console.log('\n===== VERIFIED RESULTS =====')
  console.log('Daily:', scores[8] + '%')
  console.log('Weekly:', average(scores.slice(6)) + '%')
  console.log('Monthly:', average(scores) + '%')
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})

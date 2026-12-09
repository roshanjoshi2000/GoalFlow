const base = 'http://localhost:5000/api'
let passed = 0
let failed = 0

async function request(method, path, token, body) {
  const headers = {
    'Content-Type': 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {})
  })

  return {
    status: response.status,
    data: await response.json()
  }
}

function check(name, condition) {
  if (condition) {
    passed++
    console.log(`PASS | ${name}`)
  } else {
    failed++
    console.log(`FAIL | ${name}`)
  }
}

function requireResult(result, status, label) {
  if (result.status !== status) {
    throw new Error(
      `${label}: expected ${status}, received ${result.status}: ` +
      JSON.stringify(result.data)
    )
  }

  return result.data
}

async function run() {
  console.log('\n======================================')
  console.log(' GOALFLOW ACTIVITY API TEST SUITE')
  console.log('======================================\n')

  const stamp = Date.now()

  const accountA = await request(
    'POST', '/auth/register', null, {
      fullName: 'Activity Test User A',
      email: `activity-a-${stamp}@example.com`,
      password: 'ActivityTest2026!'
    }
  )

  const accountB = await request(
    'POST', '/auth/register', null, {
      fullName: 'Activity Test User B',
      email: `activity-b-${stamp}@example.com`,
      password: 'ActivityTest2026!'
    }
  )

  const token = requireResult(
    accountA, 201, 'Account A registration'
  ).token

  const tokenB = requireResult(
    accountB, 201, 'Account B registration'
  ).token

  const studyResult = await request(
    'POST', '/goals', token, {
      title: 'Study Computer Science',
      category: 'Education',
      trackingType: 'duration',
      target: 120,
      unit: 'minutes',
      frequency: 'daily',
      weight: 2
    }
  )

  const study = requireResult(
    studyResult, 201, 'Study goal creation'
  ).goal

  const wakeResult = await request(
    'POST', '/goals', token, {
      title: 'Wake up early',
      category: 'Lifestyle',
      trackingType: 'completion',
      target: 1,
      frequency: 'daily',
      weight: 1
    }
  )

  const wake = requireResult(
    wakeResult, 201, 'Completion goal creation'
  ).goal

  let r

  r = await request('GET', '/activities')
  check('ACT-01 Authentication protection',
    r.status === 401)

  r = await request('GET', '/activities', token)
  check('ACT-02 Empty activity history',
    r.status === 200 &&
    r.data.activities.length === 0)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-03 Initial discipline score is zero',
    r.status === 200 &&
    r.data.summary.score === 0 &&
    r.data.summary.totalGoals === 2)

  r = await request(
    'POST', '/activities', token, {
      goalId: study.id,
      value: 60,
      notes: 'Morning study session'
    }
  )

  check('ACT-04 Create activity',
    r.status === 201)

  const activity = requireResult(
    r, 201, 'Activity creation'
  ).activity

  r = await request(
    'GET', `/activities/${activity.id}`, token
  )

  check('ACT-05 Retrieve individual activity',
    r.status === 200 &&
    r.data.activity.value === 60)

  r = await request(
    'GET', `/activities?goalId=${study.id}`, token
  )

  check('ACT-06 Filter activity history',
    r.status === 200 &&
    r.data.activities.length === 1)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-07 Weighted discipline score equals 33%',
    r.status === 200 &&
    r.data.summary.score === 33)

  r = await request(
    'PATCH', `/activities/${activity.id}`, token, {
      value: 90,
      notes: 'Updated study duration'
    }
  )

  check('ACT-08 Update activity',
    r.status === 200 &&
    r.data.activity.value === 90)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-09 Updated discipline score equals 50%',
    r.status === 200 &&
    r.data.summary.score === 50)

  r = await request(
    'POST', '/activities', token, {
      goalId: wake.id,
      value: 1
    }
  )

  check('ACT-10 Record completion goal',
    r.status === 201)

  const completion = requireResult(
    r, 201, 'Completion activity creation'
  ).activity

  r = await request(
    'POST', '/activities', token, {
      goalId: wake.id,
      value: 1
    }
  )

  check('ACT-11 Prevent duplicate completion',
    r.status === 409)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-12 Combined discipline score equals 83%',
    r.status === 200 &&
    r.data.summary.score === 83)

  r = await request(
    'PATCH', `/activities/${activity.id}`, token, {
      value: 180
    }
  )

  check('ACT-13 Record overachievement',
    r.status === 200)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-14 Score capped at 100%',
    r.status === 200 &&
    r.data.summary.score === 100)

  r = await request(
    'POST', '/activities', token, {
      goalId: study.id,
      value: -10
    }
  )

  check('ACT-15 Reject negative activity value',
    r.status === 400)

  r = await request(
    'POST', '/activities', token, {
      goalId: study.id,
      value: 30,
      activityDate: '2099-01-01'
    }
  )

  check('ACT-16 Reject future activity date',
    r.status === 400)

  r = await request(
    'POST', '/activities', token, {
      goalId: wake.id,
      value: 2
    }
  )

  check('ACT-17 Reject invalid completion value',
    r.status === 400)

  r = await request(
    'GET', `/activities/${activity.id}`, tokenB
  )

  check('ACT-18 Cross-account read protection',
    r.status === 404)

  r = await request(
    'PATCH', `/activities/${activity.id}`, tokenB, {
      value: 10
    }
  )

  check('ACT-19 Cross-account update protection',
    r.status === 404)

  r = await request(
    'DELETE', `/activities/${activity.id}`, tokenB
  )

  check('ACT-20 Cross-account deletion protection',
    r.status === 404)

  r = await request(
    'POST', '/activities', tokenB, {
      goalId: study.id,
      value: 30
    }
  )

  check('ACT-21 Cross-account goal protection',
    r.status === 404)

  r = await request(
    'GET', '/activities', tokenB
  )

  check('ACT-22 Account history isolation',
    r.status === 200 &&
    r.data.activities.length === 0)

  r = await request(
    'DELETE', `/activities/${activity.id}`, token
  )

  check('ACT-23 Delete activity',
    r.status === 200)

  r = await request(
    'GET', `/activities/${activity.id}`, token
  )

  check('ACT-24 Deleted activity inaccessible',
    r.status === 404)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-25 Recalculate score after deletion',
    r.status === 200 &&
    r.data.summary.score === 33)

  r = await request(
    'DELETE', `/activities/${completion.id}`, token
  )

  check('ACT-26 Undo completion',
    r.status === 200)

  r = await request(
    'GET', '/activities/summary', token
  )

  check('ACT-27 Final discipline score returns to zero',
    r.status === 200 &&
    r.data.summary.score === 0)

  r = await request(
    'GET', '/activities', token
  )

  check('ACT-28 Deleted records excluded from history',
    r.status === 200 &&
    r.data.activities.length === 0)
}

run().catch(error => {
  failed++
  console.error('TEST ERROR:', error.message)
}).finally(() => {
  console.log('\n======================================')
  console.log(` Passed: ${passed}`)
  console.log(` Failed: ${failed}`)
  console.log(` Total:  ${passed + failed}`)
  console.log('======================================')

  if (failed > 0) process.exitCode = 1
})

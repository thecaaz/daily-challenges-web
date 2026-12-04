// Load that climbs in steps: each step ramps to the next rate in 10 s, then holds it. Holding a rate long
// enough lets latency settle, so each step shows what the app does at that rate, and the breaking point is
// the first step where p95 goes past the limit or errors appear.
//
// The rates are iterations started per second, whatever the app's speed (an open model, like real users who
// don't wait for each other). When the app slows down, k6 needs more VUs to keep the rate: requests in
// flight = rate × time per request (Little's law). When it runs out of VUs, it counts dropped_iterations.

const RAMP_SECONDS = 10

/** RATES=5,10,20 and STEP_SECONDS=60 in the environment replace the script's defaults. */
export function stepOptions({ rates, stepSeconds, maxVUs }) {
  const chosenRates = __ENV.RATES ? __ENV.RATES.split(',').map(Number) : rates
  const holdSeconds = Number(__ENV.STEP_SECONDS || stepSeconds) - RAMP_SECONDS
  const stages = chosenRates.flatMap(rate => [
    { target: rate, duration: `${RAMP_SECONDS}s` },
    { target: rate, duration: `${holdSeconds}s` },
  ])
  return {
    executor: 'ramping-arrival-rate',
    startRate: 0,
    timeUnit: '1s',
    preAllocatedVUs: Math.min(maxVUs, 50),
    maxVUs: Number(__ENV.MAX_VUS || maxVUs),
    stages,
  }
}

/** How many iterations the stages start, for sizing data a test uses up (one submission per user and game). */
export function plannedIterations({ stages }) {
  let rate = 0
  return stages.reduce((total, stage) => {
    const seconds = parseInt(stage.duration, 10)
    const iterations = ((rate + stage.target) / 2) * seconds
    rate = stage.target
    return total + iterations
  }, 0)
}

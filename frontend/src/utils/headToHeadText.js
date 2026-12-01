const EN_DASH = '–'

function countOf(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

/** "5–3": wins and losses from the record owner's point of view. Equal scores go to the earlier submission, so there are no ties. */
export function formatRecord({ wins = 0, losses = 0 } = {}) {
  return `${wins}${EN_DASH}${losses}`
}

/** "5 wins, 3 losses": the spoken form of formatRecord. */
export function describeRecord({ wins = 0, losses = 0 } = {}) {
  return `${countOf(wins, 'win')}, ${countOf(losses, 'loss', 'losses')}`
}

/** "alice 3–2 bob": both names with their wins. */
export function formatSeries(record, username, opponentUsername) {
  return `${username} ${formatRecord(record)} ${opponentUsername}`
}

/**
 * Who is on a winning run: "You have won the last 4", "carol won the last
 * meeting". "Won" means the better score by the game's ranking mode, lowest or
 * highest. Empty without meetings, which is when there is no run.
 */
export function describeRun(run, viewerId) {
  if (!run) return ''

  const isViewer = run.winnerUserId === viewerId
  const winner = isViewer ? 'You' : run.winnerUsername
  if (run.length === 1) return `${winner} won the last meeting`
  return `${winner} ${isViewer ? 'have' : 'has'} won the last ${run.length}`
}

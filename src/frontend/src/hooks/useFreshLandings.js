import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'missionControl.landings'

/**
 * Ids of the games the viewer landed since this tab last showed the map, so
 * their flags can be planted in front of them. Nothing is fresh the first
 * time the map is shown.
 *
 * @param {{ id: number, isLanded: boolean, game: { currentScoringDay?: string } }[]} missionGames
 * @returns {Set<number>}
 */
export default function useFreshLandings(missionGames) {
  const [knownKeys] = useState(readKnownKeys)
  const landed = useMemo(() => missionGames.filter(entry => entry.isLanded), [missionGames])
  const landedKeys = landed.map(landingKey).join(',')

  useEffect(() => { rememberKeys(landedKeys) }, [landedKeys])

  return useMemo(
    () => new Set(knownKeys === null ? [] : landed.filter(entry => !knownKeys.includes(landingKey(entry))).map(entry => entry.id)),
    [knownKeys, landed],
  )
}

const landingKey = entry => `${entry.id}@${entry.game.currentScoringDay}`

function readKnownKeys() {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY)?.split(',') ?? null
  } catch {
    return null
  }
}

/** Without storage no landing ever counts as fresh. */
const ignoreStorageUnavailable = () => {}

function rememberKeys(keys) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, keys)
  } catch (error) {
    ignoreStorageUnavailable(error)
  }
}

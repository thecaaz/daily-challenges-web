import { useState } from 'react'

const STORAGE_KEY = 'missionControl.rivalId'

/**
 * The friend the viewer compares themselves with on Mission Control. The pick
 * is remembered in this browser; without one (or once that friend is gone) it
 * is the friend who played last.
 *
 * @param {{ userId: number, lastSubmissionAt?: string }[]} friends
 * @returns {{ rival: object|null, pickRival: (userId: number) => void }}
 */
export default function useRival(friends) {
  const [pickedId, setPickedId] = useState(readStoredId)
  const rival = friends.find(friend => friend.userId === pickedId) ?? lastActiveOf(friends)

  const pickRival = userId => {
    setPickedId(userId)
    storeId(userId)
  }

  return { rival, pickRival }
}

function lastActiveOf(friends) {
  const [latest] = [...friends].sort((a, b) => String(b.lastSubmissionAt ?? '').localeCompare(String(a.lastSubmissionAt ?? '')))
  return latest ?? null
}

function readStoredId() {
  try {
    return Number(window.localStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}

/** Without storage the pick simply lasts until the page is closed. */
const ignoreStorageUnavailable = () => {}

function storeId(userId) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(userId))
  } catch (error) {
    ignoreStorageUnavailable(error)
  }
}

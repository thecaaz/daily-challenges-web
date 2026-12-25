import { useHasAdapter } from './useAdapter'
import { isSafeHttpUrl } from '../utils/safeUrl'

/**
 * Where playing `game` leads: the in-app Play flow when an extension adapter
 * is known to exist for it, otherwise its URL in a new tab; null without a
 * safe http(s) URL. Pass `adapter` when already known (null for "none");
 * without it the extension is asked, and asked again when its adapters change.
 *
 * @returns {{ isInApp: boolean, link: { to: string } | { href: string, target: string, rel: string } } | null}
 */
export default function usePlayTarget(game, adapter) {
  const isSafe = isSafeHttpUrl(game?.url)
  const isAdapterKnown = adapter !== undefined
  const hasLookedUpAdapter = useHasAdapter(isAdapterKnown || !isSafe ? null : game.url)
  const supports = isAdapterKnown ? Boolean(adapter) : hasLookedUpAdapter

  if (!isSafe) return null
  if (supports === true) return { isInApp: true, link: { to: `/play/${game.id}` } }
  return { isInApp: false, link: { href: game.url, target: '_blank', rel: 'noopener noreferrer' } }
}

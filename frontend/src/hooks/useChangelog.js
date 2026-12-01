import api from '../api'
import useAsyncData from './useAsyncData'

/**
 * The changelog markdown from `/info?include=changelog`. It is about 40 KB, so it is fetched only by the
 * open changelog dialog instead of with every page load. `changelog` is '' when it cannot be loaded.
 */
export default function useChangelog() {
  const { data, loading } = useAsyncData(
    () => api.get('/info?include=changelog').then(response => response.data?.changelog ?? ''),
    [],
  )
  return { changelog: data ?? '', loading }
}

import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { loadContentScripts, readManifest } from './loadExtensionScript'

const INJECTOR_ID = 'cutle-precise-ratio-injector'

describe('content script on a Cutle page', () => {
  beforeAll(() => {
    globalThis.browser = { runtime: { sendMessage: () => {}, getManifest: readManifest } }
    window.happyDOM.setURL('https://pfiffel.com/cutle/')
  })

  afterAll(() => {
    delete globalThis.browser
  })

  it('injects the preciseRatio page script once', () => {
    loadContentScripts()
    loadContentScripts()

    const injectors = document.querySelectorAll(`#${INJECTOR_ID}`)
    expect(injectors).toHaveLength(1)
    expect(injectors[0].tagName).toBe('SCRIPT')
    expect(injectors[0].parentNode).toBe(document.head)
    expect(injectors[0].textContent).toContain("ev.data.type !== 'CUTLE_REQUEST_RATIO'")
    expect(injectors[0].textContent).toContain("type: 'CUTLE_PRECISE_RATIO'")
  })
})

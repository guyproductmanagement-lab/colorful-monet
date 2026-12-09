import type { ConfigRow } from 'claude-code'
import type { TestBody } from 'claude-code/testing'
import { expect, test } from 'claude-code/testing'

const QUESTIONS = [
  {
    question: 'Which one?',
    header: 'Pick',
    multiSelect: false,
    options: [
      { label: 'A', description: 'first' },
      { label: 'B', description: 'second' },
    ],
  },
]

const BAND = {
  plugin: 'colorful-monet',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

test('the question dialog gets a framed header, on every surface', async $ => {
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({
      plugin: 'colorful-monet',
      surface,
      component: 'AskUserQuestion',
      props: { tool: 'AskUserQuestion', questions: QUESTIONS },
    })

    expect((await ui.find({ type: 'Text', text: /QUESTION FOR YOU/ }))?.text).toBe(
      '? QUESTION FOR YOU',
    )
    expect((await ui.find({ type: 'Text', text: /question$/ }))?.text).toBe(
      '  1 question',
    )
    await ui.unmount()
  }
})

test('the band shows while a question is open and clears after', async ($, on) => {
  let release: () => void = () => {}
  const answered = new Promise<void>(resolve => {
    release = resolve
  })
  on('tool.call', async () => {
    await answered

    return { result: {} }
  })

  const before = await $.ui.mount(BAND)
  expect(await before.find({ type: 'Text', text: /waiting on you/ })).toBeUndefined()
  await before.unmount()

  const call = $.tool.call({ tool: 'AskUserQuestion', questions: QUESTIONS })
  for (let i = 0; i < 20; i++) await Promise.resolve()

  const during = await $.ui.mount(BAND)
  expect((await during.find({ type: 'Text', text: /waiting on you/ }))?.text).toBe(
    'Claude is waiting on you',
  )
  await during.unmount()

  release()
  await call

  const after = await $.ui.mount(BAND)
  expect(await after.find({ type: 'Text', text: /waiting on you/ })).toBeUndefined()
  await after.unmount()
})

const themeRow = (value: string): ConfigRow => ({
  key: 'theme',
  label: 'Theme',
  kind: 'choice',
  value,
  provider: { plugin: 'engine', tier: 'core' },
  isLocked: false,
})

const ASK = {
  plugin: 'colorful-monet',
  component: 'AskUserQuestion',
  props: { tool: 'AskUserQuestion', questions: QUESTIONS },
} as const

test('neon on a light theme picks the darker hues that read on white', { options: { style: 'neon' } }, async ($, on) => {
  on('config.list', () => ({ value: [themeRow('light-ansi')] }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...ASK, surface })
    expect((await ui.find({ type: 'Text', text: /QUESTION FOR YOU/ }))?.props.color).toBe(
      '#c2009c',
    )
    expect((await ui.find({ type: 'Text', text: /question$/ }))?.props.color).toBe('#007b88')
    await ui.unmount()
  }
})

test('neon on a dark theme keeps the neon hues', { options: { style: 'neon' } }, async ($, on) => {
  on('config.list', () => ({ value: [themeRow('dark-ansi')] }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...ASK, surface })
    expect((await ui.find({ type: 'Text', text: /QUESTION FOR YOU/ }))?.props.color).toBe(
      '#ff2bd6',
    )
    expect((await ui.find({ type: 'Text', text: /question$/ }))?.props.color).toBe('#00f0ff')
    await ui.unmount()
  }
})

const frameColor = async (
  $: Parameters<TestBody>[0],
  surface: 'terminal' | 'desktop',
): Promise<unknown> => {
  const ui = await $.ui.mount({ ...ASK, surface })
  const color = (await ui.find({ type: 'Text', text: /QUESTION FOR YOU/ }))?.props.color
  await ui.unmount()

  return color
}

test('soft is the default: Water Lilies on a dark theme', async ($, on) => {
  on('config.list', () => ({ value: [themeRow('dark')] }))

  for (const surface of ['terminal', 'desktop'] as const) {
    expect(await frameColor($, surface)).toBe('#d79bd0')
  }
})

test('soft on a light theme: Giverny', { options: { style: 'soft' } }, async ($, on) => {
  on('config.list', () => ({ value: [themeRow('light')] }))

  for (const surface of ['terminal', 'desktop'] as const) {
    expect(await frameColor($, surface)).toBe('#8d4a8e')
  }
})

test('neon on a dark theme: the question frame stays #ff2bd6', { options: { style: 'neon' } }, async ($, on) => {
  on('config.list', () => ({ value: [themeRow('dark')] }))

  for (const surface of ['terminal', 'desktop'] as const) {
    expect(await frameColor($, surface)).toBe('#ff2bd6')
  }
})

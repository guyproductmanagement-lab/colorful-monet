import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { REPLY_STYLE } from './reply-style'

// Colors per style and mode. mag: question frame and header; cyan: question
// count; red: permission frame; yel: tool name; the band uses mag, cyan, yel;
// the rest frame code blocks by kind.
type Colors = {
  mag: string
  cyan: string
  red: string
  yel: string
  diff: string
  yaml: string
  ini: string
  json: string
  sql: string
  shell: string
  other: string
}

type Style = 'soft' | 'neon'

const PALETTES: Record<Style, { dark: Colors; light: Colors }> = {
  // Neon, from palette.json: the dark hues for black and dim terminals, and
  // the darker ones from its light variant, which read on a white background.
  neon: {
    dark: {
      mag: '#ff2bd6',
      cyan: '#00f0ff',
      red: '#ff3b5c',
      yel: '#ffe600',
      diff: '#39ff14',
      yaml: '#00f0ff',
      ini: '#ffe600',
      json: '#2e9bff',
      sql: '#ff2bd6',
      shell: '#ff6b85',
      other: '#ff7af0',
    },
    light: {
      mag: '#c2009c',
      cyan: '#007b88',
      red: '#d0103f',
      yel: '#8f6800',
      diff: '#0a8000',
      yaml: '#007b88',
      ini: '#8f6800',
      json: '#0057d6',
      sql: '#c2009c',
      shell: '#b8003c',
      other: '#9c1ad6',
    },
  },
  // Soft: Monet's Water Lilies for dark terminals, Giverny for light ones.
  soft: {
    dark: {
      mag: '#d79bd0',
      cyan: '#7fc9c4',
      red: '#e3797f',
      yel: '#e8cf86',
      diff: '#94c99b',
      yaml: '#7fc9c4',
      ini: '#e8cf86',
      json: '#82aee0',
      sql: '#d79bd0',
      shell: '#e3797f',
      other: '#e6b8e0',
    },
    light: {
      mag: '#8d4a8e',
      cyan: '#2b7470',
      red: '#b0413e',
      yel: '#8a6514',
      diff: '#3f7a43',
      yaml: '#2b7470',
      ini: '#8a6514',
      json: '#2f5f9e',
      sql: '#8d4a8e',
      shell: '#b0413e',
      other: '#763c77',
    },
  },
}

// Claude Code's own theme setting (/config): light, light-ansi and
// light-daltonized (or a label naming light) mean a light terminal; anything
// else, auto included, keeps the dark hues.
const isLight = (theme: unknown): boolean => typeof theme === 'string' && /light/i.test(theme)

const colors = async ($: EngineInterface, style: Style): Promise<Colors> => {
  const palette = PALETTES[style]
  try {
    const row = (await $.config.list()).find(r => r.key === 'theme')

    return isLight(row?.value) ? palette.light : palette.dark
  } catch {
    return palette.dark
  }
}

const LANGUAGE_COLORS: Record<string, keyof Colors> = {
  diff: 'diff',
  yaml: 'yaml',
  yml: 'yaml',
  ini: 'ini',
  json: 'json',
  sql: 'sql',
  bash: 'shell',
  sh: 'shell',
  shell: 'shell',
  powershell: 'shell',
  pwsh: 'shell',
  ps1: 'shell',
}

// How many AskUserQuestion calls are open right now.
const asking = atom({ plugin: 'colorful-monet', key: 'asking' } as const, 0)

export const register: Register = (on, options) => {
  const style: Style = options.style === 'neon' ? 'neon' : 'soft'

  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const { mag: MAGENTA, cyan: CYAN } = await colors($, style)
    const count = e.props.questions.length
    const node = await next(e)

    return (
      <Box flexDirection="column">
        <Box borderStyle="round" borderColor={MAGENTA} paddingX={1}>
          <Text bold color={MAGENTA}>
            ? QUESTION FOR YOU
          </Text>
          <Text color={CYAN}>
            {'  '}
            {count} {count === 1 ? 'question' : 'questions'}
          </Text>
        </Box>
        {node}
      </Box>
    )
  })

  on('ui.render', { component: 'Ask' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const { red: RED, yel: YELLOW } = await colors($, style)
    const node = await next(e)

    return (
      <Box flexDirection="column">
        <Box borderStyle="round" borderColor={RED} paddingX={1}>
          <Text bold color={RED}>
            ! NEEDS YOUR OK
          </Text>
          <Text color={YELLOW}>
            {'  '}
            {e.props.tool}
          </Text>
        </Box>
        {node}
      </Box>
    )
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    await update($, asking, n => n + 1)
    try {
      return await next(e)
    } finally {
      await update($, asking, n => Math.max(0, n - 1))
    }
  }).catch((_, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const open = await read($, asking)
    if (open === 0 || e.props.hasSurvey) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)
    const { mag: MAGENTA, cyan: CYAN, yel: YELLOW } = await colors($, style)

    return (
      <Box>
        <Text bold color={MAGENTA}>
          {'>> '}
        </Text>
        <Text bold color={CYAN}>
          Claude is waiting on you
        </Text>
        <Text color={YELLOW}> : answer the question above </Text>
        <Text bold color={MAGENTA}>
          {'<<'}
        </Text>
      </Box>
    )
  })

  on('ui.render', { component: 'CodeBlock' }, async ($, e, next) => {
    if (!e.props.isClosed) {
      return next(e)
    }

    const { Box } = $.ui.resolve(e)
    const frame = await colors($, style)
    const color = frame[LANGUAGE_COLORS[e.props.language] ?? 'other']
    const node = await next(e)

    return (
      <Box borderStyle="round" borderColor={color} paddingX={1}>
        {node}
      </Box>
    )
  })

  on('prompt.compose', async ($, e, next) => {
    const { sections } = await next(e)

    return {
      sections: [
        ...sections,
        { id: 'colorful-monet:reply-style', text: REPLY_STYLE, scope: 'session' },
      ],
    }
  })
}

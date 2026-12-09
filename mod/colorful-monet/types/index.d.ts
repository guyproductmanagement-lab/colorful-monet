export type OpenQuestions = number

declare module 'claude-code' {
  interface PluginState {
    'colorful-monet': { asking: OpenQuestions }
  }
}

export const terminalUser = 'alaront'
export const sudoPassword = 'warrior4321'

export type TerminalScreen = 'ab' | 'fe' | 'be' | 'pl' | 'ct'
export type TerminalTheme = 'green' | 'amber'
export type TerminalLanguage = 'en' | 'ru'

export type TerminalEffect =
  | { type: 'goto'; screen: TerminalScreen }
  | { type: 'theme'; value: TerminalTheme | 'toggle' }
  | { type: 'sound'; value: 'on' | 'off' | 'toggle' }
  | { type: 'lang'; value: TerminalLanguage }
  | { type: 'glitch' }
  | { type: 'matrix' }
  | { type: 'ding' }
  | { type: 'clear' }
  | { type: 'brick' }
  | { type: 'freeze' }
  | { type: 'reboot' }
  | { type: 'sudo'; args: string[] }

export interface TerminalContext {
  t: (key: string, params?: Record<string, unknown>) => string
  muted: boolean
  theme: TerminalTheme
  history: string[]
  now: Date
  random: () => number
  elevated?: boolean
}

export interface TerminalResult {
  lines: string[]
  effects?: TerminalEffect[]
}

type TerminalCommand = (
  args: string[],
  context: TerminalContext,
) => TerminalResult

const textLines = (
  context: TerminalContext,
  key: string,
  params?: Record<string, unknown>,
): string[] => context.t(key, params).split('\n')

const commands: Record<string, TerminalCommand> = {
  help: (_args, context) => ({
    lines: textLines(context, 'terminal.help'),
  }),
  ls: (_args, context) => ({
    lines: textLines(context, 'terminal.ls'),
  }),
  cd: (args, context) => ({
    lines: [
      args[0]
        ? context.t('terminal.cdDenied', { arg: args[0] })
        : context.t('terminal.cdHome'),
    ],
  }),
  pwd: (_args, context) => ({
    lines: [context.t('terminal.pwd')],
  }),
  whoami: (_args, context) => ({
    lines: [context.elevated ? 'root' : context.t('terminal.whoami')],
  }),
  cat: (args, context) => ({
    lines: [
      args[0] === 'about.txt'
        ? context.t('terminal.catAbout')
        : context.t('terminal.catMissing', { arg: args[0] ?? '' }),
    ],
  }),
  echo: (args) => ({
    lines: [args.join(' ')],
  }),
  clear: () => ({
    lines: [],
    effects: [{ type: 'clear' }],
  }),
  date: (_args, context) => ({
    lines: [context.now.toString().slice(0, 24)],
  }),
  uname: (_args, context) => ({
    lines: [context.t('terminal.uname')],
  }),
  history: (_args, context) => ({
    lines: context.history.map((entry, index) => ` ${index + 1}  ${entry}`),
  }),
  man: (args, context) => ({
    lines: [
      args[0] === 'alexander'
        ? context.t('terminal.manAlexander')
        : args[0]
          ? context.t('terminal.manMissing', { arg: args[0] })
          : context.t('terminal.manPrompt'),
    ],
  }),
  sudo: (args) => ({
    lines: [],
    effects: [{ type: 'sudo', args }],
  }),
  rm: (args, context) => {
    const recursive = args.join(' ').includes('-rf')
    return {
      lines: [
        context.t(recursive ? 'terminal.rmRf' : 'terminal.rm'),
      ],
      effects: recursive ? [{ type: 'glitch' }] : [],
    }
  },
  ping: (_args, context) => ({
    lines: textLines(context, 'terminal.ping1').concat(
      context.t('terminal.ping2'),
      context.t('terminal.ping3'),
    ),
  }),
  top: (_args, context) => ({
    lines: textLines(context, 'terminal.top'),
  }),
  ssh: (_args, context) => ({
    lines: [context.t('terminal.ssh')],
    effects: [{ type: 'goto', screen: 'ct' }],
  }),
  git: (args, context) => {
    if (args[0] === 'status') {
      return { lines: textLines(context, 'terminal.gitStatus') }
    }
    if (args[0] === 'log') {
      return {
        lines: [context.t('terminal.gitLog')],
        effects: [{ type: 'goto', screen: 'pl' }],
      }
    }
    if (args[0] === 'commit') {
      return { lines: [context.t('terminal.gitCommit')] }
    }
    return { lines: [context.t('terminal.gitHelp')] }
  },
  npm: (args, context) => ({
    lines: ['i', 'install'].includes(args[0] ?? '')
      ? textLines(context, 'terminal.npmInstall')
      : [context.t('terminal.npmHelp')],
  }),
  node: (_args, context) => ({
    lines: textLines(context, 'terminal.node'),
  }),
  vim: (_args, context) => ({
    lines: textLines(context, 'terminal.vim'),
  }),
  exit: (_args, context) => ({
    lines: [context.t('terminal.exit')],
  }),
  neofetch: (_args, context) => ({
    lines: [context.t('terminal.neofetch')],
    effects: [{ type: 'goto', screen: 'ab' }],
  }),
  projects: (_args, context) => ({
    lines: [context.t('terminal.projects')],
    effects: [{ type: 'goto', screen: 'pl' }],
  }),
  frontend: (_args, context) => ({
    lines: [context.t('terminal.frontend')],
    effects: [{ type: 'goto', screen: 'fe' }],
  }),
  backend: (_args, context) => ({
    lines: [context.t('terminal.backend')],
    effects: [{ type: 'goto', screen: 'be' }],
  }),
  contact: (_args, context) => ({
    lines: [context.t('terminal.contact')],
    effects: [{ type: 'goto', screen: 'ct' }],
  }),
  theme: (args, context) => {
    const requested = args[0]
    if (requested && requested !== 'green' && requested !== 'amber') {
      return { lines: [context.t('terminal.themeUsage')] }
    }

    const value =
      requested === 'green' || requested === 'amber'
        ? requested
        : context.theme === 'green'
          ? 'amber'
          : 'green'

    return {
      lines: [context.t('terminal.themeSet', { theme: value })],
      effects: [{ type: 'theme', value }],
    }
  },
  sound: (args, context) => {
    const requested = args[0]
    if (requested && requested !== 'on' && requested !== 'off') {
      return { lines: [context.t('terminal.soundUsage')] }
    }

    const muted = requested ? requested === 'off' : !context.muted
    return {
      lines: [
        context.t(muted ? 'terminal.soundOff' : 'terminal.soundOn'),
      ],
      effects: [{ type: 'sound', value: muted ? 'off' : 'on' }],
    }
  },
  coffee: (_args, context) => ({
    lines: [
      '    ( (',
      '     ) )',
      '  .-------.',
      '  |       |]',
      '  \\       /',
      "   `-----'",
      context.t('terminal.coffeeReady'),
    ],
    effects: [{ type: 'ding' }],
  }),
  cowsay: (args, context) => {
    const message = args.join(' ') || context.t('terminal.moo')
    return {
      lines: [
        `< ${message} >`,
        '  \\   ^__^',
        '   \\  (oo)\\_______',
        '      (__)\\       )\\/\\',
        '          ||----w |',
        '          ||     ||',
      ],
    }
  },
  apt: (args, context) => {
    if (args[0] === 'moo') {
      return {
        lines: textLines(context, 'terminal.aptMoo'),
      }
    }
    return { lines: [context.t('terminal.aptHelp')] }
  },
  sl: (_args, context) => ({
    lines: [
      '      ====        ________',
      '  _D _|  |_______/        \\__I_I_____===__',
      '   |(_)---  |   H\\________/ |   |        =|',
      '   /     |  |   H  |  |     |   |         |',
      '  |      |  |   H  |__--------------------|',
      '  | ________|___H__/__|_____/[][]~\\_______|',
      context.t('terminal.slLate'),
    ],
  }),
  docker: (args, context) => ({
    lines:
      args[0] === 'ps'
        ? textLines(context, 'terminal.dockerPs')
        : [context.t('terminal.dockerHelp')],
  }),
  dd: (args, context) => {
    if (args.join(' ').includes('of=/dev/sda')) {
      return {
        lines: [context.t('terminal.dd'), context.t('terminal.bricked')],
        effects: [{ type: 'brick' }],
      }
    }
    return { lines: [context.t('terminal.dd')] }
  },
  shutdown: (_args, context) => ({
    lines: [context.t('terminal.shutdown')],
    effects: [{ type: 'reboot' }],
  }),
  fortune: (_args, context) => {
    const index = Math.floor(context.random() * 6)
    return { lines: [context.t(`terminal.fortune${index}`)] }
  },
  lang: (args, context) => {
    const value: TerminalLanguage = args[0] === 'ru' ? 'ru' : 'en'
    return {
      lines: [context.t('terminal.langSet', { lang: value })],
      effects: [{ type: 'lang', value }],
    }
  },
  matrix: (_args, context) => ({
    lines: [context.t('terminal.matrixStart')],
    effects: [{ type: 'matrix' }],
  }),
  hello: (_args, context) => ({
    lines: [context.t('terminal.hello')],
  }),
}

commands.hi = commands.hello!

export const terminalCommands = commands

export function runTerminalCommand(
  input: string,
  context: TerminalContext,
): TerminalResult {
  const trimmed = input.trim()
  if (!trimmed) return { lines: [] }

  if (trimmed === ':(){ :|:& };:') {
    return {
      lines: textLines(context, 'terminal.forkBomb'),
      effects: [{ type: 'freeze' }],
    }
  }

  const [name, ...args] = trimmed.split(/\s+/)
  const command = name ? commands[name] : undefined
  if (!command) {
    return {
      lines: [context.t('terminal.unknown', { cmd: name ?? '' })],
    }
  }

  return command(args, context)
}


export function runSudoCommand(
  args: string[],
  context: TerminalContext,
): TerminalResult {
  const command = args[0]

  if (command === 'hire-me') {
    return {
      lines: [context.t('terminal.sudoHire')],
      effects: [{ type: 'goto', screen: 'ct' }],
    }
  }

  if (command === 'rm' && args.join(' ').includes('-rf')) {
    return {
      lines: [context.t('terminal.rmRf'), context.t('terminal.bricked')],
      effects: [{ type: 'brick' }],
    }
  }

  if (command === 'dd' && args.join(' ').includes('of=/dev/sda')) {
    return {
      lines: [context.t('terminal.dd'), context.t('terminal.bricked')],
      effects: [{ type: 'brick' }],
    }
  }

  if (command === 'reboot' || command === 'shutdown') {
    return {
      lines: [context.t('terminal.sudoReboot')],
      effects: [{ type: 'reboot' }],
    }
  }

  if (args.join(' ') === 'make me a sandwich') {
    return { lines: [context.t('terminal.sandwich')] }
  }

  if (command === 'su') {
    return { lines: [context.t('terminal.sudoRoot')] }
  }

  if (!command) {
    return { lines: [context.t('terminal.sudoGranted')] }
  }

  if (command === 'sudo') {
    return { lines: [context.t('terminal.sudoRoot')] }
  }

  const subcommand = commands[command]
  if (!subcommand) {
    return {
      lines: [context.t('terminal.sudoUnknown', { cmd: command })],
    }
  }

  return subcommand(args.slice(1), { ...context, elevated: true })
}

export function wrapTerminalLine(line: string): string[] {
  if (line.length <= 64) return [line]
  return (line.match(/.{1,64}(?:\s|$)/g) || [line]).map((part) =>
    part.trimEnd(),
  )
}

import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      colors: {
        night: 'var(--night)',
        panel: 'var(--panel)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        mute: 'var(--mute)',
        obsidiana: 'var(--obsidiana)',
        grafito: 'var(--grafito)',
        marfil: 'var(--marfil)',
        champagne: 'var(--champagne)',
        oro: 'var(--oro)',
        bio: 'var(--bio)',
        aurora: {
          teal: 'var(--aurora-teal)',
          violet: 'var(--aurora-violet)',
        },
      },
    },
  },
  plugins: [],
}
export default config

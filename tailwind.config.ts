import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        night: 'var(--night)',
        panel: 'var(--panel)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        ink: 'var(--ink)',
        mute: 'var(--mute)',
        noche: 'var(--noche)',
        abismo: 'var(--abismo)',
        plata: 'var(--plata)',
        azul: 'var(--azul)',
        cian: 'var(--cian)',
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

import type { Config } from 'tailwindcss'

const config: Config = {
    darkMode: "class",
    content: [
        './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
        './src/components/**/*.{js,ts,jsx,tsx,mdx}',
        './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            colors: {
                // ── Brand ────────────────────────────
                primary: {
                    DEFAULT: '#1B4F72',
                    50:      '#EBF5FB',
                    100:     '#D6EAF8',
                    200:     '#AED6F1',
                    300:     '#85C1E9',
                    400:     '#5DADE2',
                    500:     '#3498DB',
                    600:     '#2E86C1',
                    700:     '#1B4F72',
                    800:     '#154360',
                    900:     '#0E2F44'
                },
                accent: {
                    DEFAULT: '#D4AC0D',
                    light:   '#F9E79F',
                    dark:    '#9A7D0A'
                },
                // ── Status ───────────────────────────
                status: {
                    available: '#1E8449',
                    rented:    '#1B4F72',
                    sold:      '#566573',
                    reserved:  '#D4AC0D',
                    cancelled: '#922B21'
                }
            },
            fontFamily: {
                arabic: ['Noto Sans Arabic', 'sans-serif'],
                sans:   ['Inter', 'sans-serif']
            },
            borderRadius: {
                lg: 'var(--radius)',
                md: 'calc(var(--radius) - 2px)',
                sm: 'calc(var(--radius) - 4px)'
            }
        }
    },
    plugins: [require('tailwindcss-animate')]
}

export default config
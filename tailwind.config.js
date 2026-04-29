/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts}'],
  theme: {
    extend: {
      colors: {
        bg:       '#050A0E',
        card:     '#0D1117',
        border:   '#1A2332',
        accent:   '#00FF88',
        danger:   '#FF4400',
        text:     '#E8EDF2',
        muted:    '#7A8A99',
      },
      fontFamily: {
        orbitron: ['Orbitron', 'sans-serif'],
        inter:    ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Node category colors
        'wf-control': '#3b82f6',
        'wf-task': '#10b981',
        'wf-event': '#f59e0b',
        'wf-data': '#8b5cf6',
        'wf-custom': '#64748b',
        // UI colors
        'wf-sidebar': '#f8fafc',
        'wf-canvas': '#f1f5f9',
        'wf-border': '#e2e8f0',
      },
    },
  },
  plugins: [],
}

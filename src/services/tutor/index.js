// Placeholder for an optional AI tutor. The app does not use it yet.
// A real tutor must call a secure server. Never put an API key in this app.
export const tutor = {
  available: false,
  async ask() {
    throw new Error('The AI tutor is not available.')
  },
}

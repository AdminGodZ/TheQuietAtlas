// The old build ran from disk. Only a page opened from that same file location
// can offer the previous browser save for transfer to the new HTTP origin.
if (location.protocol === 'file:') {
  const host = document.getElementById('app')
  host.innerHTML =
    '<h1>The Quiet Atlas</h1><p>Start the game in the project folder with <code>npm run dev</code>, then open the local address printed in the terminal.</p>'
  try {
    const save = localStorage.getItem('quiet-atlas.v1')
    if (save) {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([save], { type: 'application/json' }))
      link.download = 'quiet-atlas-save.json'
      link.textContent = 'Download your previous save'
      host.append(link)
      host.insertAdjacentHTML(
        'beforeend',
        '<p>On the main menu, open Settings, then Transfer progress to import it.</p>',
      )
    }
  } catch {
    /* The browser may not expose storage for local files. */
  }
}

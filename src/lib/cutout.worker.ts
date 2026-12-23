import { removeBackground } from '@imgly/background-removal'

/** Runs the background remover away from the page, so the screen never freezes. */
self.onmessage = async (e: MessageEvent<{ id: number; blob: Blob }>) => {
  const { id, blob } = e.data
  try {
    const out = await removeBackground(blob, {
      model: 'isnet_quint8',
      output: { format: 'image/png', quality: 1 },
      progress: (key, now, total) => {
        if (key.startsWith('fetch:/models')) self.postMessage({ id, progress: total ? now / total : 0 })
      },
    })
    self.postMessage({ id, out })
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) })
  }
}

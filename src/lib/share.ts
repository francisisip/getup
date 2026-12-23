/** Opens the share menu for a picture, or downloads it where there is none. Resolves to false if it needs another tap. */
export async function sharePicture(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (e) {
      // iPhones only allow sharing right after a tap, so a slow picture needs a second one.
      return e instanceof Error && e.name === 'AbortError'
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  return true
}

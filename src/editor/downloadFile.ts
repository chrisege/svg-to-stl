/** @file Downloads a browser-created file and releases its object URL after the save starts. */

/** Starts a local download with the supplied filename and content. */
export function downloadFile(contents: Blob, filename: string) {
  const url = URL.createObjectURL(contents)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

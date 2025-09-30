import { Filesystem, Directory } from '@capacitor/filesystem'
import { Browser } from '@capacitor/browser'

// convert ArrayBuffer -> base64
export async function arrayBufferToBase64(buffer) {
  let binary = ''
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, chunk)
  }
  return btoa(binary)
}

export async function writeFile(filename, base64Data) {
  return Filesystem.writeFile({
    path: filename,
    data: base64Data,
    directory: Directory.Data,
  })
}

export async function readDir() {
  try {
    const res = await Filesystem.readdir({ path: '', directory: Directory.Data })
    return res.files || []
  } catch {
    return []
  }
}

export async function deleteFile(filename) {
  return Filesystem.deleteFile({ path: filename, directory: Directory.Data })
}

export async function getFileUri(filename) {
  const res = await Filesystem.getUri({ path: filename, directory: Directory.Data })
  return res.uri
}

export async function openFile(filename, mimeType, base64Fallback = null) {
  try {
    const uri = await getFileUri(filename)
    await Browser.open({ url: uri })
  } catch {
    if (base64Fallback) {
      const dataUrl = `data:${mimeType};base64,${base64Fallback}`
      window.open(dataUrl, '_blank')
    }
  }
}

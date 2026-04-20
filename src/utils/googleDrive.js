/**
 * Google Drive backup integration
 * Uses Google Identity Services + Drive REST API
 */

const SCOPES     = 'https://www.googleapis.com/auth/drive.appdata'
const FILE_NAME  = 'habit-tracker-backup.json'
const SPACE      = 'appDataFolder'

// ── Token management ──────────────────────────────────────
let accessToken = null

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  accessToken = token
}

export function clearAccessToken() {
  accessToken = null
}

export function isSignedIn() {
  return Boolean(accessToken)
}

// ── Load Google Identity Services script ─────────────────
export function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts) {
      resolve()
      return
    }
    const script    = document.createElement('script')
    script.src      = 'https://accounts.google.com/gsi/client'
    script.onload   = resolve
    script.onerror  = reject
    document.head.appendChild(script)
  })
}

// ── Sign in with Google ───────────────────────────────────
export async function signInWithGoogle(clientId) {
  await loadGoogleScript()

  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope:     SCOPES,
      callback:  response => {
        if (response.error) {
          reject(new Error(response.error))
          return
        }
        setAccessToken(response.access_token)
        resolve(response.access_token)
      },
    })
    client.requestAccessToken()
  })
}

// ── Sign out ──────────────────────────────────────────────
export async function signOut(clientId) {
  if (!accessToken) return
  await loadGoogleScript()
  window.google.accounts.oauth2.revoke(accessToken)
  clearAccessToken()
}

// ── List backup files in appDataFolder ───────────────────
async function listBackupFiles() {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?` +
    `spaces=${SPACE}&fields=files(id,name,modifiedTime)` +
    `&q=name='${FILE_NAME}'`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  )
  if (!res.ok) throw new Error('Failed to list Drive files')
  const data = await res.json()
  return data.files || []
}

// ── Upload backup to Drive ────────────────────────────────
export async function uploadToDrive(jsonString) {
  if (!accessToken) throw new Error('Not signed in to Google')

  // Check if file already exists
  const files      = await listBackupFiles()
  const existingId = files[0]?.id

  const metadata = {
    name:    FILE_NAME,
    parents: existingId ? undefined : [SPACE],
  }

  const form = new FormData()
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], {
      type: 'application/json',
    })
  )
  form.append(
    'file',
    new Blob([jsonString], { type: 'application/json' })
  )

  const url = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`

  const method = existingId ? 'PATCH' : 'POST'

  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${accessToken}` },
    body:    form,
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error?.message || 'Upload failed')
  }

  return await res.json()
}

// ── Download backup from Drive ────────────────────────────
export async function downloadFromDrive() {
  if (!accessToken) throw new Error('Not signed in to Google')

  const files = await listBackupFiles()
  if (files.length === 0) {
    throw new Error('No backup found in Google Drive')
  }

  const fileId = files[0].id
  const res    = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  )

  if (!res.ok) throw new Error('Failed to download backup')
  return await res.text()
}

// ── Get last backup time ──────────────────────────────────
export async function getLastBackupTime() {
  if (!accessToken) return null

  try {
    const files = await listBackupFiles()
    if (files.length === 0) return null
    return files[0].modifiedTime
  } catch {
    return null
  }
}
import type { MapSummary, MindMapFile } from './types'

const jsonHeaders = {
  'Content-Type': 'application/json',
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed with ${response.status}`)
  }

  return response.json() as Promise<T>
}

export async function listMaps(): Promise<MapSummary[]> {
  const response = await fetch('/api/maps')
  return parseResponse<MapSummary[]>(response)
}

export async function getMap(id: string): Promise<MindMapFile> {
  const response = await fetch(`/api/maps/${encodeURIComponent(id)}`)
  return parseResponse<MindMapFile>(response)
}

export async function createMap(map: MindMapFile): Promise<MindMapFile> {
  const response = await fetch('/api/maps', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify(map),
  })
  return parseResponse<MindMapFile>(response)
}

export async function saveMap(id: string, map: MindMapFile): Promise<MindMapFile> {
  const response = await fetch(`/api/maps/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: jsonHeaders,
    body: JSON.stringify(map),
  })
  return parseResponse<MindMapFile>(response)
}

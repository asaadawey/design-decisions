export type OptionItem = {
  value: string
  label: string
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'Cache-Control': 'no-store',
    },
  })

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText}`)
  }

  return (await res.json()) as T
}

export async function fetchCountries(): Promise<OptionItem[]> {
  return getJson<OptionItem[]>('/api/countries')
}

export async function fetchGenders(): Promise<OptionItem[]> {
  return getJson<OptionItem[]>('/api/genders')
}

export async function fetchMobileCountryCodes(): Promise<OptionItem[]> {
  return getJson<OptionItem[]>('/api/mobile-country-codes')
}

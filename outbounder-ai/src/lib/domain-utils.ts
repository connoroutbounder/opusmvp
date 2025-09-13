export function extractDomainFromEmail(email: string): string | null {
  const match = email.match(/@([^.]+\.[^.]+(?:\.[^.]+)*)$/)
  return match ? match[1].toLowerCase() : null
}

export function extractDomainFromUrl(url: string): string | null {
  try {
    let processedUrl = url
    if (!url.match(/^https?:\/\//)) {
      processedUrl = `https://${url}`
    }
    const urlObj = new URL(processedUrl)
    return urlObj.hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?([^\/\s]+)/i)
    return match ? match[1].toLowerCase() : null
  }
}

export function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
}

export function domainsMatch(domain1: string, domain2: string): boolean {
  return normalizeDomain(domain1) === normalizeDomain(domain2)
}

export function getFaviconUrl(domain: string, size: number = 32): string {
  const cleanDomain = normalizeDomain(domain)
  return `https://www.google.com/s2/favicons?domain=${cleanDomain}&sz=${size}`
}

export function isValidEmail(email: string): boolean {
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  return regex.test(email)
}

export function isValidDomain(domain: string): boolean {
  const regex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i
  return regex.test(normalizeDomain(domain))
}



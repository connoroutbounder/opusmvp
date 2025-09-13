import { ref } from 'vue'
import Papa from 'papaparse'

export interface CSVParseResult {
  data: any[]
  errors: any[]
  meta: any
}

export function useCSVParser() {
  const parsing = ref(false)
  const progress = ref(0)

  /**
   * Parse CSV file
   */
  async function parseCSVFile(file: File): Promise<CSVParseResult> {
    return new Promise((resolve, reject) => {
      parsing.value = true
      progress.value = 0

      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          parsing.value = false
          progress.value = 100
          resolve({
            data: results.data,
            errors: results.errors,
            meta: results.meta
          })
        },
        error: (error) => {
          parsing.value = false
          reject(error)
        },
        step: (row, parser) => {
          // Update progress
          if (file.size > 0) {
            // @ts-expect-error internal streamer field for progress heuristic
            progress.value = Math.round((parser.streamer._input.length / file.size) * 100)
          }
        }
      })
    })
  }

  /**
   * Validate company CSV data
   */
  function validateCompanyData(data: any[]): { valid: any[], invalid: any[] } {
    const valid: any[] = []
    const invalid: any[] = []

    data.forEach((row, index) => {
      const errors: string[] = []

      // Check required fields
      if (!row.domain && !row.website) {
        errors.push('Domain or website is required')
      }

      if (!row.name && !row.company_name) {
        errors.push('Company name is required')
      }

      if (errors.length > 0) {
        invalid.push({ ...row, _errors: errors, _row: index + 2 })
      } else {
        // Normalize data
        valid.push({
          name: row.name || row.company_name,
          domain: extractDomainFromUrl(row.domain || row.website),
          website: row.website || row.domain,
          tags: row.tags ? row.tags.split(',').map((t: string) => t.trim()) : [],
          status: row.status || 'active',
          ...row
        })
      }
    })

    return { valid, invalid }
  }

  /**
   * Validate people CSV data
   */
  function validatePeopleData(data: any[]): { valid: any[], invalid: any[] } {
    const valid: any[] = []
    const invalid: any[] = []

    data.forEach((row, index) => {
      const errors: string[] = []

      // Check required fields
      if (!row.email) {
        errors.push('Email is required')
      } else if (!isValidEmail(row.email)) {
        errors.push('Invalid email format')
      }

      if (!row.first_name && !row.last_name) {
        errors.push('Name is required')
      }

      if (errors.length > 0) {
        invalid.push({ ...row, _errors: errors, _row: index + 2 })
      } else {
        valid.push({
          first_name: row.first_name,
          last_name: row.last_name,
          email: row.email.toLowerCase(),
          title: row.title || row.job_title,
          department: row.department,
          phone: row.phone,
          linkedin_url: row.linkedin_url || row.linkedin,
          company_domain: extractDomainFromEmail(row.email),
          ...row
        })
      }
    })

    return { valid, invalid }
  }

  return {
    parsing,
    progress,
    parseCSVFile,
    validateCompanyData,
    validatePeopleData
  }
}

// Import helper functions
import {
  extractDomainFromUrl,
  extractDomainFromEmail,
  isValidEmail
} from '@/lib/domain-utils'

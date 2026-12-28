/**
 * This module holds utilities for parsing HED strings.
 * @module parser/parseUtils
 */

import { instanceOfConstructor } from '../utils/types'

/**
 * Extract the items of a specified subtype from a list of ParsedHedSubstring.
 *
 * @param {Array} items - Objects to be filtered by class type.
 * @param {Function} classType - The class type to filter by.
 * @returns {Array} A list of objects of the specified subclass of ParsedHedSubstring.
 */
export function filterByClass(items, classType) {
  return items?.filter((item) => instanceOfConstructor(item, classType)) ?? []
}

/**
 * Extract the ParsedHedTag tags with a specified tag name
 *
 * @param {ParsedHedTag[]} tags - to be filtered by name
 * @param {string} tagName - name of the tag to filter by
 * @returns {ParsedHedTag[]} A list of tags with the name {}
 */
export function filterByTagName(tags, tagName) {
  return tags?.filter((tag) => tag.schemaTag?.name === tagName) ?? []
}

/**
 * Extract the ParsedHedTag tags with a specified tag name.
 *
 * @param {Map<string, ParsedHedTag[]>} tagMap - The Map of parsed HED tags for extraction (must be defined).
 * @param {string[]} tagNames - The names to use as keys for the filter.
 * @returns {ParsedHedTag[]} A list of temporal tags.
 */
export function filterTagMapByNames(tagMap, tagNames) {
  if (!tagNames || tagMap.size === 0) {
    return []
  }

  const keys = tagNames.filter((name) => tagMap.has(name))
  if (keys.length === 0) {
    return []
  }

  return keys.flatMap((key) => tagMap.get(key) ?? [])
}

/**
 * Convert a list of ParsedHedTag objects into a comma-separated string of their string representations.
 *
 * @param {ParsedHedTag[]} tagList - The HED tags whose string representations should be put in a comma-separated list.
 * @returns {string} A comma separated list of original tag names for tags in tagList.
 */
export function getTagListString(tagList) {
  return tagList.map((tag) => tag.toString()).join(', ')
}

/**
 * Create a map of the ParsedHedTags by type.
 *
 * @param {ParsedHedTag[]} tagList - The HED tags to be categorized.
 * @param {Set<string>|null} tagNames - The tag names to use as categories.
 * @returns {Map<string, ParsedHedTag[]>} A map of tag name to a list of tags with that name.
 */
export function categorizeTagsByName(tagList, tagNames = null) {
  // Initialize the map with keys from tagNames and an "other" key
  const resultMap = new Map()

  // Iterate through A and categorize
  for (const tag of tagList) {
    if (!tagNames || tagNames.has(tag.schemaTag.name)) {
      const tagList = resultMap.get(tag.schemaTag.name) ?? []
      tagList.push(tag)
      resultMap.set(tag.schemaTag.name, tagList) // Add to matching key list
    }
  }

  return resultMap
}

/**
 * Return a list of duplicates.
 *
 * @template T
 * @param {T[]} itemList - A list of items in which to look for duplicates.
 * @returns {T[]} A list of unique duplicates (multiple copies not repeated).
 */
export function getDuplicates(itemList) {
  const checkSet = new Set()
  const dupSet = new Set()

  for (const item of itemList) {
    if (!checkSet.has(item)) {
      checkSet.add(item)
    } else {
      dupSet.add(item)
    }
  }

  return [...dupSet]
}

/**
 * Clean up a string and remove redundant commas and parentheses.
 *
 * @param {string} stringIn - The input string to be cleaned up.
 * @return {string} The cleaned-up string with redundant commas and parentheses removed.
 */
export function cleanupEmpties(stringIn) {
  const leadingCommaRegEx = /^\s*,+/g // Remove leading commas
  const trailingCommaRegEx = /,\s*$/g // Remove trailing commas
  const innerCommaRegEx = /,\s*,+/g // Collapse multiple commas inside
  const emptyParensRegEx = /\(\s*\)/g // Remove completely empty parentheses
  const redundantParensRegEx = /\(\s*([,\s]*)\s*\)/g // Remove redundant empty-like parens
  const trailingInnerCommaRegEx = /[\s,]+\)/g // Remove trailing commas and spaces inside parentheses

  let result = stringIn
  let previousResult

  do {
    previousResult = result

    // Step 1: Remove empty parentheses
    result = result.replace(emptyParensRegEx, '')

    // Step 2: Remove redundant parentheses containing only commas/spaces
    result = result.replace(redundantParensRegEx, (match, group1) => {
      return /^[,\s()]*$/.test(group1) ? '' : `(${group1.replace(/^\s*,|,\s*$/g, '').trim()})`
    })

    // Step 3: Remove leading and trailing commas
    result = result.replace(leadingCommaRegEx, '')
    result = result.replace(trailingCommaRegEx, '')

    // Step 4: Collapse multiple commas inside
    result = result.replace(innerCommaRegEx, ',')

    // Step 5: Remove trailing commas inside parentheses
    result = result.replace(trailingInnerCommaRegEx, ')')
  } while (result !== previousResult) // Keep looping until no more changes

  result = result.replace(/\(\s*,+/g, '(')
  return result.trim()
}

/**
 * The values that remove a curly-brace reference instead of replacing it.
 * @type {Set<string|null|undefined>}
 */
const referenceRemovalValues = new Set([null, undefined, '', 'n/a'])

/**
 * Replace the curly-brace column references in a sidecar annotation.
 *
 * A reference whose replacement is missing, empty, or `n/a` is removed with the commas and parentheses it leaves
 * behind. Row assembly and the sidecar check of the substitutions both use this function, so a
 * reference is removed in the same way in both.
 *
 * @param {string} annotation - A sidecar annotation, possibly with curly-brace references.
 * @param {function(string): (string|null|undefined)} lookup - The replacement for a referenced column name, or
 *   undefined or null to remove the reference.
 * @returns {string} The annotation with every reference replaced or removed.
 */
export function replaceColumnReferences(annotation, lookup) {
  const result = annotation.replace(/\{([^{}]*?)\}/g, (match, columnName) => {
    // The tokenizer trims the name inside the braces, so "{ color }" refers to the column "color".
    const replacement = lookup(columnName.trim())
    return referenceRemovalValues.has(replacement) ? '' : replacement
  })
  return cleanupEmpties(result)
}

/**
 * Replace every placeholder in a sidecar annotation with a value.
 *
 * A `#` inside curly braces is part of a column name, not a placeholder. The value is inserted literally.
 *
 * @param {string} annotation - A sidecar annotation, possibly with curly-brace references.
 * @param {string} value - The value to put in place of each placeholder.
 * @returns {string} The annotation with every placeholder replaced.
 */
export function replacePlaceholders(annotation, value) {
  return annotation.replace(/\{[^{}]*}|#/g, (match) => (match === '#' ? value : match))
}

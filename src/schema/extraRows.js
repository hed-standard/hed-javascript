/**
 * This module checks the rows of the extra sections (Sources, Prefixes and External annotations) of a merge group.
 * @module schema/extraRows
 */

import { IssueError } from '../issues/issues'

/**
 * The extra sections: the section element, the row element, the section name in the specification, and the fields
 * that make up the key of a row (HED specification 3.1.2.2).
 * @type {{section: string, row: string, name: string, keyFields: string[]}[]}
 */
const extraSections = [
  { section: 'schemaSources', row: 'schemaSource', name: 'Sources', keyFields: ['name'] },
  { section: 'schemaPrefixes', row: 'schemaPrefix', name: 'Prefixes', keyFields: ['name'] },
  {
    section: 'externalAnnotations',
    row: 'externalAnnotation',
    name: 'External annotations',
    keyFields: ['name', 'id'],
  },
]

/**
 * Extract the fields of a row of an extra section, without its attributes (the inLibrary mark).
 *
 * @param {Object} row The XML element of the row.
 * @returns {Map<string, string>} The text of each field of the row.
 */
function rowFields(row) {
  const fields = new Map()
  for (const [field, value] of Object.entries(row)) {
    if (field === 'attribute' || field === '$' || field === '_') {
      continue
    }
    fields.set(field, String(value?._ ?? ''))
  }
  return fields
}

/**
 * Whether a row of an extra section carries the inLibrary attribute.
 *
 * @param {Object} row The XML element of the row.
 * @returns {boolean} Whether the row has the inLibrary attribute. Schema attribute names are case-insensitive (HED
 *     specification 3.1.5).
 */
function hasInLibrary(row) {
  return (row.attribute ?? []).some((attribute) => String(attribute.name?._ ?? '').toLowerCase() === 'inlibrary')
}

/**
 * Check that two library schemas of a merge group do not give a row of an extra section different contents.
 *
 * A row is identified by its key; rows with the same key and the same contents are kept once, and the inLibrary mark
 * is not compared. Rows with the same key and other contents fail the load (HED specification 3.1.2.4, Appendix B
 * SCHEMA_LOAD_FAILED e). Only the rows a library contributes are compared: every row of an unmerged file, and the
 * rows with the inLibrary attribute of a merged file. A partner's rows are not compared. A key repeated within one
 * schema is a compliance error of that schema, which loads anyway (HED specification 3.1.2.4); only its first row
 * is compared with the other schemas.
 *
 * @param {Iterable<Object>} schemaXmls The XML data of the schemas of the merge group.
 * @throws {IssueError} If two libraries have a row with the same key and different contents.
 */
export default function checkExtraRowConflicts(schemaXmls) {
  const seen = new Map(extraSections.map(({ name }) => [name, new Map()]))
  for (const schemaXml of schemaXmls) {
    const library = schemaXml.HED.$?.library
    if (library === undefined) {
      continue
    }
    const unmerged = schemaXml.HED.$?.unmerged === true
    for (const { section, row: rowName, name, keyFields } of extraSections) {
      const rows = schemaXml.HED[section]?.[rowName] ?? []
      const earlierRows = seen.get(name)
      const keysHere = new Set()
      for (const row of rows) {
        if (!unmerged && !hasInLibrary(row)) {
          continue
        }
        const fields = rowFields(row)
        const key = JSON.stringify(keyFields.map((field) => fields.get(field) ?? ''))
        if (keysHere.has(key)) {
          continue
        }
        keysHere.add(key)
        const earlier = earlierRows.get(key)
        if (earlier === undefined) {
          earlierRows.set(key, { library, fields })
          continue
        }
        const allFields = new Set([...fields.keys(), ...earlier.fields.keys()])
        const differences = [...allFields].filter(
          (field) => (fields.get(field) ?? '') !== (earlier.fields.get(field) ?? ''),
        )
        if (differences.length > 0) {
          IssueError.generateAndThrow('lazyPartneredSchemasConflictingRow', {
            section: name,
            key: keyFields.map((field) => fields.get(field) ?? '').join(' '),
            library,
            otherLibrary: earlier.library,
            fields: differences.toSorted().join(', '),
          })
        }
      }
    }
  }
}

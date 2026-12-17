import semver from 'semver'

import { getDefinitionElements, SchemaEntryParser } from './schemaEntry'
import SchemaProperty from '../entries/property'
import { ATTRIBUTE_NAMES } from '../knownNames'
import { getElementDescription, getElementName } from '../xmlType'

/**
 * A parser for schema properties.
 */
export default class PropertyParser extends SchemaEntryParser {
  /**
   * The lower-cased names of the properties declared by a standard or merged file, which are the standard schema
   * partner's.
   * @type {Set<string>}
   */
  standardNames = new Set()

  static get caseInsensitiveNames() {
    return true
  }

  static get codeSpellings() {
    return ATTRIBUTE_NAMES
  }

  /**
   * Parse properties in a specific schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @protected
   */
  _parseSchema(schemaXml) {
    const unmerged = schemaXml.HED.$?.unmerged === true
    const namesHere = new Set()
    for (const definition of getDefinitionElements(schemaXml.HED, 'property')) {
      const propertyName = getElementName(definition)
      // A name listed twice in one schema is a compliance error of that schema, which loads anyway (specification
      // 3.1.2.4); the first declaration is kept. Property names are case-insensitive (specification 3.1.5).
      if (namesHere.has(propertyName.toLowerCase())) {
        continue
      }
      namesHere.add(propertyName.toLowerCase())
      if (!unmerged) {
        if (this.standardNames.has(propertyName.toLowerCase())) {
          // Another copy of a property of the standard schema partner, in a merged library file: the first is kept and
          // they are not compared, since loading does not check that the copy is unchanged.
          continue
        }
        this.standardNames.add(propertyName.toLowerCase())
      }
      const propertyDescription = getElementDescription(definition)
      const entryName = this._preferredName(propertyName)
      this.addEntry(entryName, new SchemaProperty(entryName, propertyDescription))
    }
  }

  _definitionNames(schemaXml) {
    return getDefinitionElements(schemaXml.HED, 'property').map(getElementName)
  }

  /**
   * Add custom properties required by the platform to support old versions.
   *
   * This method is used to inject `isInheritedProperty` for recursive attribute support in standard schemas before
   * 8.2.0.
   *
   * @protected
   */
  _addCustomEntries() {
    if (this.xmlCollection.standardVersion && semver.lt(this.xmlCollection.standardVersion, '8.2.0')) {
      const recursiveProperty = new SchemaProperty('isInheritedProperty', undefined)
      this.addEntry('isInheritedProperty', recursiveProperty)
    }
  }
}

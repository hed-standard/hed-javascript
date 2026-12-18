import semver from 'semver'

import { getDefinitionElements, SchemaEntryParser } from './schemaEntry'
import { ATTRIBUTE_NAMES } from '../knownNames'
import SchemaAttribute from '../entries/attribute'
import SchemaProperty from '../entries/property'
import { getElementDescription, getElementName } from '../xmlType'

import { IssueError } from '../../issues/issues'

/**
 * A parser for schema attributes.
 */
export default class AttributeParser extends SchemaEntryParser {
  static get caseInsensitiveNames() {
    return true
  }

  static get codeSpellings() {
    return ATTRIBUTE_NAMES
  }

  /**
   * The schema properties.
   * @type {SchemaEntryManager<SchemaProperty>}
   */
  properties

  /**
   * The lower-cased names of the standard schema's attributes: those declared without inLibrary by a standard or
   * merged file.
   * @type {Set<string>}
   */
  standardNames = new Set()

  /**
   * Constructor.
   *
   * @param {HedSchemaXMLCollection} xmlCollection A collection of XML data for a given prefix.
   * @param {SchemaEntryManager<SchemaProperty>} properties The parsed mapping of schema properties.
   */
  constructor(xmlCollection, properties) {
    super(xmlCollection)
    this.properties = properties
  }

  /**
   * Parse attributes in a specific schema.
   *
   * A property with a value (inLibrary) marks the library that declares the attribute and is not one of its
   * properties. A property name the schema does not define is kept as an unregistered property of that name, so
   * that two declarations are compared by the names as written (specification 3.1.2.4).
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @protected
   */
  _parseSchema(schemaXml) {
    const unmerged = schemaXml.HED.$?.unmerged === true
    const namesHere = new Set()
    for (const definition of getDefinitionElements(schemaXml.HED, 'schemaAttribute')) {
      const attributeName = getElementName(definition)
      // A name listed twice in one schema is a compliance error of that schema, which loads anyway (specification
      // 3.1.2.4); the first declaration is kept. Schema attribute names are case-insensitive (specification 3.1.5).
      if (namesHere.has(attributeName.toLowerCase())) {
        continue
      }
      namesHere.add(attributeName.toLowerCase())
      if (unmerged && this.standardNames.has(attributeName.toLowerCase())) {
        // An unmerged partnered library MUST NOT use a name of its standard partner (specification 7.4.1); such a
        // library cannot be loaded (specification 3.1.2.4).
        IssueError.generateAndThrow('lazyPartneredSchemaOverloadsStandardEntry', { entryName: attributeName })
      }
      if (
        !unmerged &&
        !(definition.property ?? []).some((element) => getElementName(element).toLowerCase() === 'inlibrary')
      ) {
        if (this.standardNames.has(attributeName.toLowerCase())) {
          // Another copy of an attribute of the standard schema partner, in a merged library file: the first is kept
          // and they are not compared, since loading does not check that the copy is unchanged.
          continue
        }
        this.standardNames.add(attributeName.toLowerCase())
      }
      const attributeDescription = getElementDescription(definition)
      const propertyElements = definition.property ?? []
      const properties = propertyElements
        .filter((element) => element.value === undefined)
        .map((element) => {
          const propertyName = getElementName(element)
          return this.properties.getEntry(propertyName) ?? new SchemaProperty(propertyName, undefined)
        })
      const isRecursive = this._determineAttributeRecursion(attributeName, properties)
      const entryName = this._preferredName(attributeName)
      this.addEntry(entryName, new SchemaAttribute(entryName, attributeDescription, new Set(properties), isRecursive))
    }
  }

  _definitionNames(schemaXml) {
    return getDefinitionElements(schemaXml.HED, 'schemaAttribute').map(getElementName)
  }

  /**
   * Determine whether a given list of properties infers that an attribute is recursive.
   *
   * From HED 8.3.0 every attribute without annotationProperty is recursive; before that, every attribute with
   * isInheritedProperty, which standard schemas before 8.2.0 leave implicit for extensionAllowed and before 8.3.0
   * for inLibrary.
   *
   * @param {string} attributeName The name of the attribute being parsed.
   * @param {SchemaProperty[]} properties A list of properties held by an attribute being parsed.
   * @returns {boolean} Whether the attribute is recursive.
   * @private
   */
  _determineAttributeRecursion(attributeName, properties) {
    // The properties are compared as entries, so a property defined or written with other capitalization is the same
    // property (HED specification 3.1.5).
    const annotationProperty = this.properties.getEntry('annotationProperty')
    if (annotationProperty !== undefined) {
      return !properties.includes(annotationProperty)
    }
    const isInheritedProperty = this.properties.getEntry('isInheritedProperty')
    if (isInheritedProperty !== undefined) {
      return properties.includes(isInheritedProperty) || this._isInheritedByVersion(attributeName)
    }
    return false
  }

  /**
   * Whether the standard schema version of the namespace group makes an attribute inherited without saying so.
   *
   * @param {string} attributeName The name of the attribute being parsed.
   * @returns {boolean} Whether the attribute is inherited by the version rule.
   * @private
   */
  _isInheritedByVersion(attributeName) {
    const version = this.xmlCollection.standardVersion
    if (!version) {
      return false
    }
    if (attributeName.toLowerCase() === 'extensionallowed') {
      return semver.lt(version, '8.2.0')
    }
    if (attributeName.toLowerCase() === 'inlibrary') {
      return semver.lt(version, '8.3.0')
    }
    return false
  }
}

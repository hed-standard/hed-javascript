import SchemaEntry from './schemaEntry'
import { IssueError } from '../../issues/issues'

/**
 * A generic schema entry with schema attributes.
 */
export default class SchemaEntryWithAttributes extends SchemaEntry {
  /**
   * The attributes ignored when comparing two declarations of an element: inLibrary names the declaring library and
   * hedId differs between schemas by construction.
   * @type {Set<string>}
   */
  static IGNORED_ATTRIBUTES = new Set(['inLibrary', 'hedId'])

  /**
   * The lower-cased names in IGNORED_ATTRIBUTES.
   * @type {Set<string>}
   */
  static _IGNORED_FOLDED = new Set([...SchemaEntryWithAttributes.IGNORED_ATTRIBUTES].map((name) => name.toLowerCase()))

  /**
   * Value attributes whose values are names of case-insensitive schema elements (tags, unit classes and value
   * classes), so they are compared without regard to case. Any other attribute whose
   * definition has tagRange, unitClassRange or valueClassRange is compared the same way.
   * @type {Set<string>}
   */
  static CASE_INSENSITIVE_VALUE_ATTRIBUTES = new Set([
    'unitClass',
    'valueClass',
    'relatedTag',
    'suggestedTag',
    'rooted',
  ])

  /**
   * Schema properties saying that the values of an attribute are tag, unit class or value class names.
   * @type {Set<string>}
   */
  static NAME_RANGE_PROPERTIES = new Set(['tagRange', 'unitClassRange', 'valueClassRange'])

  /**
   * The lower-cased names in CASE_INSENSITIVE_VALUE_ATTRIBUTES.
   * @type {Set<string>}
   */
  static _CASE_INSENSITIVE_VALUE_FOLDED = new Set(
    [...SchemaEntryWithAttributes.CASE_INSENSITIVE_VALUE_ATTRIBUTES].map((name) => name.toLowerCase()),
  )

  /**
   * The set of boolean attributes this schema entry has.
   * @type {Set<SchemaAttribute>}
   */
  booleanAttributes

  /**
   * The collection of value attributes this schema entry has.
   * @type {Map<SchemaAttribute, string[]>}
   */
  valueAttributes

  /**
   * The set of boolean attribute names this schema entry has.
   * @type {Set<string>}
   */
  booleanAttributeNames

  /**
   * The collection of value attribute names this schema entry has.
   * @type {Map<string, string[]>}
   */
  valueAttributeNames

  /**
   * The boolean attribute names, lower-cased: schema attribute names are case-insensitive (HED specification 3.1.5).
   * @type {Set<string>}
   */
  _foldedBooleanAttributeNames

  /**
   * The value attributes by lower-cased name.
   * @type {Map<string, string[]>}
   */
  _foldedValueAttributeNames

  /**
   * Constructor.
   *
   * @param {string} name The name of this schema entry.
   * @param {string|undefined} description The description of this schema entry.
   * @param {Set<SchemaAttribute>} booleanAttributes The boolean attributes for this schema entry.
   * @param {Map<SchemaAttribute, string[]>} valueAttributes The value attributes for this schema entry.
   */
  constructor(name, description, booleanAttributes, valueAttributes) {
    super(name, description)
    this.booleanAttributes = booleanAttributes
    this.valueAttributes = valueAttributes
    this.booleanAttributeNames = new Set()
    for (const attribute of this.booleanAttributes) {
      this.booleanAttributeNames.add(attribute.name)
    }
    this.valueAttributeNames = new Map()
    for (const [attributeName, value] of this.valueAttributes) {
      this.valueAttributeNames.set(attributeName.name, value)
    }
    this._foldedBooleanAttributeNames = new Set([...this.booleanAttributeNames].map((name) => name.toLowerCase()))
    this._foldedValueAttributeNames = new Map(
      [...this.valueAttributeNames].map(([name, value]) => [name.toLowerCase(), value]),
    )
  }

  /**
   * Determine if this schema entry is equivalent to another schema entry.
   *
   * Entries with attributes are equivalent if they have the same name, description, boolean attributes, and value
   * attributes (by name, values in any order), ignoring inLibrary and hedId.
   *
   * @param {*} other A schema entry to compare with this one.
   * @returns {boolean} Whether the other entry is equivalent to this schema entry.
   */
  equivalent(other) {
    if (!(other instanceof SchemaEntryWithAttributes)) {
      return false
    }
    if (!super.equivalent(other)) {
      return false
    }
    if (this._foldedBooleanAttributeNames.symmetricDifference(other._foldedBooleanAttributeNames).size > 0) {
      return false
    }
    // Attribute names are compared lower-cased (HED specification 3.1.5).
    const compared = (entry) =>
      [...entry._foldedValueAttributeNames].filter(([name]) => !SchemaEntryWithAttributes._IGNORED_FOLDED.has(name))
    const ours = compared(this)
    const theirs = new Map(compared(other))
    if (ours.length !== theirs.size) {
      return false
    }
    // The values of attributes such as relatedTag, unitClass and valueClass are tag, unit class and value class
    // names, which are case-insensitive.
    const foldCase = (name, values) =>
      this._namesElements(name) ? values.map((value) => String(value).toLowerCase()) : values
    return ours.every(
      ([name, values]) =>
        theirs.has(name) &&
        SchemaEntryWithAttributes.sameValues(foldCase(name, theirs.get(name)), foldCase(name, values)),
    )
  }

  /**
   * Whether the values of a schema attribute are names of case-insensitive elements (tags, unit classes, value
   * classes).
   *
   * @param {SchemaAttribute} attribute The schema attribute.
   * @returns {boolean} Whether the attribute is listed in CASE_INSENSITIVE_VALUE_ATTRIBUTES or its definition has a
   *   range property naming tags, unit classes or value classes.
   */
  static valuesNameElements(attribute) {
    return (
      SchemaEntryWithAttributes._CASE_INSENSITIVE_VALUE_FOLDED.has(attribute.name.toLowerCase()) ||
      [...attribute.properties].some((property) => SchemaEntryWithAttributes.NAME_RANGE_PROPERTIES.has(property.name))
    )
  }

  /**
   * Add the values of another declaration of an attribute to those already collected, leaving out any value
   * already there.
   *
   * The values of an attribute that names elements are compared without regard to case. The values within one
   * declaration are kept as written.
   *
   * @param {SchemaAttribute} attribute The schema attribute.
   * @param {string[]} existing The values already collected.
   * @param {string[]} added The values of the other declaration.
   * @returns {string[]} The combined values.
   */
  static appendValues(attribute, existing, added) {
    const fold = SchemaEntryWithAttributes.valuesNameElements(attribute)
      ? (value) => String(value).toLowerCase()
      : (value) => String(value)
    const present = new Set(existing.map(fold))
    return [...existing, ...added.filter((value) => !present.has(fold(value)))]
  }

  /**
   * Determine whether the values of one of this entry's value attributes are names of case-insensitive elements.
   *
   * @param {string} foldedName The lower-cased attribute name.
   * @returns {boolean} Whether the attribute is listed in CASE_INSENSITIVE_VALUE_ATTRIBUTES or its definition has a
   *   range property naming tags, unit classes or value classes.
   * @private
   */
  _namesElements(foldedName) {
    if (SchemaEntryWithAttributes._CASE_INSENSITIVE_VALUE_FOLDED.has(foldedName)) {
      return true
    }
    for (const attribute of this.valueAttributes.keys()) {
      if (attribute.name.toLowerCase() === foldedName) {
        return [...attribute.properties].some((property) =>
          SchemaEntryWithAttributes.NAME_RANGE_PROPERTIES.has(property.name),
        )
      }
    }
    return false
  }

  /**
   * Determine whether two lists of attribute values hold the same values in any order.
   *
   * The values are compared as strings, item by item after sorting, so a value containing "|" is not confused with
   * two values.
   *
   * @param {Array} first The first list of values.
   * @param {Array} second The second list of values.
   * @returns {boolean} Whether the two lists hold the same values.
   */
  static sameValues(first, second) {
    if (first.length !== second.length) {
      return false
    }
    const sorted = (values) => [...values].map(String).sort((a, b) => a.localeCompare(b))
    const sortedFirst = sorted(first)
    const sortedSecond = sorted(second)
    return sortedFirst.every((value, index) => value === sortedSecond[index])
  }

  /**
   * Whether this schema entry has this attribute (by name, without regard to case).
   *
   * @param {string} attributeName The attribute to check for.
   * @returns {boolean} Whether this schema entry has this attribute.
   */
  hasAttribute(attributeName) {
    const folded = attributeName.toLowerCase()
    return this._foldedBooleanAttributeNames.has(folded) || this._foldedValueAttributeNames.has(folded)
  }

  /**
   * Whether this schema entry has this boolean attribute (by name, without regard to case).
   *
   * @param {string} attributeName The attribute to check for.
   * @returns {boolean} Whether this schema entry has this attribute.
   */
  hasBooleanAttribute(attributeName) {
    return this._foldedBooleanAttributeNames.has(attributeName.toLowerCase())
  }

  /**
   * Retrieve a single value of a value attribute (by name, without regard to case) on this schema entry, throwing an
   * error if more than one value exists.
   *
   * @param {string} attributeName The attribute whose value should be returned.
   * @returns {string|undefined} The value of the attribute.
   * @throws {IssueError} If the attribute has more than one value.
   */
  getSingleAttributeValue(attributeName) {
    const attributeValues = this._foldedValueAttributeNames.get(attributeName.toLowerCase())
    if (attributeValues === undefined) {
      return undefined
    } else if (attributeValues.length > 1) {
      IssueError.generateAndThrowInternalError(
        `More than one value exists for attribute ${attributeName}, when only one value was expected.`,
      )
    }
    return attributeValues[0]
  }

  /**
   * Retrieve all values of a value attribute (by name, without regard to case) on this schema entry.
   *
   * @param {string} attributeName The attribute whose value should be returned.
   * @returns {string[]|undefined} The values of the attribute.
   */
  getAttributeValues(attributeName) {
    return this._foldedValueAttributeNames.get(attributeName.toLowerCase())
  }

  /**
   * Retrieve the value of a value attribute (by name, without regard to case) on this schema entry.
   *
   * A single value is returned unwrapped unless alwaysReturnArray is true; several values are returned as an array.
   *
   * @deprecated Use {@link getSingleAttributeValue} or {@link getAttributeValues}. Removed in hed-validator 5.0.0.
   * @param {string} attributeName The attribute whose value should be returned.
   * @param {boolean} [alwaysReturnArray=false] Whether to return a singleton array instead of a scalar value.
   * @returns {string|string[]|undefined} The value of the attribute.
   */
  getAttributeValue(attributeName, alwaysReturnArray = false) {
    const value = this._foldedValueAttributeNames.get(attributeName.toLowerCase())
    if (!alwaysReturnArray && Array.isArray(value) && value.length === 1) {
      return value[0]
    }
    return value
  }
}

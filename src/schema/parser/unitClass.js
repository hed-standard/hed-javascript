import { getDefinitionElements, SchemaDefinitionEntryParser, SchemaEntryParser } from './schemaEntry'
import SchemaUnitClass from '../entries/unitClass'
import SchemaUnit from '../entries/unit'
import { UNIT_CLASS_NAMES } from '../knownNames'
import { getElementName } from '../xmlType'

import { IssueError } from '../../issues/issues'

/**
 * A parser for unit classes and their units.
 *
 * The units of every schema are collected before the unit classes are built, so a unit class declared by several
 * schemas is built once with the units of all of them, and every unit is built against the merged unit modifiers.
 */
export default class UnitClassParser extends SchemaDefinitionEntryParser {
  static get caseInsensitiveNames() {
    return true
  }

  static get codeSpellings() {
    return UNIT_CLASS_NAMES
  }

  /**
   * The unit modifiers.
   * @type {SchemaEntryManager<SchemaUnitModifier>}
   */
  unitModifiers

  /**
   * The units of each unit class, keyed by lower-cased unit class name and then by unit name.
   * @type {Map<string, Map<string, SchemaUnit>>}
   */
  unitClassesUnits

  /**
   * The unit classes that list each unit in the schemas of the group parsed so far.
   * @type {Map<string, Set<string>>}
   */
  unitClassesOfUnit

  /**
   * Constructor.
   *
   * @param {HedSchemaXMLCollection} xmlCollection A collection of XML data for a given prefix.
   * @param {SchemaEntryManager<SchemaAttribute>} attributes The parsed schema attributes.
   * @param {SchemaEntryManager<SchemaUnitModifier>} unitModifiers The parsed unit modifiers.
   */
  constructor(xmlCollection, attributes, unitModifiers) {
    super(xmlCollection, attributes)
    this.unitModifiers = unitModifiers
  }

  _preprocessSchemas(schemaXml) {
    this.unitClassesUnits = new Map()
    this.unitClassesOfUnit = new Map()
    for (const schema of schemaXml) {
      this._parseUnits(schema)
    }
  }

  _getDefinitions(schemaXml) {
    return getDefinitionElements(schemaXml.HED, 'unitClass')
  }

  _buildEntry(name, description, booleanAttributes, valueAttributes) {
    return new SchemaUnitClass(
      name,
      description,
      booleanAttributes,
      valueAttributes,
      this.unitClassesUnits.get(name.toLowerCase()) ?? new Map(),
    )
  }

  /**
   * A unit class named only to add units to the partner's unit class of that name: no description, no attributes.
   *
   * @param {string|undefined} description The declaration's description.
   * @param {Set<SchemaAttribute>} booleanAttributes The declaration's boolean attributes.
   * @param {Map<SchemaAttribute, string[]>} valueAttributes The declaration's value attributes.
   * @returns {boolean} Whether the declaration only adds units.
   * @protected
   */
  _extendsPartnerEntry(description, booleanAttributes, valueAttributes) {
    return !description && booleanAttributes.size === 0 && valueAttributes.size === 0
  }

  /**
   * Parse the units of one schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @throws {IssueError} If a unit is in another unit class than in an earlier schema of the group, or an unmerged
   *     library declares a unit of its standard partner.
   * @private
   */
  _parseUnits(schemaXml) {
    // The unit classes of each unit in this schema, compared with those of the earlier schemas of the group below.
    const classesOfUnitsHere = new Map()
    // A unit class declared twice in one schema is a compliance error of that schema, which loads anyway (specification
    // 3.1.2.4); as in _parseAttributeElements, only its first declaration is kept, units included.
    // Unit class names are case-insensitive (specification 3.1.5), so the units are kept by lower-cased class name.
    const unitClassesHere = new Set()
    for (const element of this._getDefinitions(schemaXml)) {
      const elementName = getElementName(element)
      const classKey = elementName.toLowerCase()
      if (unitClassesHere.has(classKey)) {
        continue
      }
      unitClassesHere.add(classKey)
      const unitClassUnits = this.unitClassesUnits.get(classKey) ?? new Map()
      this.unitClassesUnits.set(classKey, unitClassUnits)
      const [unitBooleanAttributeDefinitions, unitValueAttributeDefinitions, unitDescriptions] =
        this._parseAttributeElements(element.unit ?? [], getElementName)
      this._addInLibrary(schemaXml, unitValueAttributeDefinitions, (name) =>
        SchemaEntryParser._isPartnerEntry(unitClassUnits.get(name)),
      )
      for (const [name, valueAttributes] of unitValueAttributeDefinitions) {
        const booleanAttributes = unitBooleanAttributeDefinitions.get(name) ?? new Set()
        const description = unitDescriptions.get(name)
        this._checkUnitClass(name, elementName)
        const existing = unitClassUnits.get(name)
        if (schemaXml.HED.$?.unmerged === true && existing !== undefined && !existing.hasAttribute('inLibrary')) {
          // A unit of the standard partner (specification 7.4.1); such a library cannot be loaded (3.1.2.4).
          IssueError.generateAndThrow('lazyPartneredSchemaOverloadsStandardEntry', { entryName: name })
        }
        const unit = new SchemaUnit(name, description, booleanAttributes, valueAttributes, this.unitModifiers)
        this._addUnit(unitClassUnits, name, unit)
        classesOfUnitsHere.set(name, (classesOfUnitsHere.get(name) ?? new Set()).add(elementName))
      }
    }
    for (const [name, classes] of classesOfUnitsHere) {
      this.unitClassesOfUnit.set(name, (this.unitClassesOfUnit.get(name) ?? new Set()).union(classes))
    }
  }

  /**
   * Check that a unit an earlier schema of the group declared is in the same unit class here.
   *
   * The unit class is the parent of a unit, and an element shared by two schemas of a namespace group must have the same
   * ancestor path in each (specification 3.1.2.4). A unit listed in two unit classes of one schema is a compliance
   * error of that schema, which loads anyway, so only the earlier schemas are compared.
   *
   * @param {string} unitName The unit name.
   * @param {string} unitClassName The name of the unit class that lists it in this schema.
   * @throws {IssueError} If an earlier schema lists the unit only in other unit classes.
   * @private
   */
  _checkUnitClass(unitName, unitClassName) {
    const earlierClasses = this.unitClassesOfUnit.get(unitName)
    // Unit class names are case-insensitive (specification 3.1.5).
    const sameClass = (name) => name.toLowerCase() === unitClassName.toLowerCase()
    if (earlierClasses !== undefined && ![...earlierClasses].some(sameClass)) {
      IssueError.generateAndThrow('lazyPartneredSchemasShareUnitInDifferentUnitClasses', {
        unit: unitName,
        unitClass: [...earlierClasses].join('", "'),
        otherUnitClass: unitClassName,
      })
    }
  }

  /**
   * Add a new unit while checking for duplicates.
   *
   * As for other elements, two copies of a unit of the standard schema partner are not compared (the first is kept),
   * and a unit that several libraries declare equivalently names each of them in inLibrary.
   *
   * @param {Map<string, SchemaUnit>} unitClassUnits The units of the unit class.
   * @param {string} newUnitName The unit name.
   * @param {SchemaUnit} newUnit The new unit object to add.
   * @throws {IssueError} If a unit of that name exists and is not equivalent.
   * @private
   */
  _addUnit(unitClassUnits, newUnitName, newUnit) {
    if (unitClassUnits.has(newUnitName)) {
      const existingUnit = unitClassUnits.get(newUnitName)
      if (SchemaEntryParser._isPartnerEntry(newUnit) && SchemaEntryParser._isPartnerEntry(existingUnit)) {
        return
      }
      if (!newUnit.equivalent(existingUnit)) {
        IssueError.generateAndThrow('lazyPartneredSchemasShareEntry', { entryName: newUnitName })
      }
      SchemaEntryParser._addContributors(existingUnit, newUnit)
    } else {
      unitClassUnits.set(newUnitName, newUnit)
    }
  }

  /**
   * The unit classes and their units.
   *
   * @returns {Iterable<Object>} The parsed unit classes and units.
   * @protected
   */
  *_entriesWithContributors() {
    yield* this.entryTypeMap.values()
    for (const units of this.unitClassesUnits.values()) {
      yield* units.values()
    }
  }
}

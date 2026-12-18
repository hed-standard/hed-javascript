/** This module holds the abstract parsers for populating a schema from XML.
 *
 * The schemas of a namespace group are merged while they are parsed: each entry-type parser runs over every schema of
 * the group's {@link HedSchemaXMLCollection} and writes into one map. An element declared by more than one schema is
 * kept once; a later declaration is accepted only if it is equivalent to the first (specification 3.1.2.4).
 *
 * @module schema/parser/schemaEntry
 */

import SchemaEntryManager from '../entries/schemaEntryManager'
import SchemaEntryWithAttributes from '../entries/schemaEntryWithAttributes'
import { getElementDescription, getElementName } from '../xmlType'

import { IssueError } from '../../issues/issues'

/**
 * Retrieve the definition elements of a category in one schema.
 *
 * @param {Object} rootElement The root XML element of the schema.
 * @param {string} category The definition category (e.g. "unitClass").
 * @returns {Object[]} The definition elements.
 */
export function getDefinitionElements(rootElement, category) {
  const categoryTagName = category + 'Definition'
  const categoryParentTagName = categoryTagName + 's'
  // An empty section (<propertyDefinitions/> in an unpartnered library) has no definition elements.
  const definitions = rootElement[categoryParentTagName]?.[categoryTagName]
  if (definitions === undefined || definitions === null) {
    return []
  }
  return (Array.isArray(definitions) ? definitions : [definitions]).filter((element) => typeof element === 'object')
}

/**
 * A parser for a specific {@link SchemaEntry} subtype, run over every schema of a namespace group.
 *
 * @template T
 * @abstract
 */
export class SchemaEntryParser {
  /**
   * The collection of XML data for a given prefix.
   * @type {HedSchemaXMLCollection}
   */
  xmlCollection

  /**
   * The map of names to entry objects for this entry type.
   * @type {Map<string, T>}
   */
  entryTypeMap

  /**
   * The keys of entryTypeMap by lower-cased name, when names of this entry type are case-insensitive.
   * @type {Map<string, string>}
   */
  _storedNames

  /**
   * The spelling of each lower-cased name in the first schema of the version specification that declares it, when
   * names of this entry type are case-insensitive.
   * @type {Map<string, string>}
   */
  _preferredSpellings

  /**
   * Whether the names of this entry type are case-insensitive (HED specification 3.1.5).
   *
   * Unit class, value class, schema attribute and schema property names are; unit modifier names are not, and tags
   * are handled by their own parser.
   *
   * @returns {boolean}
   */
  static get caseInsensitiveNames() {
    return false
  }

  /**
   * Whether a name written with different capitalization in two schemas takes the spelling of the first listed
   * schema: for every case-insensitive entry type, including tags, whose parser keys them itself.
   *
   * @returns {boolean}
   */
  static get keepsFirstListedSpelling() {
    return this.caseInsensitiveNames
  }

  /**
   * The names of this entry type that the validator knows, in the spelling it uses (see {@link module:schema/knownNames}).
   *
   * A known name takes this spelling whatever case the schemas write it in, before the first-listed spelling applies.
   *
   * @returns {string[]}
   */
  static get codeSpellings() {
    return []
  }

  /**
   * Constructor.
   *
   * @param {HedSchemaXMLCollection} xmlCollection A collection of XML data for a given prefix.
   */
  constructor(xmlCollection) {
    this.xmlCollection = xmlCollection
    this.entryTypeMap = new Map()
    this._storedNames = new Map()
    this._preferredSpellings = new Map()
  }

  /**
   * The name under which a new entry of this name is built.
   *
   * For a case-insensitive entry type, a name written with different capitalization in two schemas of a namespace group
   * takes the spelling of the first schema in the version specification that declares it (HED specification
   * 3.1.2.4). The schemas are parsed in another order (the base schema, then the merged and then the unmerged
   * libraries), so the spellings are collected from the listed order before parsing.
   *
   * @param {string} name The name as written.
   * @returns {string} The name to build the entry with.
   * @protected
   */
  _preferredName(name) {
    return this._preferredSpellings.get(name.toLowerCase()) ?? name
  }

  /**
   * Collect the spelling of each case-insensitive name from the schemas in the order of the version specification.
   *
   * @private
   */
  _collectPreferredSpellings() {
    if (!this.constructor.keepsFirstListedSpelling) {
      return
    }
    for (const name of this.constructor.codeSpellings) {
      this._preferSpelling(name)
    }
    // The elements of the standard schema partner have the partner's spelling, not that of a merged library file's
    // copy of it.
    if (this.xmlCollection.standardSchema !== undefined) {
      for (const name of this._definitionNames(this.xmlCollection.standardSchema)) {
        this._preferSpelling(name)
      }
    }
    for (const schemaXml of this.xmlCollection.listedSchemas ?? this.xmlCollection) {
      for (const name of this._definitionNames(schemaXml)) {
        this._preferSpelling(name)
      }
    }
  }

  /**
   * Record a spelling for a name unless one is already recorded.
   *
   * @param {string} name The name as written.
   * @protected
   */
  _preferSpelling(name) {
    if (!this._preferredSpellings.has(name.toLowerCase())) {
      this._preferredSpellings.set(name.toLowerCase(), name)
    }
  }

  /**
   * The names of the definitions of this entry type in one schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @returns {string[]} The names as written.
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _definitionNames(schemaXml) {
    return []
  }

  /**
   * The name under which an entry of this name is or would be stored.
   *
   * For a case-insensitive entry type, a name that differs from a stored one only in capitalization is the same name
   * (HED specification 3.1.5), and the stored spelling, that of the first schema that declares the element, is kept
   * (HED specification 3.1.2.4).
   *
   * @param {string} name The name as written.
   * @returns {string} The key of entryTypeMap for that name.
   * @protected
   */
  _storedName(name) {
    if (!this.constructor.caseInsensitiveNames) {
      return name
    }
    return this._storedNames.get(name.toLowerCase()) ?? name
  }

  /**
   * The key used to detect a name listed twice in one schema.
   *
   * @param {string} name The name as written.
   * @param {boolean} foldCase Whether names of this kind are case-insensitive.
   * @returns {string} The key.
   * @protected
   */
  static _duplicateKey(name, foldCase) {
    return foldCase ? name.toLowerCase() : name
  }

  /**
   * Parse this entry type across all schemas in the collection.
   *
   * @returns {SchemaEntryManager<T>} An entry manager for this entry type.
   * @throws {IssueError} If two schemas declare an element incompatibly.
   */
  parse() {
    this._collectPreferredSpellings()
    this._preprocessSchemas(this.xmlCollection)
    for (const schema of this.xmlCollection) {
      this._parseSchema(schema)
    }
    this._addCustomEntries()
    this._orderContributors()
    return new SchemaEntryManager(this.entryTypeMap, this.constructor.caseInsensitiveNames)
  }

  /**
   * Put the inLibrary values of every entry in the order of the version specification.
   *
   * The schemas are parsed in another order (the base schema, then the merged and then the unmerged libraries), so the
   * libraries that contribute a shared element are first recorded in parse order.
   *
   * @protected
   */
  _orderContributors() {
    const listed = (this.xmlCollection.listedSchemas ?? [...this.xmlCollection])
      .map((schemaXml) => schemaXml.HED.$?.library?.toLowerCase())
      .filter((library) => library !== undefined)
    const rank = (library) => {
      const index = listed.indexOf(library)
      return index === -1 ? listed.length : index
    }
    for (const entry of this._entriesWithContributors()) {
      const values = entry.getAttributeValues?.('inLibrary')
      if (values !== undefined && values.length > 1) {
        // Sorted in place: the value array is shared by the entry's attribute maps.
        values.sort((first, second) => rank(first) - rank(second))
      }
    }
  }

  /**
   * The entries whose inLibrary values are put in listing order.
   *
   * @returns {Iterable<Object>} The parsed entries.
   * @protected
   */
  _entriesWithContributors() {
    return this.entryTypeMap.values()
  }

  /**
   * Add a new entry while checking for duplicates.
   *
   * An existing declaration of the same name is kept if the new one is equivalent to it. For a case-insensitive entry
   * type, a name differing only in capitalization is the same name, and the existing spelling is kept.
   *
   * @param {string} newEntryName The entry name.
   * @param {T} newEntry The new entry object to add.
   * @throws {IssueError} If an entry of that name exists and is not equivalent.
   */
  addEntry(newEntryName, newEntry) {
    const storedName = this._storedName(newEntryName)
    if (this.entryTypeMap.has(storedName)) {
      const existingEntry = this.entryTypeMap.get(storedName)
      if (SchemaEntryParser._isPartnerEntry(newEntry) && SchemaEntryParser._isPartnerEntry(existingEntry)) {
        // Both are the standard schema partner's element, one of them a merged library file's copy of it: the first
        // is kept and they are not compared, since loading does not check that the copy is unchanged.
        return
      }
      if (!newEntry.equivalent(existingEntry)) {
        IssueError.generateAndThrow('lazyPartneredSchemasShareEntry', { entryName: newEntryName })
      }
      SchemaEntryParser._addContributors(existingEntry, newEntry)
    } else {
      this.entryTypeMap.set(newEntryName, newEntry)
      if (this.constructor.caseInsensitiveNames) {
        this._storedNames.set(newEntryName.toLowerCase(), newEntryName)
      }
    }
  }

  /**
   * Whether an entry is an element of the standard schema partner: one without the inLibrary attribute.
   *
   * @param {Object} entry A schema entry.
   * @returns {boolean} Whether the entry has attributes and inLibrary is not among them.
   * @private
   */
  static _isPartnerEntry(entry) {
    return typeof entry?.hasAttribute === 'function' && !entry.hasAttribute('inLibrary')
  }

  /**
   * Add the libraries that declare an element again to the inLibrary values of the entry kept for it.
   *
   * An element that several library schemas of a group declare equivalently is kept once; its inLibrary attribute
   * names every library that contributes it.
   *
   * @param {Object} existingEntry The entry kept.
   * @param {Object} newEntry An equivalent declaration of the same element.
   * @protected
   */
  static _addContributors(existingEntry, newEntry) {
    const kept = existingEntry.getAttributeValues?.('inLibrary')
    const added = newEntry.getAttributeValues?.('inLibrary')
    if (kept === undefined || added === undefined) {
      return
    }
    for (const library of added) {
      if (!kept.includes(library)) {
        // The value array is shared by the entry's attribute maps, so it is extended in place.
        kept.push(library)
      }
    }
  }

  /**
   * Preprocess the schema collection.
   *
   * @param {HedSchemaXMLCollection} schemaXml The XML collection.
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _preprocessSchemas(schemaXml) {}

  /**
   * Parse this entry type for a specific schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @abstract
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _parseSchema(schemaXml) {
    IssueError.generateAndThrowInternalError('SchemaEntryParser._parseSchema must be overridden.')
  }

  /**
   * Add any custom entries required by the platform to support old versions.
   * @protected
   */
  _addCustomEntries() {}
}

/**
 * A parser for entries that carry schema attributes.
 *
 * @template T
 * @abstract
 */
export class SchemaEntryWithAttributesParser extends SchemaEntryParser {
  /**
   * The schema attributes.
   * @type {SchemaEntryManager<SchemaAttribute>}
   */
  attributes

  /**
   * Constructor.
   *
   * @param {HedSchemaXMLCollection} xmlCollection A collection of XML data for a given prefix.
   * @param {SchemaEntryManager<SchemaAttribute>} attributes The parsed schema attributes.
   */
  constructor(xmlCollection, attributes) {
    super(xmlCollection)
    this.attributes = attributes
  }

  /**
   * Parse the attributes and descriptions of a list of definition elements.
   *
   * @param {Iterable<Object>} definitionElements The XML elements.
   * @returns {[Map<string, Set<SchemaAttribute>>, Map<string, Map<SchemaAttribute, string[]>>, Map<string, string|undefined>]}
   *     The boolean attributes, value attributes, and descriptions of the elements, keyed by name.
   * @protected
   */
  _parseDefinitions(definitionElements) {
    return this._parseAttributeElements(definitionElements, getElementName, this.constructor.caseInsensitiveNames)
  }

  /**
   * Parse the attributes and descriptions of a list of elements.
   *
   * @param {Iterable<Object>} elements The XML elements.
   * @param {function(Object): string} namer A function giving the name of an element.
   * @param {boolean} foldCase Whether the names are case-insensitive (HED specification 3.1.5).
   * @returns {[Map<string, Set<SchemaAttribute>>, Map<string, Map<SchemaAttribute, string[]>>, Map<string, string|undefined>]}
   *     The boolean attributes, value attributes, and descriptions of the elements, keyed by name.
   * @protected
   */
  _parseAttributeElements(elements, namer, foldCase = false) {
    const booleanAttributeDefinitions = new Map()
    const valueAttributeDefinitions = new Map()
    const descriptions = new Map()
    const namesHere = new Set()

    for (const element of elements) {
      const elementName = namer(element)
      // A name listed twice in one schema is a compliance error of that schema, which loads anyway (specification
      // 3.1.2.4); the first declaration is kept, so only one declaration per schema reaches the merge comparison.
      const duplicateKey = SchemaEntryParser._duplicateKey(elementName, foldCase)
      if (namesHere.has(duplicateKey)) {
        continue
      }
      namesHere.add(duplicateKey)
      const [booleanAttributes, valueAttributes] = this._parseAttributeElement(element)

      booleanAttributeDefinitions.set(elementName, booleanAttributes)
      valueAttributeDefinitions.set(elementName, valueAttributes)
      descriptions.set(elementName, getElementDescription(element))
    }

    return [booleanAttributeDefinitions, valueAttributeDefinitions, descriptions]
  }

  /**
   * Parse the attributes of one element.
   *
   * @param {Object} element The XML element.
   * @returns {[Set<SchemaAttribute>, Map<SchemaAttribute, string[]>]} The boolean and value attributes. An attribute
   *     the schema does not define is a compliance error of that schema, which loads anyway (specification 3.1.2.4);
   *     it is ignored.
   * @private
   */
  _parseAttributeElement(element) {
    const booleanAttributes = new Set()
    const valueAttributes = new Map()

    const tagAttributes = element.attribute ?? []

    for (const tagAttribute of tagAttributes) {
      const attributeName = getElementName(tagAttribute)
      const attribute = this.attributes.getEntry(attributeName)
      if (!attribute) {
        continue
      }
      if (tagAttribute.value === undefined) {
        booleanAttributes.add(attribute)
        continue
      }
      // The values of inLibrary are library names, which are recorded in lowercase.
      const values = tagAttribute.value.map((value) =>
        attribute.name === 'inLibrary' ? String(value._).toLowerCase() : value._,
      )
      // An element may hold several <attribute> elements of one name, in any case; their values are combined, and a
      // value that an earlier element already gave is not repeated.
      valueAttributes.set(
        attribute,
        SchemaEntryWithAttributes.appendValues(attribute, valueAttributes.get(attribute) ?? [], values),
      )
    }

    return [booleanAttributes, valueAttributes]
  }

  /**
   * Give the elements of an unmerged library schema the inLibrary attribute that its merged file carries.
   *
   * An unmerged file holds only its library's elements, except that it may name an element of its standard schema
   * partner again to extend it (a partner unit class it adds units to); such an element stays the partner's. An
   * element that an earlier library declared is marked, so that this library is added to its contributors.
   *
   * @param {Object} schemaXml The XML of the schema being parsed.
   * @param {Map<string, Map<SchemaAttribute, string[]>>} valueAttributeDefinitions The value attributes by name,
   *     modified in place.
   * @param {function(string): boolean} isPartnerElement Whether the named element is one of the standard schema
   *     partner's, parsed earlier.
   * @protected
   */
  _addInLibrary(schemaXml, valueAttributeDefinitions, isPartnerElement) {
    const library = schemaXml.HED.$?.library
    const inLibrary = this.attributes.getEntry('inLibrary')
    if (schemaXml.HED.$?.unmerged !== true || library === undefined || inLibrary === undefined) {
      return
    }
    for (const [name, valueAttributes] of valueAttributeDefinitions) {
      if (!isPartnerElement(name) && !valueAttributes.has(inLibrary)) {
        valueAttributes.set(inLibrary, [library.toLowerCase()])
      }
    }
  }
}

/**
 * A parser for the entries of a definition section (unit modifiers, unit classes, value classes).
 *
 * @template T
 * @abstract
 */
export class SchemaDefinitionEntryParser extends SchemaEntryWithAttributesParser {
  /**
   * Parse the definitions of one schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @protected
   */
  _parseSchema(schemaXml) {
    const definitions = this._getDefinitions(schemaXml)
    const [booleanAttributeDefinitions, valueAttributeDefinitions, descriptions] = this._parseDefinitions(definitions)
    this._addInLibrary(schemaXml, valueAttributeDefinitions, (name) =>
      SchemaEntryParser._isPartnerEntry(this.entryTypeMap.get(this._storedName(name))),
    )
    for (const [name, valueAttributes] of valueAttributeDefinitions) {
      const booleanAttributes = booleanAttributeDefinitions.get(name) ?? new Set()
      const description = descriptions.get(name)
      const existing = this.entryTypeMap.get(this._storedName(name))
      if (schemaXml.HED.$?.unmerged === true && existing !== undefined && !existing.hasAttribute('inLibrary')) {
        // An unmerged partnered library MUST NOT use a name of its standard partner (specification 7.4.1), except a
        // unit class it names only to add units; such a library cannot be loaded (specification 3.1.2.4).
        if (this._extendsPartnerEntry(description, booleanAttributes, valueAttributes)) {
          continue
        }
        IssueError.generateAndThrow('lazyPartneredSchemaOverloadsStandardEntry', { entryName: name })
      }
      const entryName = this._preferredName(name)
      this.addEntry(entryName, this._buildEntry(entryName, description, booleanAttributes, valueAttributes))
    }
  }

  _definitionNames(schemaXml) {
    return this._getDefinitions(schemaXml).map(getElementName)
  }

  /**
   * Whether an unmerged library's declaration with the name of a partner element only extends that element.
   *
   * @param {string|undefined} description The declaration's description.
   * @param {Set<SchemaAttribute>} booleanAttributes The declaration's boolean attributes.
   * @param {Map<SchemaAttribute, string[]>} valueAttributes The declaration's value attributes.
   * @returns {boolean} Whether the declaration extends the partner element. Only a unit class can be extended (with
   *     units).
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _extendsPartnerEntry(description, booleanAttributes, valueAttributes) {
    return false
  }

  /**
   * Retrieve the definition elements of this entry type in one schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @returns {Object[]} The definition elements.
   * @abstract
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _getDefinitions(schemaXml) {
    IssueError.generateAndThrowInternalError('SchemaDefinitionEntryParser._getDefinitions must be overridden.')
  }

  /**
   * Build one entry.
   *
   * @param {string} name The entry name.
   * @param {string|undefined} description The entry description.
   * @param {Set<SchemaAttribute>} booleanAttributes The boolean attributes.
   * @param {Map<SchemaAttribute, string[]>} valueAttributes The value attributes.
   * @returns {T} The entry.
   * @abstract
   * @protected
   */
  // eslint-disable-next-line no-unused-vars
  _buildEntry(name, description, booleanAttributes, valueAttributes) {
    IssueError.generateAndThrowInternalError('SchemaDefinitionEntryParser._buildEntry must be overridden.')
  }
}

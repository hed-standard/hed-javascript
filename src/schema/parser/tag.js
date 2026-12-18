import flattenDeep from 'lodash/flattenDeep'
import zip from 'lodash/zip'

import { getElementName } from '../xmlType'
import { SchemaEntryParser, SchemaEntryWithAttributesParser } from './schemaEntry'
import { RESERVED_TAG_NAMES } from '../knownNames'

import SchemaEntryWithAttributes from '../entries/schemaEntryWithAttributes'
import SchemaTag from '../entries/tag'
import SchemaValueTag from '../entries/valueTag'

import { IssueError } from '../../issues/issues'

const lc = (str) => str.toLowerCase()

/**
 * The value attributes that tags inherit as well as the boolean ones (processRecursiveValueAttributes).
 */
const INHERITED_VALUE_ATTRIBUTES = ['isPartOf', 'relatedTag', 'suggestedTag']

/**
 * A parser for tags.
 */
export default class TagParser extends SchemaEntryWithAttributesParser {
  /**
   * The unit classes.
   * @type {SchemaEntryManager<SchemaUnitClass>}
   */
  unitClasses

  /**
   * The value classes.
   * @type {SchemaEntryManager<SchemaValueClass>}
   */
  valueClasses

  /**
   * The tags of the schema being parsed, keyed by lowercase short name.
   * @type {Map<string, SchemaTag>}
   */
  schemaTags

  /**
   * Constructor.
   *
   * @param {HedSchemaXMLCollection} xmlCollection A collection of XML data for a given prefix.
   * @param {SchemaEntryManager<SchemaAttribute>} attributes The parsed schema attributes.
   * @param {SchemaEntryManager<SchemaUnitClass>} unitClasses The parsed unit classes.
   * @param {SchemaEntryManager<SchemaValueClass>} valueClasses The parsed value classes.
   */
  constructor(xmlCollection, attributes, unitClasses, valueClasses) {
    super(xmlCollection, attributes)
    this.unitClasses = unitClasses
    this.valueClasses = valueClasses
  }

  static get keepsFirstListedSpelling() {
    return true
  }

  _definitionNames(schemaXml) {
    return [...this.getShortTags(this.getAllTags(schemaXml)).values()]
  }

  /**
   * Collect the spelling of each tag name.
   *
   * The reserved tags take the spelling of reserved_tags.json, which is that of every standard schema, even when a
   * supplied standard schema file writes one in other case: the checks of reserved tags compare exact names. The
   * other tags of the standard schema take the spelling of the standard partner's own file: a merged library file's
   * copy of the standard is not a source of spellings. A tag that libraries contribute takes the spelling of the
   * first listed schema that declares it.
   *
   * @protected
   */
  _collectPreferredSpellings() {
    for (const name of RESERVED_TAG_NAMES) {
      this._preferSpelling(name)
      this._preferSpelling(name + '-#')
    }
    const standard = this.xmlCollection.standardSchema
    if (standard !== undefined) {
      for (const name of this._definitionNames(standard)) {
        this._preferSpelling(name)
      }
    }
    const listed = this.xmlCollection.listedSchemas ?? [...this.xmlCollection]
    for (const schemaXml of listed) {
      if (schemaXml !== standard) {
        for (const name of this._libraryTagNames(schemaXml)) {
          this._preferSpelling(name)
        }
      }
    }
    // Without the partner, the other standard tags of a merged file keep the spelling of the first listed one.
    for (const schemaXml of listed) {
      for (const name of this._definitionNames(schemaXml)) {
        this._preferSpelling(name)
      }
    }
  }

  /**
   * The names of the tags a library schema contributes: every tag of an unmerged file, and the tags with inLibrary
   * of a merged one.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @returns {string[]} The shortened tag names as written.
   * @private
   */
  _libraryTagNames(schemaXml) {
    if (schemaXml.HED.$?.library === undefined) {
      return []
    }
    const shortTags = this.getShortTags(this.getAllTags(schemaXml))
    if (schemaXml.HED.$?.unmerged === true) {
      return [...shortTags.values()]
    }
    const hasInLibrary = (element) =>
      (element.attribute ?? []).some((attribute) => getElementName(attribute).toLowerCase() === 'inlibrary')
    return [...shortTags].filter(([element]) => hasInLibrary(element)).map(([, name]) => name)
  }

  /**
   * Parse the schema's tags.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @protected
   */
  _parseSchema(schemaXml) {
    const tags = this.getAllTags(schemaXml)
    const allShortTags = this.getShortTags(tags)
    const shortTags = TagParser.firstOfEachName(allShortTags)
    const parentMap = this.generateParentMap(shortTags, allShortTags)
    const [booleanAttributeDefinitions, valueAttributeDefinitions, descriptions] = this._parseAttributeElements(
      shortTags.keys(),
      (element) => shortTags.get(element) ?? '',
    )
    // A library never extends a tag of its partner by naming it again, so every tag of an unmerged file is marked;
    // one that redeclares a partner tag is then rejected as in the merged form (addEntry).
    this._addInLibrary(schemaXml, valueAttributeDefinitions, () => false)
    this.processRootedElements(parentMap, valueAttributeDefinitions)

    const tagUnitClassDefinitions = this.processTagClasses(valueAttributeDefinitions, 'unitClass', this.unitClasses)
    const tagValueClassDefinitions = this.processTagClasses(valueAttributeDefinitions, 'valueClass', this.valueClasses)
    this.processRecursiveAttributes(parentMap, booleanAttributeDefinitions)
    this.processRecursiveValueAttributes(parentMap, valueAttributeDefinitions)

    this.createSchemaTags(
      booleanAttributeDefinitions,
      valueAttributeDefinitions,
      descriptions,
      tagUnitClassDefinitions,
      tagValueClassDefinitions,
      parentMap,
    )
    this.mergeSchemaEntries()
  }

  /**
   * Retrieve all the tags in the schema.
   *
   * @param {Object} schemaXml The XML for a specific schema.
   * @returns {Map<Object, string>} The tag elements and their names, in document order.
   * @private
   */
  getAllTags(schemaXml) {
    const nodeRoot = schemaXml.HED.schema
    const tagElements = []
    const tagElementChildren = nodeRoot.node ?? []
    tagElements.push(...flattenDeep(tagElementChildren.map((child) => this.getAllChildTags(child, false))))
    const tags = tagElements.map((element) => getElementName(element))
    return new Map(zip(tagElements, tags))
  }

  /**
   * Retrieve an element and its descendant tags, in document order.
   *
   * @param {Object} parentElement The element.
   * @param {boolean} excludeTakeValueTags Whether to leave out "#" elements and their descendants.
   * @returns {Object[]} The elements.
   * @private
   */
  getAllChildTags(parentElement, excludeTakeValueTags = true) {
    if (excludeTakeValueTags && getElementName(parentElement) === '#') {
      return []
    }
    const childTags = [parentElement]
    const tagElementChildren = parentElement.node ?? []
    return childTags.concat(
      flattenDeep(tagElementChildren.map((child) => this.getAllChildTags(child, excludeTakeValueTags))),
    )
  }

  /**
   * Generate the map from tag elements to shortened tag names ("Parent-#" for a "#" child).
   *
   * @param {Map<Object, string>} tags The map from tag elements to tag strings.
   * @returns {Map<Object, string>} The map from tag elements to shortened tag names.
   * @private
   */
  getShortTags(tags) {
    const shortTags = new Map()
    for (const tagElement of tags.keys()) {
      const shortKey =
        getElementName(tagElement) === '#' ? TagParser.getParentTagName(tagElement) + '-#' : getElementName(tagElement)
      shortTags.set(tagElement, shortKey)
    }
    return shortTags
  }

  /**
   * Keep the first tag of each name in one schema.
   *
   * Two tags of one name, or of names that differ only by case ("Item" under "Item"), are a compliance error of that
   * schema (SCHEMA_DUPLICATE_NODE), which loads anyway (specification 3.1.2.4). Tags are in document order, parents
   * first, so the first is kept and a later one, with its children, is dropped; the children of a dropped tag hang
   * under the kept tag of that name, so no tag becomes its own parent and only one declaration of a name per schema
   * reaches the merge comparison.
   *
   * @param {Map<Object, string>} shortTags The map from tag elements to shortened tag names.
   * @returns {Map<Object, string>} The map from the kept tag elements to their shortened names.
   * @private
   */
  static firstOfEachName(shortTags) {
    const kept = new Map()
    const seen = new Set()
    for (const [element, name] of shortTags) {
      if (!seen.has(lc(name))) {
        seen.add(lc(name))
        kept.set(element, name)
      }
    }
    return kept
  }

  /**
   * The name of a tag element's parent tag.
   *
   * @param {Object} tagElement The tag element.
   * @returns {string} The parent's name, or '' for a top-level tag.
   * @private
   */
  static getParentTagName(tagElement) {
    const parentTagElement = tagElement.$parent
    if (parentTagElement) {
      return getElementName(parentTagElement)
    } else {
      return ''
    }
  }

  /**
   * Generate a map from each lowercase tag name to its parent's lowercase tag name.
   *
   * @param {Map<Object, string>} shortTags The map from the kept tag elements to shortened tag names.
   * @param {Map<Object, string>} allShortTags The map from every tag element, dropped duplicates included, to its
   *     shortened name.
   * @returns {Map<string, string>} The parent map (top-level tags are absent).
   * @private
   */
  generateParentMap(shortTags, allShortTags) {
    const parentMap = new Map()
    for (const tagElement of shortTags.keys()) {
      if (!tagElement.$parent) {
        continue
      }

      const tagName = lc(shortTags.get(tagElement) ?? '')
      const parentTagName = lc(allShortTags.get(tagElement.$parent) ?? '')
      parentMap.set(tagName, parentTagName)
    }
    return parentMap
  }

  /**
   * Place top-level tags with a "rooted" attribute under their anchor (unmerged library files list them at the
   * top level; merged files already place them).
   *
   * @param {Map<string, string>} parentMap The parent map, modified in place.
   * @param {Map<string, Map<SchemaAttribute, string[]>>} valueAttributeDefinitions The value attributes by short name.
   *     A rooted attribute with other than one value is a compliance error of the schema, which loads anyway
   *     (specification 3.1.2.4): the first value is used.
   * @private
   */
  processRootedElements(parentMap, valueAttributeDefinitions) {
    const rootedAttribute = this.attributes.getEntry('rooted')
    if (!rootedAttribute) {
      return
    }
    for (const [shortName, valueAttributes] of valueAttributeDefinitions) {
      const root = valueAttributes.get(rootedAttribute)
      if (root !== undefined && root.length > 0 && !parentMap.has(lc(shortName))) {
        parentMap.set(lc(shortName), lc(root[0]))
      }
    }
  }

  /**
   * Resolve a class-valued tag attribute (unitClass or valueClass) to the class entries.
   *
   * @param {Map<string, Map<SchemaAttribute, string[]>>} valueAttributeDefinitions The value attributes by short name.
   * @param {string} attributeName The attribute name.
   * @param {SchemaEntryManager} classes The class entries.
   * @param {boolean} removeAttribute Whether to remove the attribute from the tag's value attributes.
   * @returns {Map<string, Array>} The class entries of each tag that has the attribute, by short name.
   * @private
   */
  processTagClasses(valueAttributeDefinitions, attributeName, classes, removeAttribute = true) {
    const attribute = this.attributes.getEntry(attributeName)
    const tagClassDefinitions = new Map()
    if (!attribute) {
      return tagClassDefinitions
    }

    // A class the schema does not define is a compliance fault, and older published schemas have such faults
    // (HED 8.0.0 gives Parameter-label/# and Timbre/# the undefined labelClass). The schema is never refused for
    // one: an undefined value class is treated as textClass, or dropped if the schema has no textClass; an
    // undefined unit class is dropped. This matches hed-typescript.
    const fallback = attributeName === 'valueClass' ? classes.getEntry('textClass') : undefined
    for (const [tagName, valueAttributes] of valueAttributeDefinitions) {
      const classNames = valueAttributes.get(attribute)
      if (classNames === undefined) {
        continue
      }
      const entries = classNames
        .map((className) => classes.getEntry(className) ?? fallback)
        .filter((entry) => entry !== undefined)
      tagClassDefinitions.set(tagName, [...new Set(entries)])
      if (removeAttribute) {
        valueAttributes.delete(attribute)
      }
    }

    return tagClassDefinitions
  }

  /**
   * Propagate recursive boolean attributes to descendant tags.
   *
   * Descendants follow the parent map, which includes the tags placed by a "rooted" attribute, so a tag whose parent
   * an earlier schema of the group declared (a rooted tag of an unmerged library) inherits from that parent tag.
   * "#" children inherit nothing, and a tag with a "#" child does not inherit extensionAllowed.
   *
   * @param {Map<string, string>} parentMap The parent map (lowercase short names), with the rooted tags placed.
   * @param {Map<string, Set<SchemaAttribute>>} booleanAttributeDefinitions The boolean attributes by short name,
   *     modified in place.
   * @private
   */
  processRecursiveAttributes(parentMap, booleanAttributeDefinitions) {
    const recursiveAttributes = new Set(this.attributes.filter(([, attribute]) => attribute.recursive).values())
    // The names are unique apart from case (_parseSchema).
    const namesByKey = new Map([...booleanAttributeDefinitions.keys()].map((name) => [lc(name), name]))
    const passedDown = new Map()
    // The recursive attributes a tag passes to its children: its own and those it inherits.
    const passedDownBy = (key) => {
      if (passedDown.has(key)) {
        return passedDown.get(key)
      }
      // Marked before recursing, so a cycle in the parent map (rooted tags anchored on each other) ends.
      passedDown.set(key, new Set())
      const name = namesByKey.get(key)
      let attributes
      if (name === undefined) {
        // A parent from an earlier schema of the group already carries everything it inherited.
        attributes = this.entryTypeMap.get(key)?.booleanAttributes.intersection(recursiveAttributes) ?? new Set()
      } else {
        const own = booleanAttributeDefinitions.get(name).intersection(recursiveAttributes)
        const parentKey = parentMap.get(key)
        attributes = parentKey === undefined ? own : own.union(passedDownBy(parentKey))
      }
      passedDown.set(key, attributes)
      return attributes
    }
    // A tag with a "#" child takes a value and cannot be extended, so it does not inherit extensionAllowed.
    const extensionAllowed = this.attributes.getEntry('extensionAllowed')
    const valueParents = new Set(
      [...booleanAttributeDefinitions.keys()]
        .filter((name) => name.endsWith('-#'))
        .map((name) => lc(name.slice(0, -2))),
    )
    for (const name of booleanAttributeDefinitions.keys()) {
      const parentKey = parentMap.get(lc(name))
      if (parentKey !== undefined && !name.endsWith('-#')) {
        let inherited = passedDownBy(parentKey)
        if (extensionAllowed !== undefined && valueParents.has(lc(name))) {
          inherited = inherited.difference(new Set([extensionAllowed]))
        }
        booleanAttributeDefinitions.set(name, booleanAttributeDefinitions.get(name).union(inherited))
      }
    }
  }

  /**
   * Propagate the recursive tag-relation attributes (isPartOf, relatedTag and suggestedTag) to descendant tags.
   *
   * The schema makes them inherited (no annotationProperty); no validation uses them, but they are part of each tag's
   * value attributes. A tag's own values come first, then those of its ancestors from the closest up, without
   * repeats, as in hed-python. Unlike the boolean attributes, a "#" child inherits them too. Descendants follow the
   * parent map, so a rooted tag inherits from its anchor.
   *
   * @param {Map<string, string>} parentMap The parent map (lowercase short names), with the rooted tags placed.
   * @param {Map<string, Map<SchemaAttribute, string[]>>} valueAttributeDefinitions The value attributes by short name,
   *     modified in place.
   * @private
   */
  processRecursiveValueAttributes(parentMap, valueAttributeDefinitions) {
    const attributes = INHERITED_VALUE_ATTRIBUTES.map((name) => this.attributes.getEntry(name)).filter(
      (attribute) => attribute?.recursive,
    )
    if (attributes.length === 0) {
      return
    }
    // The names are unique apart from case (_parseSchema).
    const namesByKey = new Map([...valueAttributeDefinitions.keys()].map((name) => [lc(name), name]))
    const resolved = new Map()
    // The values of the inherited attributes of a tag: its own and those of its ancestors.
    const valuesOf = (key) => {
      if (resolved.has(key)) {
        return resolved.get(key)
      }
      // Marked before recursing, so a cycle in the parent map (rooted tags anchored on each other) ends.
      resolved.set(key, new Map())
      const name = namesByKey.get(key)
      const values = new Map()
      if (name === undefined) {
        // A parent from an earlier schema of the group already carries everything it inherited.
        const entry = this.entryTypeMap.get(key)
        for (const attribute of attributes) {
          const known = entry?.valueAttributeNames.get(attribute.name)
          if (known !== undefined) {
            values.set(attribute, known)
          }
        }
      } else {
        const own = valueAttributeDefinitions.get(name)
        const parentKey = parentMap.get(key)
        const inherited = parentKey === undefined ? new Map() : valuesOf(parentKey)
        for (const attribute of attributes) {
          // An inherited value already among the tag's own is not repeated, in any case for a name of an element.
          const combined = SchemaEntryWithAttributes.appendValues(
            attribute,
            [...new Set(own.get(attribute) ?? [])],
            inherited.get(attribute) ?? [],
          )
          if (combined.length > 0) {
            values.set(attribute, combined)
          }
        }
      }
      resolved.set(key, values)
      return values
    }
    for (const [name, own] of valueAttributeDefinitions) {
      for (const [attribute, values] of valuesOf(lc(name))) {
        own.set(attribute, values)
      }
    }
  }

  /**
   * Create the {@link SchemaTag} objects of the schema being parsed.
   *
   * A parent that an earlier schema of the group already contributed is reused, so that the tags of every schema
   * hang off one tree; a "#" child is attached to its own schema's parent, which is the same object or an equivalent
   * one that the merge discards.
   *
   * @param {Map<string, Set<SchemaAttribute>>} booleanAttributeDefinitions The boolean attributes by short name.
   * @param {Map<string, Map<SchemaAttribute, string[]>>} valueAttributeDefinitions The value attributes by short name.
   * @param {Map<string, string|undefined>} descriptions The descriptions by short name.
   * @param {Map<string, SchemaUnitClass[]>} tagUnitClassDefinitions The unit classes by short name.
   * @param {Map<string, SchemaValueClass[]>} tagValueClassDefinitions The value classes by short name.
   * @param {Map<string, string>} parentMap The parent map.
   * @throws {IssueError} If a "#" child is added to an earlier schema's tag.
   * @private
   */
  createSchemaTags(
    booleanAttributeDefinitions,
    valueAttributeDefinitions,
    descriptions,
    tagUnitClassDefinitions,
    tagValueClassDefinitions,
    parentMap,
  ) {
    this.schemaTags = new Map()
    // The tags not kept: a "#" that is skipped and every tag below it.
    const discarded = new Set()

    for (const [name, valueAttributes] of valueAttributeDefinitions) {
      const key = lc(name)
      const booleanAttributes = booleanAttributeDefinitions.get(name) ?? new Set()
      const description = descriptions.get(name)
      const unitClasses = tagUnitClassDefinitions.get(name) ?? []
      const valueClasses = tagValueClassDefinitions.get(name) ?? []
      const parentTagName = parentMap.get(key)
      const isValueTag = name.endsWith('-#')
      if (parentTagName !== undefined && discarded.has(parentTagName)) {
        // A descendant of a "#" that is not kept is not kept either: a "#" has no children, a compliance error
        // of the schema, which loads anyway, and the descendant must not become a top-level tag.
        discarded.add(key)
        continue
      }
      // A tag written with different capitalization in two schemas takes the spelling of the first listed one
      // (specification 3.1.2.4).
      const entryName = this._preferredName(name)
      let parentTag
      if (parentTagName !== undefined) {
        parentTag = isValueTag
          ? (this.schemaTags.get(parentTagName) ?? this.entryTypeMap.get(parentTagName))
          : (this.entryTypeMap.get(parentTagName) ?? this.schemaTags.get(parentTagName))
      }

      if (isValueTag) {
        if (parentTag === undefined) {
          // A "#" at the top level is a compliance error of the schema, which loads anyway: it has no tag to take a
          // value for, so it is skipped.
          discarded.add(key)
          continue
        }
        if (this.entryTypeMap.has(parentTagName) && !this.entryTypeMap.has(key)) {
          // A "#" child that a merged library file's copy of the partner adds to a partner tag an earlier schema
          // declared without one is part of that copy: the first copy is kept and they are not compared, as in
          // addEntry. A "#" child that a library adds as its own is rejected.
          const marked = [...valueAttributes.keys()].some((attribute) => attribute.name === 'inLibrary')
          if (!marked && SchemaEntryParser._isPartnerEntry(this.entryTypeMap.get(parentTagName))) {
            discarded.add(key)
            continue
          }
          IssueError.generateAndThrow('lazyPartneredSchemasShareTag', { tag: name.replace('-#', '/#') })
        }
        this.schemaTags.set(
          key,
          new SchemaValueTag(
            entryName,
            description,
            parentTag,
            booleanAttributes,
            valueAttributes,
            unitClasses,
            valueClasses,
          ),
        )
      } else {
        this.schemaTags.set(
          key,
          new SchemaTag(
            entryName,
            description,
            parentTag,
            booleanAttributes,
            valueAttributes,
            unitClasses,
            valueClasses,
          ),
        )
      }
    }
  }

  /**
   * Merge the per-schema tag map into the main tag map.
   * @private
   */
  mergeSchemaEntries() {
    for (const [shortTagName, newTag] of this.schemaTags) {
      this.addEntry(shortTagName, newTag)
    }
  }

  /**
   * Add a new tag while checking for duplicates.
   *
   * Override of {@link SchemaEntryParser.addEntry} to change the issue message.
   *
   * @param {string} shortTagName The short tag name.
   * @param {SchemaTag} newTag The new tag object to add.
   * @throws {IssueError} If a library redeclares a standard tag, or two schemas declare a tag incompatibly.
   */
  addEntry(shortTagName, newTag) {
    const lowercaseName = lc(shortTagName)
    if (this.entryTypeMap.has(lowercaseName)) {
      const existingTag = this.entryTypeMap.get(lowercaseName)
      if (!newTag.hasAttribute('inLibrary') && !existingTag.hasAttribute('inLibrary')) {
        // Both are the standard schema partner's tag, one of them a merged library file's copy of it: the first is
        // kept and they are not compared, since loading does not check that the copy is unchanged.
        return
      }
      if (newTag.hasAttribute('inLibrary') && !existingTag.hasAttribute('inLibrary')) {
        IssueError.generateAndThrow('lazyPartneredSchemaOverloadsStandardTag', { tag: newTag.name.replace('-#', '/#') })
      }
      if (!newTag.equivalent(existingTag)) {
        IssueError.generateAndThrow('lazyPartneredSchemasShareTag', { tag: newTag.name.replace('-#', '/#') })
      }
      SchemaEntryParser._addContributors(existingTag, newTag)
    } else {
      this.entryTypeMap.set(lowercaseName, newTag)
    }
  }
}

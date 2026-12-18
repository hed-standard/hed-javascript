/** This module holds the schema XML collection and the helpers for reading schema XML elements.
 * @module schema/xmlType
 */

/**
 * The parsed XML of every schema in one merge group (namespace), in parse order.
 *
 * The schemas are merged while they are parsed: every entry-type parser runs over the whole collection and writes
 * into one map, so the merged schema is built once and never copied.
 */
export class HedSchemaXMLCollection {
  /**
   * The XML data of the base schema: the first merged library, even when a standard schema is listed, else the listed
   * or loaded standard schema.
   * @type {Object}
   */
  baseSchema

  /**
   * The XML data of the partnered library schemas distributed in merged form (the base excluded).
   * @type {Object[]}
   */
  mergedSchemas

  /**
   * The XML data of the partnered library schemas distributed in unmerged form.
   * @type {Object[]}
   */
  unmergedSchemas

  /**
   * The version of the standard schema the group is built on ('' for an unpartnered library).
   * @type {string}
   */
  standardVersion

  /**
   * The XML data of the schemas in the order of the version specification, after the standard partner when the
   * loader added it. A name written with different capitalization in two schemas takes the spelling of the first of
   * them in this order (HED specification 3.1.2.4), whatever the parse order.
   * @type {Object[]}
   */
  listedSchemas

  /**
   * The XML data of the standard schema partner, which gives the spelling of the standard tags: the listed or loaded
   * standard schema, else the bundled partner of a merged library file, else undefined.
   * @type {Object|undefined}
   */
  standardSchema

  /**
   * Constructor.
   *
   * @param {Object} baseSchema The XML data of the base schema.
   * @param {string} [standardVersion] The standard schema version of the group.
   * @param {Object[]} [mergedSchemas] The XML data of the other merged schemas.
   * @param {Object[]} [unmergedSchemas] The XML data of the unmerged schemas.
   * @param {Object[]} [listedSchemas] The XML data of the schemas in the order of the version specification;
   *     defaults to the parse order.
   * @param {Object} [standardSchema] The XML data of the standard schema partner; defaults to the base schema when it
   *     is a standard schema.
   */
  constructor(baseSchema, standardVersion, mergedSchemas, unmergedSchemas, listedSchemas, standardSchema) {
    this.baseSchema = baseSchema
    this.standardVersion = standardVersion ?? ''
    this.mergedSchemas = mergedSchemas ?? []
    this.unmergedSchemas = unmergedSchemas ?? []
    this.listedSchemas = listedSchemas ?? [...this]
    this.standardSchema = standardSchema ?? (baseSchema?.HED?.$?.library === undefined ? baseSchema : undefined)
  }

  /**
   * Iterate over the XML data of the schemas: the base first, then the merged, then the unmerged schemas.
   *
   * @returns {Generator<Object>}
   */
  *[Symbol.iterator]() {
    yield this.baseSchema
    yield* this.mergedSchemas
    yield* this.unmergedSchemas
  }
}

/**
 * Extract the name of an XML element.
 *
 * @param {Object} element An XML element.
 * @returns {string} The name of the element.
 */
export function getElementName(element) {
  return element.name._
}

/**
 * Extract the description of an XML element.
 *
 * @param {Object} element An XML element.
 * @returns {string|undefined} The description of the element.
 */
export function getElementDescription(element) {
  return element.description?._
}

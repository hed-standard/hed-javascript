// Type definitions for hed-validator
// Project: https://github.com/hed-standard/hed-javascript
// Definitions by: GitHub Copilot

// BIDS exports
export class BidsDataset {
  /** Map of BIDS sidecar files that contain HED annotations */
  sidecarMap: Map<string, BidsSidecar>

  /** The HED schemas used to validate this dataset */
  hedSchemas: HedSchemas | null

  /** Factory method to create a BidsDataset */
  static create(
    rootOrFiles: string | object,
    fileAccessorClass: typeof BidsFileAccessor,
  ): Promise<[BidsDataset | null, BidsHedIssue[]]>

  /** Load and set the HED schemas for this dataset */
  setHedSchemas(): Promise<BidsHedIssue[]>

  /** Find and parse all JSON sidecar files in the dataset */
  setSidecars(): Promise<BidsHedIssue[]>

  /** Validate the dataset and return any issues */
  validate(): Promise<BidsHedIssue[]>
}

export class BidsJsonFile {
  /** The name of this file */
  name: string
  /** The Object representing this file data */
  file: object | null
  /** This file's JSON data */
  jsonData: Record<string, any>

  /** Constructor for a BIDS JSON file */
  constructor(name: string, file: object | null, jsonData: Record<string, any>)

  /** Validate this file against HED schemas */
  validate(schemas: HedSchemas | undefined): BidsHedIssue[]

  /** Whether this file has any HED data */
  get hasHedData(): boolean

  /** The validator class used to validate this file */
  get validatorClass(): any
}

export class BidsSidecar extends BidsJsonFile {
  /** The extracted keys for this sidecar */
  sidecarKeys: Map<string, any>
  /** The extracted HED data for this sidecar */
  hedData: Map<string, any>
  /** The parsed HED data for this sidecar */
  parsedHedData: Map<string, any>
  /** The mapping of column splice references */
  columnSpliceMapping: Map<string, Set<string>>
  /** The set of column splice references */
  columnSpliceReferences: Set<string>
  /** The object that manages definitions */
  definitions: DefinitionManager

  /** Constructor for BidsSidecar */
  constructor(
    name: string,
    file: object | null,
    sidecarData?: Record<string, any>,
    defManager?: DefinitionManager | null,
  )

  /** Whether this file has any HED data */
  get hasHedData(): boolean

  /** Parse this sidecar's HED strings within the sidecar structure */
  parseSidecarKeys(hedSchemas: HedSchemas, fullValidation?: boolean): [Issue[], Issue[]]

  /** Validate this file against HED schemas */
  validate(schemas: HedSchemas | undefined): BidsHedIssue[]

  /** The validator class used to validate this file */
  get validatorClass(): any
}

export class BidsTsvFile {
  /** The name of this file */
  name: string
  /** The Object representing this file data */
  file: object | null
  /** This file's parsed TSV data */
  parsedTsv: Map<string, string[]>
  /** The column names that appear more than once in the header (TABULAR_INVALID); empty for Map data */
  duplicateColumns: string[]
  /** The column names that begin or end with whitespace (TABULAR_INVALID), each once in header order */
  paddedColumns: string[]
  /** The 1-based positions of the blank column names (TABULAR_INVALID) */
  blankColumns: number[]
  /** The 1-based numbers of the empty lines other than the first (TABULAR_INVALID) */
  emptyLines: number[]
  /** The lines other than the first whose number of cells differs from the first line's (TABULAR_INVALID) */
  badCellCounts: { line: number; cells: number; expected: number }[]
  /** HED strings in the "HED" column of the TSV data */
  hedColumnHedStrings: string[]
  /** The pseudo-sidecar object representing the merged sidecar data */
  mergedSidecar: BidsSidecar

  /** Constructor for BidsTsvFile */
  constructor(
    name: string,
    file: object | null,
    tsvData: string | Map<string, string[]> | Record<string, any>,
    mergedDictionary?: Record<string, any>,
    defManager?: DefinitionManager | null,
  )

  /** Determine whether this file has any HED data */
  get hasHedData(): boolean

  /** Whether this TSV file is a timeline file */
  get isTimelineFile(): boolean

  /** Validate this file against HED schemas */
  validate(schemas: HedSchemas | undefined): BidsHedIssue[]

  /** The validator class used to validate this file */
  get validatorClass(): any
}

export class BidsHedIssue {
  /** The file object associated with this issue */
  file: object
  /** The underlying HED issue object */
  hedIssue: Issue
  /** The BIDS-compliant issue code */
  code: string
  /** The HED-specific issue code. */
  subCode: string
  /** The severity of the issue (e.g., 'error' or 'warning') */
  severity: 'error' | 'warning'
  /** The human-readable issue message */
  issueMessage: string
  /** The line number where the issue occurred */
  line: number | undefined
  /** The path to the file where the issue occurred */
  location: string | undefined

  constructor(hedIssue: Issue, file: object | null)

  /** Override of Object.prototype.toString: the issue message */
  toString(): string

  /**
   * Converts one or more HED issues into BIDS-compatible issues.
   */
  static fromHedIssues(
    hedIssues: Error | Issue[],
    file: object | null,
    extraParameters?: Record<string, any>,
  ): BidsHedIssue[]

  /**
   * Add parameters to the underlying HED issues of a list of BIDS issues (an existing parameter is kept) and
   * regenerate their messages.
   */
  static addIssueParameters(issues: BidsHedIssue[], parameters: Record<string, any>): void
}

export class BidsFileAccessor {
  /** BIDS filename suffixes used to organize the dataset's files */
  static readonly SUFFIXES: readonly string[]

  /** BIDS special directories */
  static readonly SPECIAL_DIRS: readonly string[]

  /** Map of relative file paths to file representations */
  fileMap: Map<string, object>

  /** Organized paths */
  organizedPaths: Map<string, Map<string, string[]>>

  /** Constructor for BidsFileAccessor; a subclass passes its HED schema builder */
  constructor(
    datasetRootDirectory: string,
    fileMap: Map<string, string>,
    schemaBuilder?: ((datasetDescription: BidsJsonFile) => Promise<HedSchemas | null>) | null,
  )

  /** Factory method to create a BidsFileAccessor */
  static create(rootOrFiles: string | object): Promise<BidsFileAccessor>

  /** Get file content */
  getFileContent(filePath: string): Promise<string | null>
}

export class BidsDirectoryAccessor extends BidsFileAccessor {
  /** Map of relative file paths to file representations */
  fileMap: Map<string, object>

  /** Organized paths */
  organizedPaths: Map<string, Map<string, string[]>>

  /** Constructor for BidsDirectoryAccessor */
  constructor(datasetRootDirectory: string, fileMap: Map<string, string>)

  /** Factory method to create a BidsDirectoryAccessor */
  static create(datasetRootDirectory: string): Promise<BidsDirectoryAccessor>

  /** Get file content from the filesystem */
  getFileContent(relativePath: string): Promise<string | null>
}

/**
 * BIDS file accessor for browser environments.
 *
 * Reads dataset files from browser `File` objects provided via a
 * `<input webkitdirectory>` or drag-and-drop upload.
 * Schema loading is performed via remote HTTPS fetching (no local file system access).
 */
export class BidsWebAccessor extends BidsFileAccessor {
  /** Map of relative file paths to browser File objects */
  fileMap: Map<string, File>

  /** Organized paths */
  organizedPaths: Map<string, Map<string, string[]>>

  /**
   * Factory method to create a BidsWebAccessor from a browser FileList.
   * @param fileInput Files from a `<input webkitdirectory>` or drag-and-drop upload.
   */
  static create(fileInput: FileList | File[]): Promise<BidsWebAccessor>

  /** Constructor for BidsWebAccessor */
  constructor(datasetRootDirectory: string, fileMap: Map<string, File>)

  /** Read a file's content via the browser File API */
  getFileContent(relativePath: string): Promise<string | null>
}

export function buildBidsSchemas(datasetDescription: BidsJsonFile): Promise<HedSchemas | null>

// Issues exports
export class IssueError extends Error {
  /** The associated HED issue */
  issue: Issue

  /**
   * @param issue The associated HED issue.
   * @param params Extra parameters forwarded to the Error constructor. Deprecated: hed-validator 5.0.0 takes only the issue.
   */
  protected constructor(issue: Issue, ...params: any[])

  /** Generate a new Issue and immediately throw it as an IssueError */
  static generateAndThrow(internalCode: string, parameters?: Record<string, any>): never

  /** Generate and throw an internal error */
  static generateAndThrowInternalError(message?: string): never

  /**
   * Generate and re-throw an error: `generateFn` maps an Error to an internal issue code and parameters; anything
   * that is not an Error becomes an internal error.
   */
  static generateAndRethrow(
    error: unknown,
    generateFn: (error: Error) => [string, Record<string, any>],
    illegalErrorTypeMessage?: string,
  ): never
}

export class Issue {
  /** The internal error code */
  internalCode: string
  /** The HED 3 error code */
  hedCode: string
  /** Issue severity level */
  level: 'error' | 'warning'
  /** The detailed error message, computed from the current parameters */
  readonly message: string
  /** The parameters, as strings. Setting them replaces all of them. */
  parameters: Record<string, string>
  /** The bounds of this issue within the parent string, if any */
  readonly bounds: [number, number] | undefined

  /**
   * @param parameters The error string parameters. Omitting them is deprecated; they are required from
   *   hed-validator 5.0.0.
   */
  constructor(internalCode: string, hedCode: string, level: 'error' | 'warning', parameters?: Record<string, any>)

  /** Override of Object.prototype.toString */
  toString(): string

  /** Determine whether this issue has a given parameter */
  hasParameter(name: string): boolean

  /** Add a parameter; an existing parameter is kept */
  addParameter(name: string, value: any): void

  /** Add parameters; existing parameters are kept */
  addParameters(parameters: Record<string, any>): void

  /**
   * (Re-)generate the issue message.
   * @deprecated The message is computed from the current parameters; this does nothing. Removed in
   *   hed-validator 5.0.0.
   */
  generateMessage(): void
}

// Parser exports
export class Definition {
  /** The name of the definition */
  name: string
  /** The parsed HED tag representing the definition */
  defTag: ParsedHedTag
  /** The parsed HED group representing the definition */
  defGroup: ParsedHedGroup
  /** Placeholder information */
  placeholder: string

  /** Evaluate the definition and return contents with any issues */
  evaluateDefinition(
    tag: ParsedHedTag,
    hedSchema: HedSchemas,
    placeholderAllowed: boolean,
  ): [string | null, Issue[], Issue[]]

  /** Check if this definition is equivalent to another */
  equivalent(other: Definition): boolean

  /** Create a definition from a HED string */
  static createDefinition(hedString: string, hedSchemas: HedSchemas): [Definition | null, Issue[], Issue[]]

  /** Factory method to create a Definition from a group */
  static createDefinitionFromGroup(definitionGroup: ParsedHedGroup): [Definition | null, Issue[], Issue[]]
}

export class DefinitionManager {
  /** Map of definitions */
  definitions: Map<string, Definition>

  constructor()

  /** Add a list of definitions to this manager */
  addDefinitions(defs: Definition[]): Issue[]

  /** Add a single definition to this manager */
  addDefinition(definition: Definition): Issue[]

  /** Check Def tags in a HED string for missing or incorrectly used definitions */
  validateDefs(hedString: ParsedHedString, hedSchemas: HedSchemas, placeholderAllowed: boolean): Issue[]

  /** Check Def-expand tags in a HED string for missing or incorrectly used definitions */
  validateDefExpands(hedString: ParsedHedString, hedSchemas: HedSchemas, placeholderAllowed: boolean): Issue[]
}

// Parsed HED types (used by Definition)
export interface TagSpec {
  /** The tag this spec represents */
  tag: string
  /** The schema prefix for this tag, if any */
  library: string
  /** Start position in the original string */
  start: number
  /** End position in the original string */
  end: number
  /** The blanks next to a slash of this tag, in string order; the tag converter decides which are errors */
  slashBlanks?: SlashBlank[]
}

/** A blank directly before or after a slash of a tag, recorded by the tokenizer */
export interface SlashBlank {
  /** The index of the slash in the tag string */
  slash: number
  /** The index of the blank in the HED string */
  index: number
  /** The HED string */
  string: string
  /** Which side of the slash the blank is on, as the issue message */
  msg: string
}

export interface ParsedHedSubstring {
  /** The original pre-parsed version of the HED tag */
  originalTag: string
  /** The bounds of the HED tag in the original HED string */
  originalBounds: number[]
  /** The normalized version of the object */
  normalized: string

  /** Format this substring nicely */
  format(long?: boolean): string
  /** Override of Object.prototype.toString */
  toString(): string
}

export interface ParsedHedColumnSplice extends ParsedHedSubstring {
  /** The original pre-parsed version of the column splice (from ParsedHedSubstring) */
  originalTag: string
  /** The normalized version of the column splice */
  normalized: string

  /** Format this column splice template nicely */
  format(long?: boolean): string
  /** Override of Object.prototype.toString */
  toString(): string
  /** Determine if this column splice is equivalent to another */
  equivalent(other: ParsedHedColumnSplice): boolean
}

export class ParsedHedTag {
  /** The original pre-parsed version of the HED tag (from ParsedHedSubstring) */
  originalTag: string
  /** The bounds of the HED tag in the original HED string (from ParsedHedSubstring) */
  originalBounds: number[]
  /** The formatted canonical version of the HED tag */
  formattedTag: string
  /** The canonical form of the HED tag */
  canonicalTag: string
  /** The HED schema this tag belongs to */
  schema: HedSchema
  /** The schema's representation of this tag */
  schemaTag: SchemaTag
  /**
   * The tag value
   * @deprecated Use {@link ParsedHedTag.value}.
   */
  _value: string
  /**
   * Split value for two-level tags
   * @deprecated Use {@link ParsedHedTag.splitValue}.
   */
  _splitValue?: string | null
  /** The normalized tag */
  readonly normalized: string
  /**
   * The remaining part of the tag after the portion actually in the schema
   * @deprecated Use {@link ParsedHedTag.remainder}.
   */
  _remainder: string
  /** The units if any */
  _units: string | null
  /** The tag value */
  readonly value: string
  /** The part of a two-part value after the name (Definition, Def, Def-expand), or null */
  readonly splitValue: string | null
  /** The remaining part of the tag after the portion actually in the schema */
  readonly remainder: string
  /** Whether this tag takes a value */
  readonly takesValue: boolean
  /** Whether this tag has any unit classes */
  readonly hasUnitClass: boolean
  /** @deprecated Use the hasUnitClass getter. Removed in hed-validator 5.0.0. */
  isUnitClass(): boolean
  /** The unit classes of this tag (empty if none) */
  readonly unitClasses: SchemaUnitClass[]
  /** The names of the deprecated unit and unit modifiers in this tag's value (empty if none) */
  readonly deprecatedUnitElements: string[]

  /** Constructor for ParsedHedTag */
  constructor(tagSpec: TagSpec, hedSchemas: HedSchemas)

  /** Format this tag nicely */
  format(long?: boolean): string
  /** Override of Object.prototype.toString */
  toString(): string

  /** Check if this tag has a specific attribute */
  hasAttribute(attribute: string): boolean

  /** Check if this tag is equivalent to another */
  equivalent(other: ParsedHedTag): boolean

  /** The value converted to the default unit of its unit class, or null if it cannot be converted */
  valueAsDefaultUnit(): number | null
}

export class ParsedHedGroup {
  /** The original pre-parsed version of the HED group (from ParsedHedSubstring) */
  originalTag: string
  /** The bounds of the HED group in the original HED string (from ParsedHedSubstring) */
  originalBounds: number[]
  /** The normalized group string */
  normalized: string
  /** The parsed HED tags, groups, or splices in the HED tag group at the top level */
  tags: (ParsedHedTag | ParsedHedGroup | ParsedHedColumnSplice)[]
  /** The top-level parsed HED tags in this string */
  topTags: ParsedHedTag[]
  /** The top-level parsed HED groups in this string */
  topGroups: ParsedHedGroup[]
  /** All the parsed HED tags in this string */
  allTags: ParsedHedTag[]
  /** Reserved HED group tags. This only covers top group tags in the group */
  reservedTags: Map<string, ParsedHedTag[]>
  /** The top-level child subgroups containing Def-expand tags */
  defExpandChildren: ParsedHedGroup[]
  /** The top-level Def tags */
  defTags: ParsedHedTag[]
  /** The top-level Def-expand tags */
  defExpandTags: ParsedHedTag[]
  /** The total number of top-level Def tags and top-level Def-expand groups */
  defCount: number
  /** The unique top-level tag requiring a Def or Def-expand group, if any */
  requiresDefTag: ParsedHedTag[] | null

  /** Constructor for ParsedHedGroup */
  constructor(parsedHedTags: any[], hedString: string, originalBounds: number[])

  /** Format this group nicely */
  format(long?: boolean): string
  /** Override of Object.prototype.toString */
  toString(): string
  /** Check if this group is equivalent to another */
  equivalent(other: ParsedHedGroup): boolean
  /** Generator that yields this group and its subgroups, or only those with the named tag at their top level */
  subParsedGroupIterator(tagName?: string | null): Generator<ParsedHedGroup>
  /** Generator that yields all column splices in this group and subgroups */
  columnSpliceIterator(): Generator<ParsedHedColumnSplice>
}

export class ParsedHedString {
  /** The original HED string */
  hedString: string
  /** The tag groups in the string (top-level) */
  tagGroups: ParsedHedGroup[]
  /** All the top-level tags in the string */
  topLevelTags: ParsedHedTag[]
  /** All the tags in the string at all levels */
  tags: ParsedHedTag[]
  /** All the column splices in the string at all levels */
  columnSplices: ParsedHedColumnSplice[]
  /** The tags in the top-level tag groups in the string, split into arrays */
  topLevelGroupTags: ParsedHedTag[]
  /** The top-level definition tag groups in the string */
  definitions: ParsedHedGroup[]
  /** The normalized string */
  normalized: string

  /** Constructor for ParsedHedString */
  constructor(hedString: string, parsedTags: (ParsedHedTag | ParsedHedGroup | ParsedHedColumnSplice)[])

  /** Format this HED string nicely */
  format(long?: boolean): string
  /** Override of Object.prototype.toString */
  toString(): string
}

// Schema types
/**
 * An imported HED schema (a namespace group under one prefix).
 *
 * The schema classes below are not exported by the package at runtime; they are the shapes of the objects that
 * buildSchemasFromVersion returns.
 */
export class HedSchema {
  /** The HED schema version */
  version: string
  /** The HED library schema name ('' for a standard schema) */
  library: string
  /** This schema's prefix in the active schema set */
  prefix: string
  /** The collection of schema entries */
  entries: SchemaEntries
  /** The standard HED schema version this schema is linked to */
  withStandard: string

  constructor(xmlData: object, entries: SchemaEntries, prefix?: string)
}

export class SchemaEntries {
  /** The schema's properties */
  properties: SchemaEntryManager<SchemaProperty>
  /** The schema's attributes */
  attributes: SchemaEntryManager<SchemaAttribute>
  /** The schema's value classes */
  valueClasses: SchemaEntryManager<SchemaValueClass>
  /** The schema's unit classes */
  unitClasses: SchemaEntryManager<SchemaUnitClass>
  /** The schema's unit modifiers */
  unitModifiers: SchemaEntryManager<SchemaUnitModifier>
  /** The schema's tags (keyed by lowercase short name; a value tag as "parent-#") */
  tags: SchemaEntryManager<SchemaTag>

  constructor(schemaParser: object)
}

export class SchemaEntryManager<T extends SchemaEntry> {
  /** The definitions managed by this entry manager */
  protected _definitions: Map<string, T>

  constructor(definitions: Map<string, T>, caseInsensitive?: boolean)

  /** A copy of the managed definition map */
  get definitions(): Map<string, T>
  [Symbol.iterator](): IterableIterator<[string, T]>
  keys(): IterableIterator<string>
  values(): IterableIterator<T>
  hasEntry(name: string): boolean
  getEntry(name: string): T
  getEntriesWithBooleanAttribute(booleanAttributeName: string): Map<string, T>
  filter(fn: (entry: [string, T]) => boolean): Map<string, T>
  get length(): number
}

export class SchemaEntry {
  constructor(name: string, description: string | undefined)

  /** The name of this schema entry */
  get name(): string
  /** The description of this schema entry */
  get description(): string | undefined

  /** Comparator to sort schema entries by their names */
  static sortByName(a: SchemaEntry, b: SchemaEntry): number

  hasBooleanAttribute(attributeName: string): boolean
  /** Whether another entry declares the same element (same name, description, and attributes, ignoring inLibrary and hedId) */
  equivalent(other: unknown): boolean
}

export class SchemaProperty extends SchemaEntry {}

export class SchemaAttribute extends SchemaEntry {
  constructor(name: string, description: string | undefined, properties: Set<SchemaProperty>, recursive: boolean)

  /** The properties named in this attribute's declaration (a name the schema does not define is an unregistered property) */
  get properties(): Set<SchemaProperty>
  /** Whether a tag passes this attribute to its descendants */
  get recursive(): boolean
}

export class SchemaEntryWithAttributes extends SchemaEntry {
  /** The set of boolean attributes this schema entry has */
  booleanAttributes: Set<SchemaAttribute>
  /** The collection of value attributes this schema entry has */
  valueAttributes: Map<SchemaAttribute, any>
  /** The set of boolean attribute names this schema entry has */
  booleanAttributeNames: Set<string>
  /** The collection of value attribute names this schema entry has */
  valueAttributeNames: Map<string, any>

  constructor(
    name: string,
    description: string | undefined,
    booleanAttributes: Set<SchemaAttribute>,
    valueAttributes: Map<SchemaAttribute, any>,
  )

  hasAttribute(attributeName: string): boolean
  hasBooleanAttribute(attributeName: string): boolean
  /** The value of a value attribute; throws an IssueError if it has more than one */
  getSingleAttributeValue(attributeName: string): any
  /** All values of a value attribute */
  getAttributeValues(attributeName: string): any[] | undefined
  /**
   * The value of a value attribute: a single value unwrapped unless alwaysReturnArray is true, several as an array.
   * @deprecated Use getSingleAttributeValue or getAttributeValues. Removed in hed-validator 5.0.0.
   */
  getAttributeValue(attributeName: string, alwaysReturnArray?: boolean): any
}

export class SchemaUnit extends SchemaEntryWithAttributes {
  constructor(
    name: string,
    description: string | undefined,
    booleanAttributes: Set<SchemaAttribute>,
    valueAttributes: Map<SchemaAttribute, any>,
    unitModifiers: SchemaEntryManager<SchemaUnitModifier>,
  )

  /**
   * Whether this unit has the unitPrefix attribute.
   * @deprecated The unitPrefix attribute is deprecated and has no effect on validation: a unit is always written
   *     after its value.
   */
  get isPrefixUnit(): boolean
  /** Whether this unit takes SI modifiers */
  get isSIUnit(): boolean
  /** Whether this unit is a symbol (no plural; symbol modifiers) */
  get isUnitSymbol(): boolean
  /** The listed forms of this unit: its name, plural, and modified forms */
  derivativeUnits(): Generator<string, void, void>
  /** Whether a unit string is a form of this unit (plural or SI-modified; one modifier per component of a compound unit) */
  validateUnit(value: string): boolean
  /** The factor converting a value in the given form of this unit to the unit class's default unit, or null if none */
  conversionFactor(value: string): number | null
  /** Whether a unit string is this unit written without an SI modifier (its name or, unless a symbol, its plural) */
  isUnmodifiedForm(value: string): boolean
  /** The SI modifiers a unit string uses, in written order (empty if none, or if the string is not a form of this unit) */
  modifiersUsed(value: string): SchemaUnitModifier[]
}

export class SchemaUnitClass extends SchemaEntryWithAttributes {
  constructor(
    name: string,
    description: string | undefined,
    booleanAttributes: Set<SchemaAttribute>,
    valueAttributes: Map<SchemaAttribute, any>,
    units: Map<string, SchemaUnit>,
  )

  /** The units in this class, by name */
  get units(): Map<string, SchemaUnit>
  /** The default unit of this unit class (a derived defaultUnits value such as mA resolves to its base unit) */
  get defaultUnit(): SchemaUnit | undefined
  /** Whether any unit of this class has a conversionFactor (none of the timeUnits of HED 8.0.0 does) */
  get hasConversionFactors(): boolean

  /** Split a value into [unit, unit string, value string]; unit is null when no unit of this class matches */
  extractUnit(value: string, listedOnly?: boolean): [SchemaUnit | null, string | null, string]
}

export class SchemaUnitModifier extends SchemaEntryWithAttributes {}

export class SchemaValueClass extends SchemaEntryWithAttributes {
  /** The character_sets.json names that define this class's characters; empty for no constraint */
  allowedNames: string[]

  constructor(
    name: string,
    description: string | undefined,
    booleanAttributes: Set<SchemaAttribute>,
    valueAttributes: Map<SchemaAttribute, any>,
    allowedNames?: string[],
  )

  /** Whether a value is valid for this class */
  validateValue(value: string): boolean
  /** Why a value fails this class: null if valid, the whole-value rule, or the rejected characters ([index, character]) */
  valueProblem(value: string): { rule: true } | { characters: Array<[number, string]> } | null
}

export class SchemaTag extends SchemaEntryWithAttributes {
  constructor(
    name: string,
    description: string | undefined,
    parentTag: SchemaTag | undefined,
    booleanAttributes: Set<SchemaAttribute>,
    valueAttributes: Map<SchemaAttribute, any>,
    unitClasses: SchemaUnitClass[],
    valueClasses: SchemaValueClass[],
  )

  /** The parent tag of this tag */
  get parent(): SchemaTag | undefined
  /** This tag's ancestors, nearest first */
  get ancestors(): SchemaTag[]
  /** The value-taking child of this tag */
  get valueTag(): SchemaValueTag | undefined
  /** This tag's unit classes (an entry is undefined for a class the schema does not define) */
  get unitClasses(): SchemaUnitClass[]
  /** Whether this tag has any unit classes */
  get hasUnitClasses(): boolean
  /** This tag's value classes */
  get valueClasses(): SchemaValueClass[]
  /** This tag's long name (its ancestors' names and its own, joined by "/") */
  get longName(): string
  /** This tag's short name extended by an extension */
  extend(extension: string): string
  /** This tag's long name extended by an extension */
  longExtend(extension: string): string
}

export class SchemaValueTag extends SchemaTag {}

/**
 * The collection of active HED schemas.
 */
export class HedSchemas {
  /** The imported HED schemas, by prefix ('' for the schema with no prefix) */
  schemas: Map<string, HedSchema>

  constructor(schemas: HedSchema | Map<string, HedSchema>)

  /** Get schema by prefix */
  getSchema(name?: string): HedSchema

  /** The base schema, i.e. the schema with no prefix, if one is defined. */
  get baseSchema(): HedSchema
}

/** @deprecated Use {@link HedSchema}. A type alias only; kept through 4.x, absent from hed-validator 5.0.0. */
export type Schema = HedSchema

/** @deprecated Use {@link HedSchemas}. A type alias only; kept through 4.x, absent from hed-validator 5.0.0. */
export type Schemas = HedSchemas

// BIDS utilities
/**
 * Parse a TSV file contents into a column map.
 *
 * @param contents The raw text of a TSV file.
 * @returns A Map from column name to array of cell values. A repeated column name keeps only its first column.
 */
export function parseTSV(contents: string): Map<string, string[]>

/**
 * Find the column names that appear more than once in the header of TSV contents (TABULAR_INVALID).
 *
 * Names are compared exactly as written; padded and blank names are not counted, since they are reported as such.
 *
 * @param contents The raw text of a TSV file.
 * @returns Each repeated name once; empty when every name is unique.
 */
export function findDuplicateHeaders(contents: string): string[]

// Schema exports
export function getLocalSchemaVersions(): string[]

export function buildSchemasFromVersion(version: string): Promise<HedSchemas>

// Parser exports
/**
 * Parse a HED string.
 *
 * @param hedString A (possibly already parsed) HED string.
 * @param hedSchemas The collection of HED schemas.
 * @param definitionsAllowed True if definitions are allowed.
 * @param placeholdersAllowed True if placeholders are allowed.
 * @param fullValidation True if full validation is required.
 * @returns The parsed HED string and any issues found.
 */
export function parseHedString(
  hedString: string | ParsedHedString,
  hedSchemas: HedSchemas,
  definitionsAllowed: boolean,
  placeholdersAllowed: boolean,
  fullValidation: boolean,
): [ParsedHedString, Issue[], Issue[]]

/**
 * Parse a HED string in a standalone context.
 *
 * @param hedString A (possibly already parsed) HED string.
 * @param hedSchemas The collection of HED schemas.
 * @param defManager The definition manager to use for parsing definitions.
 * @returns The parsed HED string and any issues found.
 */
export function parseStandaloneString(
  hedString: string | ParsedHedString,
  hedSchemas: HedSchemas,
  defManager?: DefinitionManager | null,
): [ParsedHedString, Issue[], Issue[]]

/**
 * Parse a list of HED strings.
 *
 * @param hedStrings A list of HED strings.
 * @param hedSchemas The collection of HED schemas.
 * @param definitionsAllowed True if definitions are allowed
 * @param placeholdersAllowed True if placeholders are allowed
 * @param fullValidation True if full validation is required.
 * @returns The parsed HED strings and any issues found. The list is null if any string could not be parsed.
 */
export function parseHedStrings(
  hedStrings: (string | ParsedHedString)[],
  hedSchemas: HedSchemas,
  definitionsAllowed: boolean,
  placeholdersAllowed: boolean,
  fullValidation: boolean,
): [ParsedHedString[] | null, Issue[], Issue[]]

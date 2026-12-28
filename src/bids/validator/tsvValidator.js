/** This module holds the tsv validator class.
 * @module bids/validator/tsvValidator
 */
import { BidsHedIssue } from '../types/issues'
import { isMissingTsvValue } from '../tsvParser'
import { isPaddedName } from '../../utils/string'
import { BidsTsvElement, BidsTsvRow } from '../types/tsv'
import { BidsValidator } from './validator'
import { parseHedString, parseStandaloneString } from '../../parser/parser'
import ParsedHedString from '../../parser/parsedHedString'
import ParsedHedGroup from '../../parser/parsedHedGroup'
import { generateIssue } from '../../issues/issues'
import { ReservedChecker } from '../../parser/reservedChecker'
import { getTagListString, replaceColumnReferences, replacePlaceholders } from '../../parser/parseUtils'
import { EventManager, onsetValue } from '../../parser/eventManager'

/**
 * Two onsets that differ by no more than this many seconds are the same time when rows are joined into event
 * markers (the value hed-python uses).
 * @type {number}
 */
const ONSET_TOLERANCE = 1e-9

/**
 * A piece of an event marker: the part of a row's annotation that is validated at one time.
 *
 * @typedef {Object} MarkerPiece
 * @property {number} time - The time, in seconds, at which the piece is validated.
 * @property {BidsTsvElement} element - The row that supplied the piece.
 * @property {string} text - The annotation of the piece.
 */

/**
 * Add the issues found on one or more TSV lines to lists of errors and warnings.
 *
 * @param {{errors: BidsHedIssue[], warnings: BidsHedIssue[]}} target The lists of errors and warnings to add to.
 * @param {Issue[]} errorIssues The HED errors found.
 * @param {Issue[]} warningIssues The HED warnings found.
 * @param {Object} file The Object representing the TSV file.
 * @param {number|string} tsvLine The TSV line number, or a comma-separated list of line numbers.
 */
const addTsvLineIssues = function (target, errorIssues, warningIssues, file, tsvLine) {
  target.errors.push(...BidsHedIssue.fromHedIssues(errorIssues, file, { tsvLine }))
  target.warnings.push(...BidsHedIssue.fromHedIssues(warningIssues, file, { tsvLine }))
}

/**
 * Validator for HED data in BIDS TSV files.
 */
export class BidsHedTsvValidator extends BidsValidator {
  /**
   * The BIDS TSV file being validated.
   * @type {BidsTsvFile}
   */
  tsvFile

  /**
   * The singleton instance of the checker for reserved requirements.
   * @type {ReservedChecker}
   */
  reserved

  /**
   * Constructor.
   *
   * @param {BidsTsvFile} tsvFile - The BIDS TSV file being validated.
   * @param {HedSchemas} hedSchemas - The HED schemas used to validate the tsv file.
   */
  constructor(tsvFile, hedSchemas) {
    super(hedSchemas)
    this.tsvFile = tsvFile
    this.reserved = ReservedChecker.getInstance()
  }

  /**
   * Validate a BIDS TSV file. This method returns the complete issue list for convenience.
   */
  validate() {
    // A padded, blank or repeated column name makes the rows unassemblable: report it and stop.
    const headerIssues = [
      ...this.tsvFile.paddedColumns.map((column) =>
        generateIssue('paddedTsvColumn', { column: JSON.stringify(column) }),
      ),
      ...this.tsvFile.blankColumns.map((position) => generateIssue('blankTsvColumn', { position })),
      ...this.tsvFile.duplicateColumns.map((column) => generateIssue('duplicateTsvColumn', { column })),
    ]
    if (headerIssues.length > 0) {
      for (const issue of headerIssues) {
        this.errors.push(BidsHedIssue.fromHedIssue(issue, this.tsvFile.file))
      }
      return
    }

    // An empty line or a wrong cell count: report every offending line and do not validate the rows.
    const rowIssues = [
      ...this.tsvFile.emptyLines.map((line) => ({ line, issue: generateIssue('emptyTsvLine', { line }) })),
      ...this.tsvFile.badCellCounts.map(({ line, cells, expected }) => ({
        line,
        issue: generateIssue('tsvCellCount', { line, cells, expected }),
      })),
    ].sort((a, b) => a.line - b.line)
    if (rowIssues.length > 0) {
      for (const { line, issue } of rowIssues) {
        this.errors.push(BidsHedIssue.fromHedIssue(issue, this.tsvFile.file, { tsvLine: line }))
      }
      return
    }

    // Rows out of time order are valid but give one warning for the table.
    this._checkOnsetOrder()

    // Validate the BIDS sidecar if it exists and return if there are errors
    if (this.tsvFile.mergedSidecar) {
      const issues = this.tsvFile.mergedSidecar.validate(this.hedSchemas)
      const splitErrors = BidsHedIssue.splitErrors(issues)
      this.errors.push(...(splitErrors.get('error') ?? []))
      this.warnings.push(...(splitErrors.get('warning') ?? []))
      if (this.errors.length > 0) {
        return
      }
      // Only the table gives every column name; the sidecar check knows only the columns that curly braces reference.
      this._validateDefinitionColumns()
      if (this.errors.length > 0) {
        return
      }
    }

    // A padded value in a column with HED annotations is reported before any value is checked or assembled.
    this._validatePaddedValues()
    if (this.errors.length > 0) {
      return
    }

    // Valid the HED column by itself.
    this._validateHedColumn()
    this._validateSplicedValueColumns()
    if (this.errors.length > 0) {
      return
    }
    // Now assemble the events and do a full validation.
    const bidsHedTsvParser = new BidsHedTsvParser(this.tsvFile, this.hedSchemas)
    const [bidsEvents, errorIssues, warningIssues] = bidsHedTsvParser.parse()
    this.errors.push(...errorIssues)
    this.warnings.push(...warningIssues)
    if (this.errors.length > 0) {
      return
    }
    this._validateDataset(bidsEvents)
    if (this.errors.length === 0 && this.tsvFile.mergedSidecar?.hasHedData) {
      this._checkMissingSpliceColumnWarnings()
      this._checkMissingValueWarnings()
    }
  }

  /**
   * Report once for the table if the rows of a timeline table are not in time order.
   *
   * A row is out of order when its onset is earlier, by more than ONSET_TOLERANCE, than an onset above it. Rows
   * whose onset is not a number (`n/a`, empty, or other text) have no time and are skipped
   * (ONSETS_UNORDERED).
   *
   * @private
   */
  _checkOnsetOrder() {
    const onsets = this.tsvFile.parsedTsv.get('onset')
    if (onsets === undefined) {
      return
    }
    let latest = -Infinity
    for (const [index, cell] of onsets.entries()) {
      const onset = onsetValue(cell)
      if (!Number.isFinite(onset)) {
        continue
      }
      if (onset < latest - ONSET_TOLERANCE) {
        this.warnings.push(
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: cell, tsvLine: index + 2 }),
            this.tsvFile.file,
            { tsvLine: index + 2 },
          ),
        )
        return
      }
      latest = Math.max(latest, onset)
    }
  }

  /**
   * Report each definition in a sidecar entry whose key is a column of this table.
   *
   * An entry whose top-level key is a column name is a categorical or value entry, so a definition in it is
   * DEFINITION_INVALID whether or not a row uses its annotation. Definitions belong in a
   * dummy entry, whose key is not a column name. The sidecar alone fails only if curly braces reference the entry.
   *
   * @private
   */
  _validateDefinitionColumns() {
    for (const [columnName, sidecarKey] of this.tsvFile.mergedSidecar.sidecarKeys) {
      if (!sidecarKey.hasDefinitions || !this.tsvFile.parsedTsv.has(columnName)) {
        continue
      }
      const parsedStrings = sidecarKey.isValueKey
        ? [sidecarKey.parsedValueString]
        : [...(sidecarKey.parsedCategoryMap?.values() ?? [])]
      for (const parsedString of parsedStrings) {
        for (const group of parsedString?.definitions ?? []) {
          this.errors.push(
            BidsHedIssue.fromHedIssue(
              generateIssue('definitionInColumnEntry', {
                definition: getTagListString(group.definitionTags),
                sidecarKey: columnName,
              }),
              this.tsvFile.file,
            ),
          )
        }
      }
    }
  }

  /**
   * Warn for each column referenced in curly braces in the sidecar that this file does not have (SIDECAR_KEY_MISSING).
   * @private
   */
  _checkMissingSpliceColumnWarnings() {
    for (const columnName of this.tsvFile.mergedSidecar.columnSpliceReferences) {
      if (this.tsvFile.parsedTsv.has(columnName)) {
        continue
      }
      const filePath = this.tsvFile.file?.path
      const issue =
        columnName === 'HED'
          ? generateIssue('hedUsedAsSpliceButNoTsvHed', { filePath })
          : generateIssue('sidecarSpliceColumnMissing', { column: columnName, filePath })
      this.warnings.push(BidsHedIssue.fromHedIssue(issue, this.tsvFile.file))
    }
  }

  /**
   * Check for categorical column value in tsv but not in sidecar.
   * @private
   */
  _checkMissingValueWarnings() {
    for (const columnName of this.tsvFile.parsedTsv.keys()) {
      const sidecarColumn = this.tsvFile.mergedSidecar?.sidecarKeys.get(columnName)
      if (!sidecarColumn || sidecarColumn.isValueKey) {
        continue
      }
      const toRemove = new Set(['', 'n/a', null, undefined])
      const tsvColumnValues = new Set(this.tsvFile.parsedTsv.get(columnName))
      const cleanedValues = new Set([...tsvColumnValues].filter((value) => !toRemove.has(value)))
      const missingValues = [...cleanedValues].filter((value) => !sidecarColumn.categoryMap.has(value))
      if (missingValues.length > 0) {
        const values = '[' + missingValues.join(', ') + ']'
        this.warnings.push(
          BidsHedIssue.fromHedIssue(
            generateIssue('sidecarKeyMissing', {
              sidecarKey: columnName,
              values: values,
              filePath: this.tsvFile.file?.path,
            }),
            this.tsvFile.file,
          ),
        )
      }
    }
  }

  /**
   * Report the values with leading or trailing whitespace in the columns that the sidecar annotates with HED.
   *
   * Values are used exactly as written, so a padded value would match no categorical key or
   * be substituted with its whitespace; it is TABULAR_INVALID. Each distinct padded value
   * of a column is reported once, at its first line. The HED column and columns without HED annotations are not
   * checked; `''` and `n/a` are missing values, while a blanks-only value and `n/a ` are padded.
   *
   * @private
   */
  _validatePaddedValues() {
    const sidecar = this.tsvFile.mergedSidecar
    if (!sidecar?.hasHedData) {
      return
    }
    for (const columnName of sidecar.hedData.keys()) {
      const columnValues = this.tsvFile.parsedTsv.get(columnName)
      if (columnValues === undefined) {
        continue
      }
      const reported = new Set()
      columnValues.forEach((columnValue, rowIndexMinusTwo) => {
        if (typeof columnValue !== 'string' || reported.has(columnValue) || !isPaddedName(columnValue)) {
          return
        }
        reported.add(columnValue)
        this.errors.push(
          BidsHedIssue.fromHedIssue(
            generateIssue('paddedTsvValue', { column: columnName, value: JSON.stringify(columnValue) }),
            this.tsvFile.file,
            { tsvLine: rowIndexMinusTwo + 2 },
          ),
        )
      })
    }
  }

  /**
   * Validate this TSV file's HED column.
   *
   * @private
   */
  _validateHedColumn() {
    if (this.tsvFile.hedColumnHedStrings.length > 0) {
      this.tsvFile.hedColumnHedStrings.flatMap((hedString, rowIndexMinusTwo) =>
        this._validateHedColumnString(hedString, rowIndexMinusTwo + 2),
      )
    }
  }

  /**
   * Validate a string in this TSV file's HED column.
   *
   * @param {string} hedString - The string to be validated.
   * @param {number} rowIndex - The index of this row in the TSV file.
   * @private
   */
  _validateHedColumnString(hedString, rowIndex) {
    if (!hedString) {
      return
    }
    const [, errorIssues, warningIssues] = parseStandaloneString(
      hedString,
      this.hedSchemas,
      this.tsvFile.mergedSidecar.definitions,
    )

    addTsvLineIssues(this, errorIssues, warningIssues, this.tsvFile.file, rowIndex)
  }

  /**
   * Validate the values of value columns that curly braces reference.
   *
   * A referenced column is spliced into other columns' strings rather than assembled on its own, so in a row
   * whose selected template does not substitute it, its value would otherwise never be checked. Each distinct
   * value is substituted into the column's sidecar string and checked at the tag level (no group rules), as a
   * sidecar's own placeholder string is checked. A value that reaches a `Def` tag is also checked against the
   * definition's contents.
   *
   * @private
   */
  _validateSplicedValueColumns() {
    const sidecar = this.tsvFile.mergedSidecar
    if (!sidecar?.hasHedData || sidecar.columnSpliceReferences.size === 0) {
      return
    }
    for (const columnName of sidecar.columnSpliceReferences) {
      const columnData = sidecar.parsedHedData.get(columnName)
      if (!(columnData instanceof ParsedHedString) || !this.tsvFile.parsedTsv.has(columnName)) {
        continue
      }
      const checkedValues = new Set()
      this.tsvFile.parsedTsv.get(columnName).forEach((columnValue, rowIndexMinusTwo) => {
        if (BidsHedTsvParser.nullSet.has(columnValue) || checkedValues.has(columnValue)) {
          return
        }
        checkedValues.add(columnValue)
        // Every # is replaced: a valid entry has a second one only in a Def-expand group, for the same value.
        const columnString = replacePlaceholders(columnData.hedString, columnValue)
        const [parsedString, errorIssues, warningIssues] = parseHedString(
          columnString,
          this.hedSchemas,
          false,
          false,
          false,
        )
        if (parsedString !== null) {
          const defIssues = sidecar.definitions.validateDefs(parsedString, this.hedSchemas, false)
          errorIssues.push(...defIssues.filter((issue) => issue.level === 'error'))
          warningIssues.push(...defIssues.filter((issue) => issue.level === 'warning'))
        }
        addTsvLineIssues(this, errorIssues, warningIssues, this.tsvFile.file, rowIndexMinusTwo + 2)
      })
    }
  }

  /**
   * Validate the HED data in a combined event TSV file/sidecar BIDS data collection.
   *
   * @param {BidsTsvElement[]} elements The elements representing the tsv file.
   * @private
   */
  _validateDataset(elements) {
    // Final top-tag detection cannot be done until the strings are fully assembled and finalized.
    this._checkNoTopTags(elements)
    if (this.errors.length > 0) {
      return
    }
    // Temporal files have to check Onset, Inset, Offset consistency.
    if (this.tsvFile.isTimelineFile) {
      this._validateTemporal(elements)
    } else {
      // Non-temporal files cannot have temporal tags.
      this._checkNoTime(elements)
    }
  }

  /**
   * Check the temporal relationships among events.
   *
   * @param {BidsTsvElement[]} elements - The elements representing the tsv file.
   * @private
   */
  _validateTemporal(elements) {
    // Delay and Duration values must be convertible to seconds to be placed on the timeline.
    this._checkTimeConversions(elements)
    if (this.errors.length > 0) {
      return
    }
    // Check basic temporal conflicts such as Offset before Onset, or temporal tags with same def at same time.
    const eventManager = new EventManager()
    const [eventList, temporalIssues] = eventManager.parseEvents(elements)
    if (temporalIssues.length > 0) {
      this.errors.push(...temporalIssues)
      return
    }
    // There still may be non-temporal duplicates when multiple rows with the same onset.
    this._checkDuplicatesAcrossRows(elements)
    if (this.errors.length === 0) {
      this.errors.push(...eventManager.validate(eventList))
    }
  }

  /**
   * Report Delay and Duration tags whose value cannot be converted to the default unit of their unit class.
   *
   * In a timeline file a Delay is added to the row's onset and a Duration gives the end time of its group, so
   * both must convert to seconds. A valid unit that has no conversionFactor (month and year in HED 8.4.0)
   * cannot be placed on the timeline (TEMPORAL_TAG_ERROR). A non-numeric value or an
   * invalid unit is a VALUE_INVALID or UNITS_INVALID error when the string is parsed, before this check runs.
   * Non-timeline files never reach this check: Duration may use any valid unit there.
   *
   * @param {BidsTsvElement[]} elements - The elements representing the tsv file.
   * @private
   */
  _checkTimeConversions(elements) {
    const timeTags = new Set(['Delay', 'Duration'])
    for (const element of elements) {
      const tags = element.parsedHedString?.tags ?? []
      for (const tag of tags) {
        if (timeTags.has(tag.schemaTag.name) && tag.valueAsDefaultUnit() === null) {
          this.errors.push(
            BidsHedIssue.fromHedIssue(
              generateIssue('temporalTagNoConversion', { tag: tag.toString(), string: element.hedString }),
              element.file,
              { tsvLine: element.tsvLine },
            ),
          )
        }
      }
    }
  }

  /**
   * Check for repeated expressions in the event markers of a timeline file.
   *
   * An event marker is the annotation of all rows at one time. A group that contains
   * Delay is validated as though it were in a row at its row's time plus the delay: it is moved to that
   * time, as its group without the Delay tag, and joins the rows there, or the other groups delayed to that time.
   * A single row's own annotation is checked when its ParsedHedString is constructed, so a marker made of one piece
   * is not checked again. An issue names the lines of all rows that supplied the marker's pieces, including the
   * rows that hold the Delay groups.
   *
   * @param {BidsTsvElement[]} elements - The elements representing the tsv file.
   * @private
   */
  _checkDuplicatesAcrossRows(elements) {
    for (const marker of this._getEventMarkers(this._getMarkerPieces(elements))) {
      if (marker.length === 1) {
        continue
      }
      // Assemble the pieces of the marker into a single string. Use the parse duplicate detection.
      const markerString = marker.map((piece) => piece.text).join(',')
      const [, errorIssues, warningIssues] = parseHedString(markerString, this.hedSchemas, false, false, true)
      // The pieces of a marker are in file order, so their distinct rows are too.
      const markerElements = [...new Set(marker.map((piece) => piece.element))]
      const tsvLines = BidsTsvElement.getTsvLines(markerElements)
      addTsvLineIssues(this, errorIssues, warningIssues, this.tsvFile.file, tsvLines)
    }
  }

  /**
   * Split the rows of a timeline file into the pieces of their event markers.
   *
   * Each top-level group holding Delay is a piece at the row's onset plus the delay: the
   * inner group of a group whose only top tag is Delay, or the group without its Delay tag when Delay accompanies
   * Onset, Offset, Inset or Duration. Any other group holding Delay stays in its row as written. The rest of the
   * row is one piece at the row's onset; a row without a moved group keeps its annotation as written. A row whose
   * onset is not a number (`n/a`) has no pieces.
   *
   * @param {BidsTsvElement[]} elements - The elements representing the tsv file.
   * @returns {MarkerPiece[]} - The pieces, in file order.
   * @private
   */
  _getMarkerPieces(elements) {
    const pieces = []
    for (const element of elements) {
      const onset = onsetValue(element.onset)
      if (!element.hedString || !Number.isFinite(onset)) {
        continue
      }
      const delayed = []
      const rest = []
      for (const item of element.parsedHedString?.parseTree ?? []) {
        const piece = item instanceof ParsedHedGroup ? this._getDelayedPiece(item, onset, element) : null
        if (piece === null) {
          rest.push(item)
        } else {
          delayed.push(piece)
        }
      }
      if (delayed.length === 0) {
        pieces.push({ time: onset, element, text: element.hedString })
        continue
      }
      if (rest.length > 0) {
        pieces.push({ time: onset, element, text: rest.map((item) => item.toString()).join(', ') })
      }
      pieces.push(...delayed)
    }
    return pieces
  }

  /**
   * Return the piece that a top-level group holding Delay places at its delayed time.
   *
   * @param {ParsedHedGroup} group - A top-level group of a row.
   * @param {number} onset - The onset of the group's row.
   * @param {BidsTsvElement} element - The group's row.
   * @returns {MarkerPiece|null} - The piece, or null if the group does not move (see
   *     {@link ReservedChecker.getDelayedContent}) or its delay does not convert to seconds.
   * @private
   */
  _getDelayedPiece(group, onset, element) {
    const content = ReservedChecker.getDelayedContent(group)
    if (content === null || content.delay === null) {
      return null
    }
    return { time: onset + content.delay, element, text: content.text }
  }

  /**
   * Join the pieces that form one event marker.
   *
   * Pieces whose times are equal as numbers form one event marker, so `1.0` and `1.00` are
   * joined. As in hed-python, the pieces are sorted by time and a piece joins the current marker while its time is
   * within ONSET_TOLERANCE of the marker's first time. Each marker keeps its pieces in file order.
   *
   * @param {MarkerPiece[]} pieces - The pieces, in file order.
   * @returns {MarkerPiece[][]} - The event markers, each a list of pieces in file order.
   * @private
   */
  _getEventMarkers(pieces) {
    const sorted = pieces
      .map((piece, order) => ({ piece, order }))
      .sort((a, b) => a.piece.time - b.piece.time || a.order - b.order)
    const markers = []
    for (const entry of sorted) {
      const marker = markers.at(-1)
      if (marker !== undefined && Math.abs(entry.piece.time - marker[0].piece.time) <= ONSET_TOLERANCE) {
        marker.push(entry)
      } else {
        markers.push([entry])
      }
    }
    return markers.map((marker) => marker.sort((a, b) => a.order - b.order).map(({ piece }) => piece))
  }

  /**
   * Top group tag requirements may not be satisfied until all splices have been done.
   *
   * @param {BidsTsvElement[]} elements - The elements to be checked.
   * @private
   */
  _checkNoTopTags(elements) {
    for (const element of elements) {
      const topTags = element.parsedHedString ? element.parsedHedString.topLevelTags : []
      const badTags = topTags.filter((tag) => ReservedChecker.hasTopLevelTagGroupAttribute(tag))
      if (badTags.length > 0) {
        this.errors.push(
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTag', { tag: getTagListString(badTags), string: element.hedString }),
            element.file,
            { tsvLine: element.tsvLine },
          ),
        )
      }
    }
  }

  /**
   * Verify that this non-temporal file does not contain any timeline-only tags.
   *
   * A tag whose reserved-tag row has requiresTimeline is valid only in a table with an onset column.
   * The issue carries the ERROR_CODE of the tag's row: TAG_GROUP_ERROR for Event-context,
   * TEMPORAL_TAG_ERROR for the temporal tags. A row holding tags of both
   * kinds gets both issues.
   *
   * @param {BidsTsvElement[]} elements - The elements representing a tsv file (with HED string parsed).
   */
  _checkNoTime(elements) {
    for (const element of elements) {
      const timelineTags = (element.parsedHedString?.tags ?? []).filter((tag) =>
        this.reserved.timelineTags.has(tag.schemaTag.name),
      )
      const errorCodes = new Set(
        timelineTags.map((tag) => ReservedChecker.reservedMap.get(tag.schemaTag.name)?.ERROR_CODE),
      )
      const parameters = { string: element.hedString, tsvLine: element.tsvLine }
      if (errorCodes.has('TAG_GROUP_ERROR')) {
        this.errors.push(
          BidsHedIssue.fromHedIssue(generateIssue('reservedTagInNonTemporalContext', parameters), this.tsvFile.file),
        )
      }
      if ([...errorCodes].some((code) => code !== 'TAG_GROUP_ERROR')) {
        this.errors.push(
          BidsHedIssue.fromHedIssue(generateIssue('temporalTagInNonTemporalContext', parameters), this.tsvFile.file),
        )
      }
    }
  }
}

/**
 * Class that performs basic parsing and splicing.
 */
export class BidsHedTsvParser {
  static nullSet = new Set([null, undefined, '', 'n/a'])

  /**
   * The BIDS TSV file being parsed.
   * @type {BidsTsvFile}
   */
  tsvFile

  /**
   * The HED schema collection being parsed against.
   * @type {HedSchemas}
   */
  hedSchemas

  /**
   * Constructor.
   *
   * @param {BidsTsvFile} tsvFile The BIDS TSV file being parsed.
   * @param {HedSchemas} hedSchemas The HED schema collection being parsed against.
   */
  constructor(tsvFile, hedSchemas) {
    this.tsvFile = tsvFile
    this.hedSchemas = hedSchemas
  }

  /**
   * Combine the BIDS sidecar HED data into a BIDS TSV file's HED data.
   *
   * @returns {Array} - Returns a two-element array [BidsTsvElement[], BidsHedIssue[], BidsHedIssue[]].
   */
  parse() {
    const tsvHedRows = this._generateHedRows()
    const tsvElements = this._parseHedRows(tsvHedRows)
    const [errors, warnings] = this._parseElementStrings(tsvElements)
    return [tsvElements, errors, warnings]
  }

  /**
   * Parse element HED strings.
   *
   * The `Def` tags of each assembled string are evaluated against the sidecar's definitions, so a value that a
   * value column substitutes into `Def/Name/#` is checked against the definition's contents.
   *
   * @param {BidsTsvElement[]} elements - The objects representing tsv rows with their parsed HEd strings.
   * @returns {Array} -  [BidsHedIssue[], BidsHedIssue[]] The errors and warnings resulting in creating the parsed HED strings.
   */
  _parseElementStrings(elements) {
    if (elements.length === 0) {
      return [[], []]
    }

    // Add the parsed HED strings to the elements and quite if there are serious errors
    const errors = []
    const warnings = []
    for (const element of elements) {
      const [parsedHedString, errorIssues, warningIssues] = parseHedString(
        element.hedString,
        this.hedSchemas,
        false,
        false,
        true,
      )
      if (parsedHedString !== null) {
        const defIssues = this.tsvFile.mergedSidecar.definitions.validateDefs(parsedHedString, this.hedSchemas, false)
        errorIssues.push(...defIssues.filter((issue) => issue.level === 'error'))
        warningIssues.push(...defIssues.filter((issue) => issue.level === 'warning'))
      }
      element.parsedHedString = parsedHedString
      addTsvLineIssues({ errors, warnings }, errorIssues, warningIssues, this.tsvFile.file, element.tsvLine)
    }
    return [errors, warnings]
  }

  /**
   * Generate a list of rows with column-to-value mappings.
   *
   * @returns {Array} A list of single-row column-to-value mappings.
   * @private
   */
  _generateHedRows() {
    const tsvHedColumns = Array.from(this.tsvFile.parsedTsv.entries()).filter(
      ([header]) => this.tsvFile.mergedSidecar.hedData.has(header) || header === 'HED' || header === 'onset',
    )

    const tsvHedRows = []
    for (const [header, data] of tsvHedColumns) {
      data.forEach((value, index) => {
        tsvHedRows[index] ??= new Map()
        tsvHedRows[index].set(header, value)
      })
    }
    return tsvHedRows
  }

  /**
   * Parse the rows in the TSV file into HED strings.
   *
   * @param {Map[]} tsvHedRows - A list of single-row column-to-value mappings.
   * @returns {BidsTsvRow[]} - A list of row-based parsed HED strings.
   * @private
   */
  _parseHedRows(tsvHedRows) {
    const hedRows = []
    tsvHedRows.forEach((row, index) => {
      const hedRow = this._parseHedRow(row, index + 2)
      if (hedRow !== null) {
        hedRows.push(hedRow)
      }
    })
    return hedRows
  }

  /**
   * Parse a row in a TSV file into a BIDS row.
   *
   * @param {Map} rowCells - The column-to-value mapping for a single row.
   * @param {number} tsvLine - The index of this row in the TSV file.
   * @returns {BidsTsvRow} - A parsed HED string.
   * @private
   */
  _parseHedRow(rowCells, tsvLine) {
    const hedStringParts = []
    const columnMap = this._getColumnMapping(rowCells)
    this._spliceValues(columnMap)

    for (const [columnName, columnValue] of rowCells.entries()) {
      // If a splice, it can't be used in an assembled HED string.
      if (this.tsvFile.mergedSidecar.columnSpliceReferences.has(columnName) || isMissingTsvValue(columnValue)) {
        continue
      }
      if (columnMap.has(columnName) && !isMissingTsvValue(columnMap.get(columnName))) {
        hedStringParts.push(columnMap.get(columnName))
      }
    }
    const hedString = hedStringParts.join(',')
    if (isMissingTsvValue(hedString)) {
      return null
    }
    return new BidsTsvRow(hedString, this.tsvFile, tsvLine, rowCells)
  }

  /**
   * Generate a mapping from tsv columns to strings (may have splices in the strings)
   *
   * @param {Map} rowCells - The column-to-value mapping for a single row.
   * @returns {Map} - A mapping of column names to their corresponding parsed sidecar strings.
   * @private
   */
  _getColumnMapping(rowCells) {
    const columnMap = new Map()

    if (rowCells.has('HED')) {
      const hedCell = rowCells.get('HED')
      columnMap.set('HED', isMissingTsvValue(hedCell) ? '' : hedCell)
    }

    if (!this.tsvFile.mergedSidecar.hasHedData) {
      return columnMap
    }

    // Check for the columns with HED data in the sidecar
    for (const [columnName, columnValues] of this.tsvFile.mergedSidecar.parsedHedData.entries()) {
      if (!rowCells.has(columnName)) {
        columnMap.set(columnName, '')
        continue
      }
      const rowColumnValue = rowCells.get(columnName)
      if (isMissingTsvValue(rowColumnValue)) {
        columnMap.set(columnName, '')
        continue
      }

      if (columnValues instanceof ParsedHedString) {
        const columnString = replacePlaceholders(columnValues.hedString, rowColumnValue)
        columnMap.set(columnName, columnString)
      } else if (columnValues instanceof Map) {
        columnMap.set(columnName, columnValues.get(rowColumnValue)?.hedString)
      }
    }

    return columnMap
  }

  /**
   * Update the map to splice-in the values for columns that have splices.
   *
   * @param {Map} columnMap - Map of column name to HED string for a row.
   *
   * Note: Updates the map in place.
   * @private
   */
  _spliceValues(columnMap) {
    if (!(this.tsvFile.mergedSidecar?.columnSpliceMapping?.size > 0)) {
      return
    }
    // Only iterate over the column names that have splices
    for (const column of this.tsvFile.mergedSidecar.columnSpliceMapping.keys()) {
      // A value with no categorical key has no annotation (SIDECAR_KEY_MISSING), as in hed-typescript.
      const unspliced = columnMap.get(column) ?? ''
      const result = this._replaceSplices(unspliced, columnMap)
      columnMap.set(column, result)
    }
  }

  /**
   * Replace a HED string containing slices with a resolved version for the column value in a row.
   *
   * @param {string} unspliced - A HED string possibly with unresolved splices.
   * @param {Map} columnMap - The map of column name to HED string for a row.
   * @returns {string} - The fully resolved HED string with no splices.
   * @private
   */
  _replaceSplices(unspliced, columnMap) {
    return replaceColumnReferences(unspliced, (columnName) => columnMap.get(columnName))
  }
}

export default BidsHedTsvValidator

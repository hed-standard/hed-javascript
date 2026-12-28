/** This module holds the sidecar validator class.
 * @module bids/validator/sidecarValidator
 */

import { BidsHedIssue } from '../types/issues'
import ParsedHedString from '../../parser/parsedHedString'
import { parseHedString } from '../../parser/parser'
import { getTagListString, replaceColumnReferences } from '../../parser/parseUtils'
import { generateIssue, IssueError } from '../../issues/issues'
import { getCharacterCount } from '../../utils/string.js'
import { BidsValidator } from './validator'

/**
 * Validator for HED data in BIDS JSON sidecars.
 */
export class BidsHedSidecarValidator extends BidsValidator {
  /**
   * The BIDS sidecar being validated.
   * @type {BidsSidecar}
   */
  sidecar

  /**
   * Constructor for the BidsHedSidecarValidator.
   *
   * @param {BidsSidecar} sidecar - The BIDS sidecar being validated.
   * @param {HedSchemas} hedSchemas - The schemas used for the sidecar validation.
   */
  constructor(sidecar, hedSchemas) {
    super(hedSchemas)
    this.sidecar = sidecar
  }

  /**
   * Validate a BIDS JSON sidecar file. Errors and warnings are stored.
   *
   */
  validate() {
    // Allow schema to be set a validation time -- this is checked by the superclass of BIDS file
    const [errorIssues, warningIssues] = this.sidecar.parseSidecarKeys(this.hedSchemas, false)
    this.errors.push(...BidsHedIssue.fromHedIssues(errorIssues, this.sidecar.file))
    this.warnings.push(...BidsHedIssue.fromHedIssues(warningIssues, this.sidecar.file))
    if (errorIssues.length > 0) {
      return
    }

    this.errors.push(...this._validateStrings(), ...this._validateCurlyBraces())
    if (this.errors.length > 0) {
      return
    }
    this.errors.push(...this._validateSubstitutions())

    // Columns that aren't splices should have an annotation that stands on its own.
    const [errors, warnings] = this.sidecar.parseSidecarKeys(this.hedSchemas, true)
    this.errors.push(...BidsHedIssue.fromHedIssues(errors, this.sidecar.file))
    // The second pass parses the same strings again, so it repeats the warnings of the first pass.
    const firstPassWarnings = new Set(warningIssues.map((issue) => BidsHedSidecarValidator._issueKey(issue)))
    const newWarnings = warnings.filter((issue) => !firstPassWarnings.has(BidsHedSidecarValidator._issueKey(issue)))
    this.warnings.push(...BidsHedIssue.fromHedIssues(newWarnings, this.sidecar.file))
  }

  /**
   * A key that is the same for two issues with the same code and parameters.
   *
   * @param {Issue} issue - The issue.
   * @returns {string} The key.
   * @private
   */
  static _issueKey(issue) {
    return JSON.stringify([issue.internalCode, issue.parameters])
  }

  /**
   * Validate this sidecar's HED strings.
   *
   * @returns {BidsHedIssue[]} All issues found.
   * @private
   */
  _validateStrings() {
    const issues = []

    for (const [sidecarKeyName, hedData] of this.sidecar.parsedHedData) {
      if (hedData instanceof ParsedHedString) {
        // Value options have HED as string.
        issues.push(...this._checkDetails(sidecarKeyName, hedData))
      } else if (hedData instanceof Map) {
        // Categorical options have HED as a Map.
        for (const valueString of hedData.values()) {
          if (valueString === null) {
            continue
          }
          issues.push(...this._checkDetails(sidecarKeyName, valueString))
        }
      } else {
        IssueError.generateAndThrow('illegalSidecarData', {
          sidecarKey: sidecarKeyName,
          filePath: this.sidecar?.file?.path,
        })
      }
    }
    return issues
  }

  /**
   * Check definitions and placeholders for a string associated with a sidecar key.
   *
   * @param {string} sidecarKeyName - The name of the sidecar key associated with string to be checked.
   * @param {ParsedHedString} hedString - The parsed string to be checked.
   * @returns {BidsHedIssue[]} - Issues associated with the check.
   * @private
   */
  _checkDetails(sidecarKeyName, hedString) {
    const issues = this._checkDefs(sidecarKeyName, hedString, true)
    issues.push(...this._checkPlaceholders(sidecarKeyName, hedString))
    BidsHedIssue.addIssueParameters(issues, { sidecarKey: sidecarKeyName, filePath: this.sidecar?.file?.path })
    return issues
  }

  /**
   * Validate the Def and Def-expand usage against the sidecar definitions.
   *
   * @param {string} sidecarKeyName - Name of the sidecar key for this HED string
   * @param {ParsedHedString} hedString - The parsed HED string object associated with this key.
   * @param {boolean} placeholdersAllowed - If true, placeholders are allowed here.
   * @returns {BidsHedIssue[]} - Issues encountered such as missing definitions or improper Def-expand values.
   * @private
   */
  _checkDefs(sidecarKeyName, hedString, placeholdersAllowed) {
    let issues = this.sidecar.definitions.validateDefs(hedString, this.hedSchemas, placeholdersAllowed)
    if (issues.length > 0) {
      return BidsHedIssue.fromHedIssues(issues, this.sidecar.file, { sidecarKey: sidecarKeyName })
    }
    issues = this.sidecar.definitions.validateDefExpands(hedString, this.hedSchemas, placeholdersAllowed)
    return BidsHedIssue.fromHedIssues(issues, this.sidecar.file, { sidecarKey: sidecarKeyName })
  }

  /**
   * Validate the placeholders.
   *
   * @param {string} sidecarKeyName - Name of the sidecar key for this HED string
   * @param {ParsedHedString} hedString - The parsed HED string object associated with this key.
   * @returns {BidsHedIssue[]} Issues encountered relating to invalid placeholders.
   * @private
   */
  _checkPlaceholders(sidecarKeyName, hedString) {
    const numberPlaceholders = BidsHedSidecarValidator._countPlaceholders(hedString)
    const sidecarKey = this.sidecar.sidecarKeys.get(sidecarKeyName)
    // A dummy entry of definitions, a dictionary or a single string, is not a value entry: the placeholders of a
    // definition are checked with the definition.
    if (sidecarKey.hasDefinitions) {
      return []
    }
    if (!sidecarKey.valueString && numberPlaceholders > 0) {
      return [
        BidsHedIssue.fromHedIssue(
          generateIssue('invalidSidecarPlaceholder', { sidecarKey: sidecarKeyName, string: hedString.hedString }),
          this.sidecar.file,
        ),
      ]
    } else if (sidecarKey.valueString && numberPlaceholders === 0) {
      return [
        BidsHedIssue.fromHedIssue(
          generateIssue('missingPlaceholder', { sidecarKey: sidecarKeyName, string: hedString.hedString }),
          this.sidecar.file,
        ),
      ]
    }
    if (sidecarKey.valueString && numberPlaceholders > 1) {
      return [
        BidsHedIssue.fromHedIssue(
          generateIssue('invalidSidecarPlaceholder', { sidecarKey: sidecarKeyName, string: hedString.hedString }),
          this.sidecar.file,
        ),
      ]
    }
    return []
  }

  /**
   * Count the placeholders of an annotation.
   *
   * The `#` of a `Def-expand` tag and the `#` in the inner group of the same `Def-expand` group stand for one value,
   * so such a group counts as one placeholder, as the `Def` tag it is the expanded form of does.
   *
   * @param {ParsedHedString} hedString - The parsed HED string object to count placeholders in.
   * @returns {number} The number of placeholders.
   * @private
   */
  static _countPlaceholders(hedString) {
    // A `#` inside curly braces is part of a column name.
    let count = getCharacterCount(hedString.hedString.replace(/\{[^{}]*}/g, ''), '#')
    for (const topGroup of hedString.tagGroups) {
      for (const group of topGroup.subParsedGroupIterator('Def-expand')) {
        if (group.defExpandTags.some((tag) => tag.originalTag.includes('#'))) {
          count -= getCharacterCount(group.originalTag, '#') - 1
        }
      }
    }
    return count
  }

  /**
   * Validate this sidecar's curly braces -- checking recursion, missing columns and referenced definitions.
   *
   * @returns {BidsHedIssue[]} All issues found.
   * @private
   */
  _validateCurlyBraces() {
    const issues = []
    const references = this.sidecar.columnSpliceMapping

    for (const [key, referredKeys] of references) {
      for (const referredKey of referredKeys) {
        if (references.has(referredKey)) {
          issues.push(
            BidsHedIssue.fromHedIssue(
              generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: referredKey, referrer: key }),
              this.sidecar.file,
            ),
          )
        }
        if (!this.sidecar.parsedHedData.has(referredKey) && referredKey !== 'HED') {
          issues.push(
            BidsHedIssue.fromHedIssue(
              generateIssue('undefinedCurlyBraces', { sidecarKey: referredKey }),
              this.sidecar.file,
            ),
          )
        }
      }
    }

    issues.push(...this._checkReferencedDefinitions())
    return issues
  }

  /**
   * Report each definition in an entry that curly braces reference.
   *
   * The name in curly braces is the name of a column, so the entry is a column's and may not hold a definition.
   *
   * @returns {BidsHedIssue[]} One issue for each definition, however many annotations reference its entry.
   * @private
   */
  _checkReferencedDefinitions() {
    const issues = []
    for (const reference of this.sidecar.columnSpliceReferences) {
      const hedData = this.sidecar.parsedHedData.get(reference)
      const parsedStrings = hedData instanceof Map ? [...hedData.values()] : [hedData]
      for (const group of parsedStrings.flatMap((parsedString) => parsedString?.definitions ?? [])) {
        const definition = getTagListString(group.definitionTags)
        issues.push(
          BidsHedIssue.fromHedIssue(
            generateIssue('definitionInReferencedEntry', { definition, sidecarKey: reference }),
            this.sidecar.file,
          ),
        )
      }
    }
    return issues
  }

  /**
   * Check each annotation with curly braces under the substitutions a row can make.
   *
   * An annotation is checked with every reference removed, then with each annotation of each referenced column
   * substituted, one referenced column at a time, every other reference removed. A referenced value column is
   * substituted with its template, `#` unfilled; `{HED}` is only removed, since its content is known only per row.
   * So the number of strings checked is one more than the sum of the referenced columns' annotations, not their
   * product. When the annotation references a single column, each substitution of an annotation of that column, `n/a`
   * included, gets every check. Any other is checked only for repeated expressions, since the annotation may rely on
   * the removed columns being filled; its other errors are found when a row is assembled.
   *
   * @returns {BidsHedIssue[]} One issue for each annotation that is invalid under some substitution.
   * @private
   */
  _validateSubstitutions() {
    const issues = []
    for (const columnName of this.sidecar.columnSpliceMapping.keys()) {
      const hedData = this.sidecar.parsedHedData.get(columnName)
      const annotations = hedData instanceof Map ? [...hedData.values()] : [hedData]
      for (const annotation of annotations) {
        if (annotation instanceof ParsedHedString && annotation.columnSplices.length > 0) {
          issues.push(...this._checkSubstitutions(columnName, annotation))
        }
      }
    }
    return issues
  }

  /**
   * Check one annotation under the substitutions a row can make and report the first error found.
   *
   * @param {string} columnName - The column whose annotation is checked.
   * @param {ParsedHedString} annotation - The annotation, with curly-brace references.
   * @returns {BidsHedIssue[]} An issue for the first substitution that is invalid, or none.
   * @private
   */
  _checkSubstitutions(columnName, annotation) {
    // An annotation that is invalid as written is reported by the full validation of the sidecar, not again here.
    const [, ownIssues] = parseHedString(annotation.hedString, this.hedSchemas, false, true, true)
    for (const [substitution, substituted, isComplete] of this._substitutions(annotation)) {
      if (substituted === '') {
        continue
      }
      const everyCheck = isComplete && ownIssues.length === 0
      const [, errorIssues] = parseHedString(substituted, this.hedSchemas, false, true, everyCheck)
      const repeat = errorIssues.find((issue) => issue.internalCode === 'duplicateTag')
      if (repeat !== undefined) {
        const issue = generateIssue('duplicateTagInSubstitution', {
          tags: repeat.parameters.tags,
          annotation: annotation.hedString,
          sidecarKey: columnName,
          substitution: substitution,
          string: substituted,
        })
        return [BidsHedIssue.fromHedIssue(issue, this.sidecar.file, { filePath: this.sidecar?.file?.path })]
      }
      if (everyCheck && errorIssues.length > 0) {
        return [
          BidsHedIssue.fromHedIssue(errorIssues[0], this.sidecar.file, {
            sidecarKey: columnName,
            hedString: annotation.hedString,
            filePath: this.sidecar?.file?.path,
          }),
        ]
      }
    }
    return []
  }

  /**
   * The substitutions a row can make in one annotation, the removal of every reference first.
   *
   * @param {ParsedHedString} annotation - The annotation, with curly-brace references.
   * @yields {Array} A description of each substitution, the substituted string, and whether it gets every check.
   * @private
   */
  *_substitutions(annotation) {
    const template = annotation.hedString
    yield ['every curly-brace reference is removed', replaceColumnReferences(template, () => undefined), false]
    const references = new Set(annotation.columnSplices.map((splice) => splice.originalTag))
    for (const reference of references) {
      const referencedData = this.sidecar.parsedHedData.get(reference)
      const replacements = []
      if (referencedData instanceof ParsedHedString) {
        replacements.push(['its template', referencedData.hedString])
      } else if (referencedData instanceof Map) {
        for (const [value, valueAnnotation] of referencedData) {
          if (valueAnnotation !== null) {
            replacements.push([`the annotation of "${value}"`, valueAnnotation.hedString])
          } else if (this.sidecar.sidecarKeys.get(reference)?.categoryMap?.get(value) === 'n/a') {
            // Null also stands for an annotation with an error of its own, which is left out.
            replacements.push([`the annotation of "${value}"`, 'n/a'])
          }
        }
      }
      for (const [description, replacement] of replacements) {
        const substituted = replaceColumnReferences(template, (name) => (name === reference ? replacement : undefined))
        yield [`"{${reference}}" is replaced by ${description}`, substituted, references.size === 1]
      }
    }
  }
}

export default BidsHedSidecarValidator

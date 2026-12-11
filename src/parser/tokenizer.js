/**
 * This module holds a class for tokenizing HED strings.
 * @module parser/tokenizer
 */

import { unicodeName } from 'unicode-name'

import { generateIssue, IssueError } from '../issues/issues'
import { characterSets } from '../schema/characterSets'

const CHARACTERS = {
  BLANK: ' ',
  OPENING_GROUP: '(',
  CLOSING_GROUP: ')',
  OPENING_COLUMN: '{',
  CLOSING_COLUMN: '}',
  COMMA: ',',
  COLON: ':',
  SLASH: '/',
  PLACEHOLDER: '#',
}

function getTrimmedBounds(originalString) {
  const start = originalString.search(/\S/)

  if (start === -1) {
    // The string contains only whitespace
    return null
  }
  const end = originalString.search(/\S\s*$/)
  return [start, end + 1]
}

/**
 * A specification for a tokenized substring.
 */
export class SubstringSpec {
  /**
   * The starting and ending bounds of the substring.
   * @type {number[]}
   */
  bounds

  /**
   * Constructor.
   *
   * @param {number} start - The starting bound.
   * @param {number} end - The ending bound.
   */
  constructor(start, end) {
    this.bounds = [start, end]
  }
}

/**
 * A blank directly before or after a slash of a tag, recorded by the tokenizer.
 *
 * Whether it is an error depends on where the tag's value starts, which only the schema knows (specification 3.2.2,
 * TAG_INVALID b), so the tag converter decides.
 *
 * @typedef {Object} SlashBlank
 * @property {number} slash - The index of the slash in the tag string.
 * @property {number} index - The index of the blank in the HED string.
 * @property {string} string - The HED string.
 * @property {string} msg - Which side of the slash the blank is on, as the issue message.
 */

/**
 * A specification for a tokenized tag.
 */
export class TagSpec extends SubstringSpec {
  /**
   * The tag this spec represents.
   * @type {string}
   */
  tag

  /**
   * The schema prefix for this tag, if any.
   * @type {string}
   */
  library

  /**
   * The blanks next to a slash of this tag, in string order.
   * @type {SlashBlank[]}
   */
  slashBlanks

  /**
   * Constructor.
   *
   * @param {string} tag - The tag.
   * @param {number} start - The starting bound.
   * @param {number} end - The ending bound.
   * @param {string} librarySchema - The schema prefix.
   * @param {SlashBlank[]} slashBlanks - The blanks next to a slash of this tag, in string order.
   */
  constructor(tag, start, end, librarySchema, slashBlanks = []) {
    super(start, end)

    this.tag = tag.trim()
    this.library = librarySchema
    this.slashBlanks = slashBlanks
  }
}

/**
 * A specification for a tokenized tag group.
 */
export class GroupSpec extends SubstringSpec {
  /**
   * The child group specifications.
   * @type {GroupSpec[]}
   */
  children

  /**
   * Constructor.
   *
   * @param {number} start - The starting bound.
   * @param {number} [end] - The ending bound (-1 until the group is closed).
   * @param {GroupSpec[]} [children] - The child group specifications.
   */
  constructor(start, end, children) {
    super(start, end ?? -1)

    this.children = children ?? []
  }
}

/**
 * A specification for a tokenized column splice template.
 */
export class ColumnSpliceSpec extends SubstringSpec {
  /**
   * The column name this spec refers to.
   * @type {string}
   */
  columnName

  /**
   * Constructor.
   *
   * @param {string} name - The column name.
   * @param {number} start - The starting bound.
   * @param {number} end - The ending bound.
   */
  constructor(name, start, end) {
    super(start, end)

    this.columnName = name.trim()
  }
}

/**
 * A class representing the current state of the HED string tokenizer.
 *
 * @internal
 */
export class TokenizerState {
  /**
   * Characters in the token currently being parsed.
   * @type {string}
   */
  currentToken

  /**
   * @type {number}
   */
  groupDepth

  /**
   * Starting index of this token.
   * @type {number}
   */
  startingIndex

  /**
   * Type of the last delimiter.
   * @type {string|undefined}
   */
  lastDelimiter
  /**
   * Position of the last delimiter.
   * @type {number}
   */
  lastDelimiterIndex

  /**
   * @type {string}
   */
  librarySchema

  /**
   * Position of the last slash in current token.
   * @type {number}
   */
  lastSlash

  /**
   * Blanks next to a slash in the current token, with the slash's index in the HED string.
   * @type {SlashBlank[]}
   */
  slashBlanks

  /**
   * @type {Array[]}
   */
  currentGroupStack

  /**
   * @type {GroupSpec[]}
   */
  parenthesesStack

  constructor() {
    this.currentToken = ''
    this.groupDepth = 0
    this.startingIndex = 0
    this.lastDelimiter = undefined
    this.lastDelimiterIndex = -1
    this.librarySchema = ''
    this.lastSlash = -1
    this.slashBlanks = []
    this.currentGroupStack = [[]]
    this.parenthesesStack = []
  }
}

/**
 * Class for tokenizing HED strings.
 */
export class HedStringTokenizer {
  /**
   * The HED string being tokenized.
   * @type {string}
   * @private
   */
  hedString

  /**
   * The issues found during tokenization.
   * @type {Issue[]}
   * @private
   */
  issues

  /**
   * The current state of the tokenizer.
   * @type {TokenizerState}
   * @private
   */
  state

  /**
   * Constructor.
   *
   * @param {string} hedString - The HED string to tokenize.
   */
  constructor(hedString) {
    this.hedString = hedString
    this.issues = []
    this.state = new TokenizerState()
  }

  /**
   * Split the HED string into delimiters and tags.
   *
   * @returns {Array} A tuple [Array, GroupSpec|null, Issue[]] representing the tag specifications, group bounds, and any issues found.
   */
  tokenize() {
    this.initializeTokenizer()
    // Empty strings cannot be tokenized
    if (this.hedString.trim().length === 0) {
      this.pushIssue('emptyTagFound', 0, 'Empty commas at the beginning Ex: ",x".')
      return [[], null, this.issues]
    }
    for (let i = 0; i < this.hedString.length; i++) {
      const character = this.hedString.charAt(i)
      this.handleCharacter(i, character)
      if (this.issues.length > 0) {
        return [[], null, this.issues]
      }
    }
    this.finalizeTokenizer()
    if (this.issues.length > 0) {
      return [[], null, this.issues]
    } else {
      return [this.state.currentGroupStack[0], this.state.parenthesesStack[0], []]
    }
  }

  /**
   * Reset the current token.
   * @param {number} i - The current index in the HED string.
   * @private
   */
  resetToken(i) {
    this.state.startingIndex = i + 1
    this.state.currentToken = ''
    this.state.librarySchema = ''
    this.state.lastSlash = -1
    this.state.slashBlanks = []
  }

  /**
   * Finalize the tokenization process.
   * @private
   */
  finalizeTokenizer() {
    if (this.state.lastDelimiter === CHARACTERS.OPENING_COLUMN) {
      // Extra opening brace
      this.pushIssue(
        'unclosedCurlyBrace',
        this.state.lastDelimiterIndex,
        'The string ends before the previous "{" has been closed.',
      ) // Extra opening brace
    } else if (
      this.state.lastDelimiter === CHARACTERS.COMMA &&
      this.hedString.slice(this.state.lastDelimiterIndex + 1).trim().length === 0
    ) {
      this.pushIssue('emptyTagFound', this.state.lastDelimiterIndex, 'Probably extra commas at end.') // Extra comma
    } else if (this.state.lastSlash >= 0 && this.hedString.slice(this.state.lastSlash + 1).trim().length === 0) {
      this.pushIssue(
        'extraSlash',
        this.state.lastSlash,
        'Usually the result of multiple consecutive slashes or a slash at the end.',
      ) // Extra slash
    }
    if (
      this.state.currentToken.trim().length > 0 &&
      ![undefined, CHARACTERS.COMMA, CHARACTERS.OPENING_GROUP].includes(this.state.lastDelimiter)
    ) {
      // Missing comma. A tag after an opening parenthesis (Ex: "(x") needs no comma: the unclosed group is reported
      // by unwindGroupStack.
      this.pushIssue(
        'commaMissing',
        this.state.lastDelimiterIndex + 1,
        `This likely occurred near the end of "${this.hedString}".`,
      )
    } else {
      // A namespace prefix with no tag after it (Ex: "Red, ts:") leaves currentToken empty; pushTag reports it.
      if (this.state.currentToken.trim().length > 0 || this.state.librarySchema) {
        this.pushTag(this.hedString.length)
      }
      this.unwindGroupStack()
    }
  }

  /**
   * Initialize the tokenizer.
   * @private
   */
  initializeTokenizer() {
    this.issues = []
    this.state = new TokenizerState()
    this.state.parenthesesStack = [new GroupSpec(0, this.hedString.length)]
  }

  /**
   * Handle a single character during tokenization.
   * @param {number} i - The index of the character.
   * @param {string} character - The character to handle.
   * @private
   */
  handleCharacter(i, character) {
    const characterHandler = {
      [CHARACTERS.OPENING_GROUP]: () => this.handleOpeningGroup(i),
      [CHARACTERS.CLOSING_GROUP]: () => this.handleClosingGroup(i),
      [CHARACTERS.OPENING_COLUMN]: () => this.handleOpeningColumn(i),
      [CHARACTERS.CLOSING_COLUMN]: () => this.handleClosingColumn(i),
      [CHARACTERS.COMMA]: () => this.handleComma(i),
      [CHARACTERS.COLON]: () => this.handleColon(i),
      [CHARACTERS.SLASH]: () => this.handleSlash(i),
    }[character] // Selects the character handler based on the value of character

    if (characterHandler) {
      characterHandler()
    } else if (characterSets.isForbidden(character)) {
      // No HED string may contain it (character_sets.json hed_string.forbidden).
      this.pushInvalidCharacterIssue(character, i)
    } else {
      this.state.currentToken += character
    }
  }

  /**
   * Handle a comma character.
   * @param {number} i - The index of the comma.
   * @private
   */
  handleComma(i) {
    const trimmed = this.hedString.slice(this.state.lastDelimiterIndex + 1, i).trim()
    if (
      [CHARACTERS.OPENING_GROUP, CHARACTERS.COMMA, undefined].includes(this.state.lastDelimiter) &&
      trimmed.length === 0
    ) {
      this.pushIssue(
        'emptyTagFound',
        i,
        'Usually a comma after another comma or an open parenthesis or at beginning of string.',
      )
    } else if (this.state.lastDelimiter === CHARACTERS.OPENING_COLUMN) {
      this.pushIssue(
        'unclosedCurlyBrace',
        this.state.lastDelimiterIndex,
        'A "{" appears before the previous "{" was closed.',
      ) // Unclosed curly brace Ex: "{ x,"
    }
    if (
      (this.state.lastDelimiter === CHARACTERS.CLOSING_GROUP ||
        this.state.lastDelimiter === CHARACTERS.CLOSING_COLUMN) &&
      trimmed.length > 0
    ) {
      // A tag followed a group or column with no comma Ex:  (x) yz
      this.pushInvalidTag('invalidTag', i, trimmed, 'Tag found after group or column without a comma.')
    } else if (trimmed.length > 0) {
      this.pushTag(i) // Tag has just finished
    } else {
      this.resetToken(i) // After a group or column
    }
    this.state.lastDelimiter = CHARACTERS.COMMA
    this.state.lastDelimiterIndex = i
  }

  /**
   * Handle a slash character.
   *
   * A blank next to the slash is recorded, not reported: whether the slash is in the tag path or inside a value is
   * known only after the tag is matched to the schema, so the tag converter decides.
   *
   * @param {number} i - The index of the slash.
   * @private
   */
  handleSlash(i) {
    if (this.state.currentToken.trim().length === 0) {
      // Slash at beginning of tag.
      this.pushIssue('extraSlash', i, '"/" at the beginning of tag.') // Slash at beginning of tag.
    } else if (this.state.lastSlash >= 0 && this.hedString.slice(this.state.lastSlash + 1, i).trim().length === 0) {
      this.pushIssue('extraSlash', i, 'Slashes with only blanks between.') // Slashes with only blanks between
    } else if (this.hedString.slice(i).trim().length === 0) {
      this.pushIssue('extraSlash', this.state.startingIndex, 'Extra slash at the end.') // Extra slash at the end
    } else {
      if (i > 0 && this.hedString.charAt(i - 1) === CHARACTERS.BLANK) {
        this.recordSlashBlank(i, i - 1, 'Blank before an internal slash -- often a slash in a value.')
      } else if (i < this.hedString.length - 1 && this.hedString.charAt(i + 1) === CHARACTERS.BLANK) {
        this.recordSlashBlank(i, i + 1, 'Blank after a slash.')
      }
      this.state.currentToken += CHARACTERS.SLASH
      this.state.lastSlash = i
    }
  }

  /**
   * Record a blank next to a slash of the current token.
   * @param {number} slash - The index of the slash in the HED string.
   * @param {number} index - The index of the blank in the HED string.
   * @param {string} msg - Which side of the slash the blank is on.
   * @private
   */
  recordSlashBlank(slash, index, msg) {
    this.state.slashBlanks.push({ slash, index, string: this.hedString, msg })
  }

  /**
   * Handle an opening group character.
   * @param {number} i - The index of the opening group character.
   * @private
   */
  handleOpeningGroup(i) {
    if (this.state.lastDelimiter === CHARACTERS.OPENING_COLUMN) {
      this.pushIssue(
        'unclosedCurlyBrace',
        this.state.lastDelimiterIndex,
        'Previous "{" is not closed and braces or parentheses cannot appear inside braces.',
      ) // After open curly brace Ex: "{  ("
    } else if (this.state.lastDelimiter === CHARACTERS.CLOSING_COLUMN) {
      this.pushIssue('commaMissing', this.state.lastDelimiterIndex, 'Missing comma after "}".') // After close curly brace Ex: "} ("
    } else if (this.state.lastDelimiter === CHARACTERS.CLOSING_GROUP) {
      this.pushIssue('commaMissing', this.state.lastDelimiterIndex + 1, 'Missing comma after ")".') // After close group Ex: ") ("
    } else if (this.state.currentToken.trim().length > 0) {
      this.pushInvalidTag('commaMissing', i, this.state.currentToken.trim(), 'Missing comma before "(".') // After tag Ex: "x ("
    } else {
      this.state.currentGroupStack.push([])
      this.state.parenthesesStack.push(new GroupSpec(i))
      this.resetToken(i)
      this.state.groupDepth++
      this.state.lastDelimiter = CHARACTERS.OPENING_GROUP
      this.state.lastDelimiterIndex = i
    }
  }

  /**
   * Handle a closing group character.
   * @param {number} i - The index of the closing group character.
   * @private
   */
  handleClosingGroup(i) {
    if (this.state.groupDepth <= 0) {
      this.pushIssue('unopenedParenthesis', i, 'A ")" appears before a matching "(".')
    } else if (this.state.lastDelimiter === CHARACTERS.OPENING_COLUMN) {
      this.pushIssue(
        'unclosedCurlyBrace',
        this.state.lastDelimiterIndex,
        'A "{" appears before the previous "{" has been closed.',
      ) // After open curly brace Ex: "{ )"
    } else {
      // An empty group, e.g. "(  )", is one defect: closeGroup reports it, so the missing tag is not reported too.
      // Emptiness is read from the string itself: a prefix with no tag (Ex: "(ts:)") leaves currentToken empty
      // but is not an empty group, so it reaches pushTag and is reported there.
      const emptyGroup =
        this.state.lastDelimiter === CHARACTERS.OPENING_GROUP &&
        this.hedString.slice(this.state.lastDelimiterIndex + 1, i).trim().length === 0
      if (
        !emptyGroup &&
        (this.state.lastDelimiter === CHARACTERS.OPENING_GROUP || this.state.lastDelimiter === CHARACTERS.COMMA)
      ) {
        // Should be a tag here
        this.pushTag(i)
      }
      this.closeGroup(i) // Close the group by updating its bounds and moving it to the parent group.
      this.state.lastDelimiter = CHARACTERS.CLOSING_GROUP
      this.state.lastDelimiterIndex = i
    }
  }

  /**
   * Handle an opening column character.
   * @param {number} i - The index of the opening column character.
   * @private
   */
  handleOpeningColumn(i) {
    if (this.state.currentToken.trim().length > 0) {
      this.pushInvalidCharacterIssue(CHARACTERS.OPENING_COLUMN, i, 'Brace in the middle of a tag Ex: "x {".')
    } else if (this.state.lastDelimiter === CHARACTERS.OPENING_COLUMN) {
      this.pushIssue('nestedCurlyBrace', i, 'Often after another open brace Ex:  Ex: "{x{".')
    } else {
      this.state.lastDelimiter = CHARACTERS.OPENING_COLUMN
      this.state.lastDelimiterIndex = i
    }
  }

  /**
   * Handle a closing column character.
   * @param {number} i - The index of the closing column character.
   * @private
   */
  handleClosingColumn(i) {
    if (this.state.lastDelimiter !== CHARACTERS.OPENING_COLUMN) {
      this.pushIssue('unopenedCurlyBrace', i, 'No matching open brace Ex: " x}".')
    } else if (!this.state.currentToken.trim()) {
      this.pushIssue('emptyCurlyBrace', i, 'Column slice cannot be empty Ex: "{  }".')
    } else {
      // Close column by updating bounds and moving it to the parent group, push a column splice on the stack.
      this.state.currentGroupStack[this.state.groupDepth].push(
        new ColumnSpliceSpec(this.state.currentToken.trim(), this.state.lastDelimiterIndex, i),
      )
      this.resetToken(i)
      this.state.lastDelimiter = CHARACTERS.CLOSING_COLUMN
      this.state.lastDelimiterIndex = i
    }
  }

  /**
   * Handle a colon character.
   * @param {number} i - The index of the colon.
   * @private
   */
  handleColon(i) {
    const trimmed = this.state.currentToken.trim()
    if (this.state.librarySchema || trimmed.includes(CHARACTERS.BLANK) || trimmed.includes(CHARACTERS.SLASH)) {
      this.state.currentToken += CHARACTERS.COLON // If colon has been seen or is part of a value.
    } else if (/[^A-Za-z]/.test(trimmed)) {
      this.pushIssue('invalidTagPrefix', i, `The prefix ${trimmed} is not alphabetic.`) // Prefix not alphabetic Ex:  "1a:xxx"
    } else {
      const lib = this.state.currentToken.trimStart()
      this.resetToken(i)
      this.state.librarySchema = lib
    }
  }

  /**
   * Unwind the group stack to handle unclosed groups.
   * @private
   */
  unwindGroupStack() {
    while (this.state.groupDepth > 0) {
      this.pushIssue(
        'unclosedParenthesis',
        this.state.parenthesesStack[this.state.parenthesesStack.length - 1].bounds[0],
        'Unclosed group due to unmatched "(".',
      )
      this.closeGroup(this.hedString.length)
    }
  }

  /**
   * Push a tag to the current group stack.
   * @param {number} i - The current index in the HED string.
   * @private
   */
  pushTag(i) {
    const bounds = getTrimmedBounds(this.state.currentToken)
    if (bounds === null) {
      if (this.state.librarySchema) {
        // TAG_EMPTY d: a namespace prefix is not followed by a tag (Ex: "ts:" or "(ts:)").
        this.pushIssue(
          'emptyTagFound',
          i,
          `The namespace prefix "${this.state.librarySchema}:" is not followed by a tag.`,
        )
      } else {
        this.pushIssue('emptyTagFound', i, 'Empty tag found likely between commas, before ")" or after "(".') // The tag is empty
      }
      return
    }
    // A slash with only blanks after it ends the tag (Ex: "x/ ,"); the end of the string is checked by finalizeTokenizer.
    if (
      i < this.hedString.length &&
      this.state.lastSlash >= 0 &&
      this.hedString.slice(this.state.lastSlash + 1, i).trim().length === 0
    ) {
      this.pushIssue(
        'extraSlash',
        this.state.lastSlash,
        'Usually the result of multiple consecutive slashes or a slash at the end.',
      )
      return
    }
    const msg = this._checkForBadPlaceholderIssues()
    if (msg.length > 0) {
      this.pushInvalidTag('invalidPlaceholder', i, this.state.currentToken, msg)
      return
    }
    const tagStart = this.state.startingIndex + bounds[0]
    const slashBlanks = this.state.slashBlanks.map((blank) => ({ ...blank, slash: blank.slash - tagStart }))
    this.state.currentGroupStack[this.state.groupDepth].push(
      new TagSpec(
        this.state.currentToken.trim(),
        tagStart,
        this.state.startingIndex + bounds[1],
        this.state.librarySchema,
        slashBlanks,
      ),
    )
    this.resetToken(i)
  }

  /**
   * Check for issues related to placeholders in the current token.
   * @returns {string} empty string if no issues, otherwise a message describing the issue.
   * @private
   */
  _checkForBadPlaceholderIssues() {
    // A "#" before the first slash is part of the tag name, not a placeholder (Ex: "Red#", "#/x"). Such a tag is
    // not in the schema and is reported as TAG_INVALID by the tag converter (specification Appendix B).
    const firstSlash = this.state.currentToken.indexOf(CHARACTERS.SLASH)
    if (firstSlash === -1) {
      return ''
    }
    const tokenSplit = this.state.currentToken.slice(firstSlash).split(CHARACTERS.PLACEHOLDER)
    if (tokenSplit.length === 1) {
      return ''
    } else if (tokenSplit.length > 2) {
      return `${tokenSplit.length - 1} placeholders found, but only one is allowed.`
    } else if (!tokenSplit[0].trimEnd().endsWith(CHARACTERS.SLASH)) {
      // A blank between the slash and the placeholder (Ex: "x/ #") is reported by the tag converter.
      return 'A placeholder must be preceded by a slash in the tag.'
    } else if (tokenSplit[1].trim().length > 0 && !tokenSplit[1].startsWith(CHARACTERS.BLANK)) {
      return 'Units following a placeholder must be preceded by a blank space.'
    } else {
      return ''
    }
  }

  /**
   * Close the current group.
   * @param {number} i - The current index in the HED string.
   * @private
   */
  closeGroup(i) {
    const groupSpec = this.state.parenthesesStack.pop()
    if (groupSpec === undefined) {
      IssueError.generateAndThrowInternalError('Group stack is empty when it should not be')
    }
    groupSpec.bounds[1] = i + 1
    if (this.hedString.slice(groupSpec.bounds[0] + 1, i).trim().length === 0) {
      this.pushIssue('emptyTagFound', i, 'Empty group, e.g. "(  )".') //The group is empty
    }
    this.state.parenthesesStack[this.state.groupDepth - 1].children.push(groupSpec)
    const currentGroup = this.state.currentGroupStack.pop()
    if (currentGroup === undefined) {
      IssueError.generateAndThrowInternalError('Group stack is empty when it should not be')
    }
    this.state.currentGroupStack[this.state.groupDepth - 1].push(currentGroup)
    this.state.groupDepth--
  }

  /**
   * Push an issue to the issue list.
   * @param {string} issueCode - The issue code.
   * @param {number} index - The index of the issue.
   * @param {string} msg - An optional message to include with the error
   * @private
   */
  pushIssue(issueCode, index, msg = '') {
    this.issues.push(generateIssue(issueCode, { index: index, string: this.hedString, msg: msg }))
  }

  /**
   * Push an invalid tag issue to the issue list.
   * @param {string} issueCode - The issue code.
   * @param {number} index - The index of the issue.
   * @param {string} tag - The invalid tag.
   * @param {string} msg - An optional message to include with the error.
   * @private
   */
  pushInvalidTag(issueCode, index, tag, msg = '') {
    this.issues.push(generateIssue(issueCode, { index, tag: tag, string: this.hedString, msg: msg }))
  }

  /**
   * Push an invalid character issue to the issue list.
   * @param {string} character - The invalid character.
   * @param {number} index - The index of the character.
   * @param {string} msg - An optional message to include with the error.
   * @private
   */
  pushInvalidCharacterIssue(character, index, msg = '') {
    this.issues.push(
      generateIssue('invalidCharacter', { character: unicodeName(character), index, string: this.hedString, msg: msg }),
    )
  }
}

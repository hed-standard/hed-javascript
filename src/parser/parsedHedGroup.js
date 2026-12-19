/**
 * This module holds the class for representing a HED group.
 * @module parser/parsedHedGroup
 */

import differenceWith from 'lodash/differenceWith'

import ParsedHedColumnSplice from './parsedHedColumnSplice'
import ParsedHedSubstring from './parsedHedSubstring'
import ParsedHedTag from './parsedHedTag'
import { ReservedChecker } from './reservedChecker'
import { categorizeTagsByName, filterByClass, filterByTagName, getDuplicates } from './parseUtils'
import { IssueError } from '../issues/issues'

/**
 * A parsed HED tag group.
 */
export default class ParsedHedGroup extends ParsedHedSubstring {
  /**
   * The parsed HED tags, groups, or splices in the HED tag group at the top level.
   * @type {ParsedHedSubstring[]}
   */
  tags

  /**
   * The top-level parsed HED tags in this string.
   * @type {ParsedHedTag[]}
   */
  topTags

  /**
   * The top-level parsed HED groups in this string.
   * @type {ParsedHedGroup[]}
   */
  topGroups

  /**
   * The top-level column splices in this string.
   * @type {ParsedHedColumnSplice[]}
   */
  topSplices

  /**
   * All the parsed HED tags in this string.
   * @type {ParsedHedTag[]}
   */
  allTags

  /**
   * Reserved HED group tags. This only covers top group tags in the group.
   * @type {Map<string, ParsedHedTag[]>}
   */
  reservedTags

  /**
   * The top-level child subgroups containing Def-expand tags.
   * @type {ParsedHedGroup[]}
   */
  defExpandChildren

  /**
   * The top-level Def tags.
   * @type {ParsedHedTag[]}
   */
  defTags

  /**
   * The top-level Def-expand tags.
   * @type {ParsedHedTag[]}
   */
  defExpandTags

  /**
   * The top-level Definition tags.
   * @type {ParsedHedTag[]}
   */
  definitionTags

  /**
   * True if this group has a Definition tag at the top level.
   * @type {boolean}
   */
  isDefinitionGroup

  /**
   * The total number of top-level Def tags and top-level Def-expand groups.
   * @type {Number}
   */
  defCount

  /**
   * The unique top-level tag requiring a Def or Def-expand group, if any.
   * @type {ParsedHedTag[]}
   */
  requiresDefTag

  /**
   * The normalized string representation of this group.
   * @type {string|undefined}
   * @private
   */
  _normalized

  /**
   * Constructor.
   *
   * @param {ParsedHedSubstring[]} parsedHedTags - The parsed HED tags, groups or column splices in the HED tag group.
   * @param {string} hedString - The original HED string.
   * @param {number[]} originalBounds - The bounds of the HED tag in the original HED string.
   */
  constructor(parsedHedTags, hedString, originalBounds) {
    const originalTag = hedString.substring(originalBounds[0], originalBounds[1])
    super(originalTag, originalBounds)
    this.tags = parsedHedTags
    this.topGroups = filterByClass(parsedHedTags, ParsedHedGroup)
    this.topTags = filterByClass(parsedHedTags, ParsedHedTag)
    this.topSplices = filterByClass(parsedHedTags, ParsedHedColumnSplice)
    this.allTags = this._getAllTags()
    this._normalized = undefined

    // Initialize groups.
    const reserved = ReservedChecker.getInstance()
    this.reservedTags = categorizeTagsByName(this.topTags, reserved.reservedNames)
    this.defExpandTags = this._filterTopTagsByTagName('Def-expand')
    this.definitionTags = this._filterTopTagsByTagName('Definition')
    this.defExpandChildren = this._filterSubgroupsByTagName('Def-expand')
    this.defTags = this._filterTopTagsByTagName('Def')
    this.defCount = this.defTags.length + this.defExpandChildren.length
    this.isDefinitionGroup = this.definitionTags.length > 0
    this.requiresDefTag = [...this.reservedTags.entries()]
      .filter((pair) => reserved.requiresDefTags.has(pair[0]))
      .flatMap((pair) => pair[1]) // Flatten the values into a single list
  }

  /**
   * Recursively create a list of all the tags in this group.
   *
   * @returns {ParsedHedTag[]} A list of all the tags in this group.
   * @private
   */
  _getAllTags() {
    const subgroupTags = this.topGroups.flatMap((tagGroup) => tagGroup.allTags)
    return this.topTags.concat(subgroupTags)
  }

  /**
   * Filter top tags by tag name.
   *
   * @param {string} tagName - The schemaTag name to filter by.
   * @returns {ParsedHedTag[]} An array of top-level tags with the given name.
   * @private
   */
  _filterTopTagsByTagName(tagName) {
    return this.topTags.filter((tag) => tag.schemaTag.name === tagName)
  }

  /**
   * Filter top subgroups that include a tag at the top-level of the group.
   *
   * @param {string} tagName - The schemaTag name to filter by.
   * @returns {ParsedHedGroup[]} Array of subgroups containing the specified tag.
   * @private
   */
  _filterSubgroupsByTagName(tagName) {
    return Array.from(this.topLevelGroupIterator()).filter((subgroup) =>
      subgroup.topTags.some((tag) => tag.schemaTag.name === tagName),
    )
  }

  /**
   * Nicely format this tag group.
   *
   * @param {boolean} long - Whether the tags should be in long form.
   * @returns {string} The formatted tag group.
   */
  format(long = true) {
    return '(' + this.tags.map((substring) => substring.format(long)).join(', ') + ')'
  }

  /**
   * Determine if this group is equivalent to another.
   *
   * @param {*} other - The other group.
   * @returns {boolean} Whether the two groups are equivalent.
   */
  equivalent(other) {
    if (!(other instanceof ParsedHedGroup)) {
      return false
    }
    const equivalence = (ours, theirs) => ours.equivalent(theirs)
    return (
      differenceWith(this.tags, other.tags, equivalence).length === 0 &&
      differenceWith(other.tags, this.tags, equivalence).length === 0
    )
  }

  /**
   * Return a normalized string representation.
   *
   * @returns {string} The normalized string representation of this group.
   */
  get normalized() {
    if (this._normalized) {
      return this._normalized
    }
    // Recursively normalize each item in the group
    const normalizedItems = this.tags.map((item) => item.normalized)

    // Sort normalized items to ensure order independence
    const sortedNormalizedItems = normalizedItems.toSorted()

    const duplicates = ParsedHedGroup.findRepeatedExpressions(this.tags)
    if (duplicates.length > 0) {
      IssueError.generateAndThrow('duplicateTag', {
        tags: '[' + duplicates.join('],[') + ']',
        string: this.originalTag,
      })
    }
    this._normalized = '(' + sortedNormalizedItems.join(',') + ')'
    return this._normalized
  }

  /**
   * Find the repeated expressions among the items of one level of a HED string or tag group.
   *
   * Items are compared by their normalized forms, so under the case rule of a tag expression: names
   * without regard to case, values exactly as written. Identical Definition groups are not repeated expressions:
   * each is a definition of its own, and the definition manager decides whether copies of one name agree
   * (DEFINITION_INVALID).
   * A tag or group that holds a `#` placeholder is not a repeated expression either: the placeholder can stand
   * for any value, so whether it repeats is known only when a row is assembled.
   *
   * @param {ParsedHedSubstring[]} items - The items of one level.
   * @returns {string[]} The normalized forms that occur more than once, sorted, each listed once.
   */
  static findRepeatedExpressions(items) {
    const compared = items.filter(
      (item) => !(item instanceof ParsedHedGroup && item.isDefinitionGroup) && !ParsedHedGroup._holdsPlaceholder(item),
    )
    return getDuplicates(compared.map((item) => item.normalized).toSorted())
  }

  /**
   * Whether an item is, or contains at any depth, a tag that holds a `#` placeholder.
   *
   * @param {ParsedHedSubstring} item - A tag, group, or column splice.
   * @returns {boolean} True if the item holds a placeholder.
   * @private
   */
  static _holdsPlaceholder(item) {
    if (item instanceof ParsedHedTag) {
      return item.hasPlaceholder
    }
    if (item instanceof ParsedHedGroup) {
      for (const tag of item.tagIterator()) {
        if (tag.hasPlaceholder) {
          return true
        }
      }
    }
    return false
  }

  /**
   * Override of {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/toString | Object.prototype.toString}.
   *
   * @returns {string} The original string for this group.
   */
  toString() {
    return this.originalTag
  }

  /**
   * Iterator over the ParsedHedGroup objects in this HED tag group.
   *
   * @param {string | null} tagName - The name of the tag whose groups are to be iterated over or null if all tags.
   * @yields {ParsedHedGroup} This object and the ParsedHedGroup objects belonging to this tag group.
   */
  *subParsedGroupIterator(tagName = null) {
    if (!tagName || filterByTagName(this.topTags, tagName).length > 0) {
      yield this
    }
    for (const innerTag of this.tags) {
      if (innerTag instanceof ParsedHedGroup) {
        yield* innerTag.subParsedGroupIterator(tagName)
      }
    }
  }

  /**
   * Iterator over the parsed HED tags in this HED tag group.
   *
   * @yields {ParsedHedTag} This tag group's HED tags.
   */
  *tagIterator() {
    for (const innerTag of this.tags) {
      if (innerTag instanceof ParsedHedTag) {
        yield innerTag
      } else if (innerTag instanceof ParsedHedGroup) {
        yield* innerTag.tagIterator()
      }
    }
  }

  /**
   * Iterator over the parsed HED column splices in this HED tag group.
   *
   * @yields {ParsedHedColumnSplice} This tag group's HED column splices.
   */
  *columnSpliceIterator() {
    for (const innerTag of this.tags) {
      if (innerTag instanceof ParsedHedColumnSplice) {
        yield innerTag
      } else if (innerTag instanceof ParsedHedGroup) {
        yield* innerTag.columnSpliceIterator()
      }
    }
  }

  /**
   * Iterator over the top-level parsed HED groups in this HED tag group.
   *
   * @yields {ParsedHedGroup} This tag group's top-level HED groups.
   */
  *topLevelGroupIterator() {
    for (const innerTag of this.tags) {
      if (innerTag instanceof ParsedHedGroup) {
        yield innerTag
      }
    }
  }
}

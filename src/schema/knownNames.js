/** The schema names the validator knows, in the spelling it uses.
 *
 * Schema attribute, schema property, unit class, value class and tag names are case-insensitive. A loaded schema
 * stores the names the code knows in the code's spelling, whatever case its files wrote them in, so that every name
 * reported for them is the same.
 *
 * @module schema/knownNames
 */

import characterSetsData from '../data/json/character_sets.json'
import reservedTags from '../data/json/reserved_tags.json'

/**
 * The schema attribute and schema property names of the HED standard schemas, including the deprecated ones.
 * @type {string[]}
 */
export const ATTRIBUTE_NAMES = [
  'allowedCharacter',
  'annotation',
  'annotationProperty',
  'boolProperty',
  'boolRange',
  'conversionFactor',
  'defaultUnits',
  'deprecatedFrom',
  'elementDomain',
  'elementProperty',
  'extensionAllowed',
  'hedId',
  'inLibrary',
  'isInheritedProperty',
  'isPartOf',
  'nodeProperty',
  'numericRange',
  'recommended',
  'relatedTag',
  'requireChild',
  'required',
  'reserved',
  'rooted',
  'SIUnit',
  'SIUnitModifier',
  'SIUnitSymbolModifier',
  'stringRange',
  'suggestedTag',
  'tagDomain',
  'tagGroup',
  'tagRange',
  'takesValue',
  'topLevelTagGroup',
  'unique',
  'unitClass',
  'unitClassDomain',
  'unitClassProperty',
  'unitClassRange',
  'unitDomain',
  'unitModifierDomain',
  'unitModifierProperty',
  'unitPrefix',
  'unitProperty',
  'unitRange',
  'unitSymbol',
  'valueClass',
  'valueClassDomain',
  'valueClassProperty',
  'valueClassRange',
]

/**
 * The unit class names the code knows: the pseudo unit class anyUnits (HED 8.5.0).
 * @type {string[]}
 */
export const UNIT_CLASS_NAMES = ['anyUnits']

/**
 * The value class names that character_sets.json gives rules for.
 * @type {string[]}
 */
export const VALUE_CLASS_NAMES = [
  ...new Set([
    ...Object.keys(characterSetsData.value_class_defaults ?? {}),
    ...Object.keys(characterSetsData.value_class_words ?? {}),
  ]),
]

/**
 * The reserved tag names of reserved_tags.json (the rows and the two-part tags), in the spelling of every standard
 * schema.
 * @type {string[]}
 */
export const RESERVED_TAG_NAMES = [
  ...new Set([...Object.keys(reservedTags.tags ?? {}), ...Object.keys(reservedTags.valueForms ?? {})]),
]

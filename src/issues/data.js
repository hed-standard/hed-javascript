/**
 * This module contains the templates for the issues.
 * @module issues/data
 */

import { issueMessageTemplate } from '../utils/string'

const issueData = {
  // Syntax issues
  unopenedParenthesis: {
    hedCode: 'PARENTHESES_MISMATCH',
    level: 'error',
    message: issueMessageTemplate`Closing parenthesis at index ${'index'} of string "${'string'}" does not have a corresponding opening parenthesis.`,
  },
  unclosedParenthesis: {
    hedCode: 'PARENTHESES_MISMATCH',
    level: 'error',
    message: issueMessageTemplate`Opening parenthesis at index ${'index'} of string "${'string'}" does not have a corresponding closing parenthesis.`,
  },
  commaMissing: {
    hedCode: 'COMMA_MISSING',
    level: 'error',
    message: issueMessageTemplate`Comma missing at position ${'index'} of string "${'string'}". ${'msg'}`,
  },
  deprecatedTag: {
    hedCode: 'ELEMENT_DEPRECATED',
    level: 'warning',
    message: issueMessageTemplate`Tags "${'tags'}" in "${'string'}" are deprecated. Please see tag description for instructions on replacement.`,
  },
  deprecatedUnit: {
    hedCode: 'ELEMENT_DEPRECATED',
    level: 'warning',
    message: issueMessageTemplate`Tags "${'tags'}" in "${'string'}" use the deprecated units or unit modifiers "${'units'}". Please see their descriptions for instructions on replacement.`,
  },
  duplicateTag: {
    hedCode: 'TAG_EXPRESSION_REPEATED',
    level: 'error',
    message: issueMessageTemplate`Duplicate tags - "${'tags'}" in "${'string'}".`,
  },
  duplicateTagInSubstitution: {
    hedCode: 'TAG_EXPRESSION_REPEATED',
    level: 'error',
    message: issueMessageTemplate`Duplicate tags - "${'tags'}" in the annotation "${'annotation'}" of sidecar key "${'sidecarKey'}" when ${'substitution'} - "${'string'}".`,
  },
  extendedTag: {
    hedCode: 'TAG_EXTENDED',
    level: 'warning',
    message: issueMessageTemplate`Tag extensions found for ${'tags'} in "${'string'}".`,
  },
  invalidCharacter: {
    hedCode: 'CHARACTER_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid character "${'character'}" at index ${'index'} of string "${'string'}".`,
  },
  // Common semantic validation issues
  invalidTag: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid tag - "${'tag'}". ${'msg'}`,
  },
  extraSlash: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`Tag has extra slash at index ${'index'} of string "${'string'}".`,
  },
  extraBlank: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`Tag has extra blank at index ${'index'} of string "${'string'}".`,
  },
  invalidTagPrefix: {
    hedCode: 'TAG_NAMESPACE_PREFIX_INVALID',
    level: 'error',
    message: issueMessageTemplate`Either tag prefix at index ${'index'} contains non-alphabetic characters or does not have an associated schema. ${'msg'}`,
  },
  multipleUniqueTags: {
    hedCode: 'TAG_NOT_UNIQUE',
    level: 'error',
    message: issueMessageTemplate`Multiple unique "${'tag'}" tags in "${'string'}".`,
  },
  childRequired: {
    hedCode: 'TAG_REQUIRES_CHILD',
    level: 'error',
    message: issueMessageTemplate`Descendant tag required - "${'tag'}". ${'msg'}`,
  },
  valueRequired: {
    hedCode: 'TAG_REQUIRES_CHILD',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" requires a value.`,
  },
  unitClassInvalidUnit: {
    hedCode: 'UNITS_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid unit - "${'tag'}".`,
  },
  invalidValue: {
    hedCode: 'VALUE_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid placeholder value for tag "${'tag'}". ${'msg'}`,
  },
  invalidValueCharacter: {
    hedCode: 'CHARACTER_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid character "${'character'}" (${'codePoint'}) at index ${'index'} of "${'tag'}": ${'allows'}.`,
  },
  invalidPlaceholderContext: {
    hedCode: 'PLACEHOLDER_INVALID',
    level: 'error',
    message: issueMessageTemplate`"${'string'}" has "#" placeholders, which are not allowed in this context.`,
  },
  invalidSidecarPlaceholder: {
    hedCode: 'PLACEHOLDER_INVALID',
    level: 'error',
    message: issueMessageTemplate`"${'string'}" of sidecar key "${'sidecarKey'}" has an invalid # placeholder.`,
  },
  // HED 3-specific validation issues
  invalidPlaceholder: {
    hedCode: 'PLACEHOLDER_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid # placeholder - "${'tag'}".`,
  },
  missingPlaceholder: {
    hedCode: 'PLACEHOLDER_INVALID',
    level: 'error',
    message: issueMessageTemplate`HED value string "${'string'}" is missing a required # placeholder for sidecar key "${'sidecarKey'}".`,
  },
  invalidPlaceholderInDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid placeholder or missing placeholder in definition - "${'definition'}". ${'msg'}`,
  },
  invalidDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid definition - "${'definition'}". ${'msg'}`,
  },
  invalidDefinitionManager: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Invalid definition manager "${'defManager'}", usually because invalid external definitions were provided to a sidecar or tsv.`,
  },
  missingDefinitionForDef: {
    hedCode: 'DEF_INVALID',
    level: 'error',
    message: issueMessageTemplate`Def tag found for definition name "${'definition'}" does not correspond to an existing definition.`,
  },
  missingDefinitionForDefExpand: {
    hedCode: 'DEF_EXPAND_INVALID',
    level: 'error',
    message: issueMessageTemplate`Def-expand tag found for definition name "${'definition'}" does not correspond to an existing definition.`,
  },
  invalidDefinitionGroupStructure: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`The Definition or Def-expand tag "${'tag'}" in "${'tagGroup'}" has multiple top tags or more than one top group.`,
  },
  invalidDefExpandGroupStructure: {
    hedCode: 'DEF_EXPAND_INVALID',
    level: 'error',
    message: issueMessageTemplate`The Def-expand tag "${'tag'}" in "${'tagGroup'}" has multiple top tags or more than one top group.`,
  },
  invalidDefinitionForbidden: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`The Definition or Def-expand tag "${'tag'}" in "${'tagGroup'}" has other definition-related tags in subgroups.`,
  },
  uniqueTagInDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`The definition "${'definition'}" in "${'tagGroup'}" contains the tag "${'tag'}", but a definition cannot contain a tag with the unique attribute.`,
  },
  defExpandContentsInvalid: {
    hedCode: 'DEF_EXPAND_INVALID',
    level: 'error',
    message: issueMessageTemplate`Def-expand contents "${'contents'}" disagree with evaluated definition "${'defContents'}".`,
  },
  conflictingDefinitions: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition1'}" and "${'definition2'}" conflict.`,
  },
  illegalDefinitionContext: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition'}" was found in string "${'string'}" in a context where definitions are not allowed.`,
  },
  definitionInColumnEntry: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition'}" is in the sidecar entry of column "${'sidecarKey'}", which the table has. Definitions belong in an entry whose key is not a column name.`,
  },
  definitionInReferencedEntry: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition'}" is in the sidecar entry "${'sidecarKey'}", which is referenced in curly braces. Only the entry of a column can be referenced, and definitions do not belong in one.`,
  },
  definitionInMixedEntry: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition'}" is in a sidecar entry that also has the annotation "${'string'}", which is not a definition. An entry with definitions must hold only definitions.`,
  },
  illegalInExclusiveContext: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`"${'tag'}" can only appear in groups with other definitions but "${'string'}" has other types of groups or tags.`,
  },
  inactiveOnset: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`${'tag'} found for inactive onset with definition name and value "${'definition'}".`,
  },
  temporalWithWrongNumberDefs: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`${'tag'} found in tag group "${'tagGroup'}" with the wrong number of Def tags and Def-expand groups.`,
  },
  temporalWithWrongNumberOfGroups: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`${'tag'} found in tag group "${'tagGroup'}" with too many or too few inner tag groups.`,
  },
  temporalTagInNonTemporalContext: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`HED event string "${'string'}" has temporal tags on line(s) [${'tsvLine'}] in a tsv file without an onset time.`,
  },
  reservedTagInNonTemporalContext: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`HED event string "${'string'}" has timeline-only tags on line(s) [${'tsvLine'}] in a tsv file without an onset time.`,
  },
  temporalTagNoConversion: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" in HED event string "${'string'}" cannot be converted to the default units of its unit class (its unit has no conversionFactor), so it cannot be placed on the timeline.`,
  },
  temporalTagValueLimit: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`The value ${'value'} of tag "${'tag'}" is ${'relation'} value this tag may have, ${'limit'}.`,
  },
  simultaneousDuplicateEvents: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`Temporal tag group "${'tagGroup1'}" at ${'onset1'} line ${'tsvLine1'} is simultaneous with "${'tagGroup2'}" at ${'onset2'} line ${'tsvLine2'}.`,
  },
  missingTagGroup: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag(s) "${'tag'}" must appear in a tag group.`,
  },
  invalidTopLevelTagGroupTag: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" is only allowed inside of a top-level tag group, but is not at top level in "${'string'}".`,
  },
  invalidGroupTopTags: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tags "${'tags'}" cannot be at the same level in group "${'string'}".`,
  },
  tooManyGroupTopTags: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Group "${'string'}" has too many or too few tags or Def-expand groups at the top level.`,
  },
  multipleTopLevelTagGroupTags: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" found in top-level tag group where "${'otherTag'}" was already defined.`,
  },
  invalidNumberOfSubgroups: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`The tag "${'tag'}" is in a "${'string'}" with too many or too few subgroups.`,
  },
  invalidTopLevelTag: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag(s) "${'tag'}" should be in a top group in "${'string'}".`,
  },
  // Tag conversion issues
  invalidParentNode: {
    hedCode: 'TAG_EXTENSION_INVALID',
    level: 'error',
    message: issueMessageTemplate`"${'tag'}" does not have "${'parentTag'}" as its parent in the schema. ${'msg'}`,
  },
  invalidExtension: {
    hedCode: 'TAG_EXTENSION_INVALID',
    level: 'error',
    message: issueMessageTemplate`"${'tag'}" appears as an extension of "${'parentTag'}". ${'msg'}`,
  },
  emptyTagFound: {
    hedCode: 'TAG_EMPTY',
    level: 'error',
    message: issueMessageTemplate`Empty tag at index ${'index'} cannot be converted.`,
  },
  invalidTagString: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`HED string is not a string (null, undefined, or another type).`,
  },
  // Curly brace issues
  unopenedCurlyBrace: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Closing curly brace at index ${'index'} of string "${'string'}" does not have a corresponding opening curly brace. ${'msg'}`,
  },
  unclosedCurlyBrace: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Opening curly brace at index ${'index'} of string "${'string'}" does not have a corresponding closing curly brace. ${'msg'}`,
  },
  nestedCurlyBrace: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Opening curly brace at index ${'index'} of string "${'string'}" when curly brace expression is already open.`,
  },
  emptyCurlyBrace: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Curly brace expression of string "${'string'}" is empty. ${'msg'}`,
  },
  curlyBracesInDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Illegal curly brace expression "${'sidecarKey'}" found in HED string containing definition "${'definition'}".`,
  },
  curlyBracesInReservedGroup: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Illegal curly brace expression "${'splice'}" found in the "${'tag'}" tag group "${'tagGroup'}".`,
  },
  defExpandInEventContext: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Def-expand group "${'defExpandGroup'}" found in the Event-context group "${'tagGroup'}".`,
  },
  curlyBracesInHedColumn: {
    hedCode: 'CHARACTER_INVALID',
    level: 'error',
    message: issueMessageTemplate`Curly brace expression "${'string'}" found in the HED column of a TSV file.`,
  },
  recursiveCurlyBracesWithKey: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Sidecar key "${'sidecarKey'}", which has curly braces, is referred to by sidecar key "${'referrer'}", which also has curly braces.`,
  },
  undefinedCurlyBraces: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Sidecar key "${'sidecarKey'}", used in curly braces, is not mapped to a defined column.`,
  },
  // Schema issues
  invalidSchemaSpecification: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The supplied HED schema specification is invalid. Specification: ${'spec'}.`,
  },
  missingSchemaSpecification: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`No valid HED schema specification was supplied.`,
  },
  bundledSchemaLoadFailed: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not load HED schema for spec "${'spec'}" from bundled copy - "${'error'}".`,
  },
  localSchemaLoadFailed: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not load HED schema from path "${'path'}" - "${'error'}".`,
  },
  remoteSchemaLoadFailed: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not load HED schema "${'spec'}" from remote repository - "${'error'}".`,
  },
  unmatchedBaseSchema: {
    hedCode: 'TAG_NAMESPACE_PREFIX_INVALID',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" is declared to use a base schema in the dataset's schema listing, but no such schema was defined.`,
  },
  unmatchedLibrarySchema: {
    hedCode: 'TAG_NAMESPACE_PREFIX_INVALID',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" is declared to use a library schema nicknamed "${'prefix'}" in the dataset's schema listing, but no such schema was found.`,
  },
  multipleVersionsOfSameLibrarySchema: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The supplied HED schema specification is invalid because it lists ${'schema'} more than once in the namespace group with prefix "${'prefix'}".`,
  },
  nonPartneredSchemaWithAnotherSchema: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not combine a non-partnered schema and another schema with the same prefix "${'prefix'}".`,
  },
  differentWithStandard: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not merge lazy partnered schemas with different "withStandard" values: "${'versions'}".`,
  },
  lazyPartneredSchemaOverloadsStandardTag: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not merge lazy partnered schema because short tag "${'tag'}" overloads the same tag in the standard schema.`,
  },
  lazyPartneredSchemasShareTag: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Lazy partnered schemas are incompatible because they share the short tag "${'tag'}". These schemas require different prefixes.`,
  },
  lazyPartneredSchemasShareEntry: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Lazy partnered schemas are incompatible because they share the entry "${'entryName'}". These schemas require different prefixes.`,
  },
  lazyPartneredSchemasConflictingRow: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The ${'section'} row "${'key'}" of library "${'library'}" has the same key as the row of ${'other'} but different ${'fields'}. Rows of an extra section with the same key, compared without regard to case, must have the same contents.`,
  },
  lazyPartneredSchemasShareUnitInDifferentUnitClasses: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Lazy partnered schemas are incompatible because the unit "${'unit'}" is in unit class "${'unitClass'}" in one schema and in unit class "${'otherUnitClass'}" in another. These schemas require different prefixes.`,
  },
  lazyPartneredSchemaOverloadsStandardEntry: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`Could not merge lazy partnered schema because "${'entryName'}" has the name of an element or schema attribute of its standard schema partner.`,
  },
  schemaXmlNotWellFormed: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file is not well-formed XML - "${'error'}" (line ${'line'}).`,
  },
  missingSchemaSection: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file has no "${'section'}" element. Every section but the prologue, epilogue, sources, prefixes and external annotations is required, even if empty.`,
  },
  missingSchemaElementName: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file has a "${'element'}" element with an empty name or no name in ${'container'}.`,
  },
  missingSchemaHeaderVersion: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file header has no "version" attribute. The header version must be a semantic version (major.minor.patch).`,
  },
  invalidSchemaHeaderVersion: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file header version "${'version'}" is not a semantic version (major.minor.patch).`,
  },
  invalidSchemaHeaderWithStandard: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file header withStandard "${'withStandard'}" is not a semantic version (major.minor.patch).`,
  },
  unsupportedStandardSchemaVersion: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`HED standard schema version ${'version'} is not supported; the earliest supported version is 8.0.0.`,
  },
  // BIDS issues
  duplicateTsvColumn: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Column "${'column'}" appears more than once in the header of the tabular file.`,
  },
  paddedTsvColumn: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Column name ${'column'} in the header of the tabular file begins or ends with whitespace.`,
  },
  blankTsvColumn: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Column ${'position'} in the header of the tabular file has a blank name.`,
  },
  emptyTsvLine: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Line ${'line'} of the tabular file is empty; only the first line may be empty.`,
  },
  tsvCellCount: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Line ${'line'} of the tabular file has a tab-separated cell count of ${'cells'}, but the first line has a count of ${'expected'}.`,
  },
  paddedTsvValue: {
    hedCode: 'TABULAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Value ${'value'} in column "${'column'}", which has HED annotations, begins or ends with whitespace; values are used exactly as written.`,
  },
  onsetsUnordered: {
    hedCode: 'ONSETS_UNORDERED',
    level: 'warning',
    message: issueMessageTemplate`The onset ${'onset'} on line ${'tsvLine'} is earlier than an onset above it, so the rows of the timeline table are not in time order.`,
  },
  sidecarKeyMissing: {
    hedCode: 'SIDECAR_KEY_MISSING',
    level: 'warning',
    message: issueMessageTemplate`Values "${'values'}" appear for sidecar key "${'sidecarKey'}" of file "${'filePath'}", but were not defined in any associated sidecar.`,
  },
  hedUsedAsSpliceButNoTsvHed: {
    hedCode: 'SIDECAR_KEY_MISSING',
    level: 'warning',
    message: issueMessageTemplate`Key "{HED}" was referenced in sidecar for file "${'filePath'}", but this file does not have a HED column.`,
  },
  sidecarSpliceColumnMissing: {
    hedCode: 'SIDECAR_KEY_MISSING',
    level: 'warning',
    message: issueMessageTemplate`Column "${'column'}" is referenced in curly braces in a sidecar for file "${'filePath'}", but this file does not have that column.`,
  },
  illegalSidecarHedType: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`The HED data for sidecar key "${'sidecarKey'}" of file "${'filePath'}" is not either a key-value dictionary or a string.`,
  },
  illegalSidecarHedKey: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`The string 'HED' or 'n/a' was illegally used as a top-level sidecar key.`,
  },
  paddedSidecarKey: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Top-level sidecar key ${'sidecarKey'} begins or ends with whitespace.`,
  },
  paddedSidecarCategoricalKey: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`Key ${'categoricalKey'} under HED in the categorical entry "${'sidecarKey'}" begins or ends with whitespace, so it can match no column value.`,
  },
  illegalSidecarData: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`The data associated with sidecar key "${'sidecarKey'}" cannot be parsed.`,
  },
  emptySidecarCategoricalAnnotation: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`The annotation of ${'categoricalKey'} in the categorical entry "${'sidecarKey'}" is empty or only blanks; give a column value with no HED annotation the annotation "n/a".`,
  },
  illegalSidecarHedCategoricalValue: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`The string 'HED' or 'n/a' was illegally used as a sidecar categorical value for sidecar key "${'sidecarKey'}" in sidecar "${'filePath'}".`,
  },
  illegalSidecarHedDeepKey: {
    hedCode: 'SIDECAR_INVALID',
    level: 'error',
    message: issueMessageTemplate`An illegal "HED" appeared as a key below level 2 in a sidecar entry with top-level key "${'sidecarKey'}".`,
  },
  // Internal errors
  internalError: {
    hedCode: 'INTERNAL_ERROR',
    level: 'error',
    message: issueMessageTemplate`Internal error - message: "${'message'}".`,
  },
  networkReadError: {
    hedCode: 'INTERNAL_ERROR',
    level: 'error',
    message: issueMessageTemplate`I/O error when reading from network - server responded to URL "${'url'}" with HTTP status code ${'statusCode'} ${'statusText'}.`,
  },
  fileReadError: {
    hedCode: 'INTERNAL_ERROR',
    level: 'error',
    message: issueMessageTemplate`I/O error when reading file or directory "${'fileName'}" - message: "${'message'}".`,
  },
  genericError: {
    hedCode: 'INTERNAL_ERROR',
    level: 'error',
    message: (parameters) =>
      `Unknown HED error "${parameters.internalCode}" - parameters: "${JSON.stringify(parameters)}".`,
  },
}

export default issueData

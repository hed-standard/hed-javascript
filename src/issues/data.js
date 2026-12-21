/**
 * This module contains the templates for the issues.
 * @module issues/data
 */

import { issueMessageTemplate } from '../utils/string'

const issueData = {
  // Syntax issues
  parentheses: {
    hedCode: 'PARENTHESES_MISMATCH',
    level: 'error',
    message: issueMessageTemplate`Number of opening and closing parentheses are unequal. ${'opening'} opening parentheses. ${'closing'} closing parentheses.`,
  },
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
  extraCommaOrInvalid: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`Either "${'previousTag'}" contains a comma when it should not or "${'tag'}" is not a valid tag.`,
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
  childForbidden: {
    hedCode: 'TAG_INVALID',
    level: 'error',
    message: issueMessageTemplate`Child tag or value not allowed - "${'tag'}".`,
  },
  requiredPrefixMissing: {
    hedCode: 'REQUIRED_TAG_MISSING',
    level: 'warning',
    message: issueMessageTemplate`Tag with prefix "${'tagPrefix'}" is required.`,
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
  extraPlaceholder: {
    hedCode: 'PLACEHOLDER_INVALID',
    level: 'error',
    message: issueMessageTemplate`HED value string "${'string'}" has too many placeholders in sidecar key "${'sidecarKey'}".`,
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
  nestedDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Illegal nested definition in tag group for definition "${'definition'}".`,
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
  defExpandContentsInvalid: {
    hedCode: 'DEF_EXPAND_INVALID',
    level: 'error',
    message: issueMessageTemplate`Def-expand contents "${'contents'}" disagree with evaluated definition "${'defContents'}".`,
  },
  duplicateDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition'}" is declared multiple times. This instance's tag group is "${'tagGroup'}".`,
  },
  conflictingDefinitions: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition1'}" and "${'definition2'}" conflict.`,
  },
  duplicateDefinitionNames: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Definition "${'definition1'}" and "${'definition2'}" have same name but are not equivalent.`,
  },
  multipleTagGroupsInDefinition: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Multiple inner tag groups found in definition "${'definition'}".`,
  },
  illegalDefinitionGroupTag: {
    hedCode: 'DEFINITION_INVALID',
    level: 'error',
    message: issueMessageTemplate`Illegal tag "${'tag'}" in tag group for definition "${'definition'}".`,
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
  temporalWithoutInnerGroup: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`${'tag'} found without an included inner top-level tag group. This instance's tag group is "${'tagGroup'}".`,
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
  temporalWithoutDefinition: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`${'tag'} found in tag group "${'tagGroup'}" without an included definition.`,
  },
  extraTagsInTemporal: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`Extra top-level tags or tag groups found in onset, inset, or offset group "${'tagGroup'}" with definition "${'definition'}".`,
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
  duplicateTemporal: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`HED event string "${'string'}" has onset/offset/inset tags with duplicated definition "${'definition'}".`,
  },
  multipleTemporalTags: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`HED event string "${'string'}" has multiple temporal tags ${'tags'} in the same group.`,
  },
  multipleRequiresDefTags: {
    hedCode: 'TEMPORAL_TAG_ERROR',
    level: 'error',
    message: issueMessageTemplate`HED event string "${'string'}" has multiple temporal tags ${'tags'} that require a definition in the same group.`,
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
  invalidTagGroup: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`"${'tagGroup'}" has invalid group tags or invalid number of subgroups.`,
  },
  forbiddenSubgroupTags: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" in "${'string'}" cannot have tags "${'tagList'}" in a subgroup.`,
  },
  invalidTopLevelTagGroupTag: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag "${'tag'}" is only allowed inside of a top-level tag group, but is not at top level in "${'string'}".`,
  },
  invalidGroupTags: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tags "${'tags'}" in "${'string'}" cannot be in a subgroups together.`,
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
  invalidGroupTag: {
    hedCode: 'TAG_GROUP_ERROR',
    level: 'error',
    message: issueMessageTemplate`Tag(s) "${'tag'}" should be in a group in "${'string'}".`,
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
  duplicateTagsInSchema: {
    hedCode: 'SCHEMA_DUPLICATE_NODE',
    level: 'error',
    message: issueMessageTemplate`Source HED schema is invalid as it contains duplicate tags.`,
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
  curlyBracesNotAllowed: {
    hedCode: 'CHARACTER_INVALID',
    level: 'error',
    message: issueMessageTemplate`Curly brace expression not allowed in "${'string'}".`,
  },
  recursiveCurlyBraces: {
    hedCode: 'SIDECAR_BRACES_INVALID',
    level: 'error',
    message: issueMessageTemplate`Sidecar key "${'sidecarKey'}", which has curly braces, is illegally referred to by a string using curly braces.`,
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
  invalidSchema: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The HED schema is invalid - "${'error'}".`,
  },
  schemaXmlNotWellFormed: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file is not well-formed XML - "${'error'}" (line ${'line'}).`,
  },
  missingSchemaSection: {
    hedCode: 'SCHEMA_LOAD_FAILED',
    level: 'error',
    message: issueMessageTemplate`The schema file has no "${'section'}" element. Every section but sources, prefixes and external annotations is required, even if empty.`,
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

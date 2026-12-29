# Changelog

## 4.3.0 — unreleased

### Added

- Bundled HED 8.5.0 and its partnered libraries `lang_1.2.0` and
  `score_2.2.0` (hed-schemas main), so these versions load without a network
  request.
- Bundled the `mouse_1.0.0` library schema (unmerged, partnered with 8.5.0).
- `BidsFileAccessor.SUFFIXES` and `BidsFileAccessor.SPECIAL_DIRS` are declared
  in `types/index.d.ts` as `static readonly ...: readonly string[]`, as in
  hed-typescript.
- The warning ONSETS_UNORDERED (`onsetsUnordered`): a timeline table in which
  the onset of a row is earlier than an onset above it is reported once, at
  the first such row. Rows whose onset is not a number (`n/a`, empty, or other
  text) are skipped, and onsets within 1e-9 are equal (specification
  3.2.10.4, Appendix B ONSETS_UNORDERED a). Five BIDS unit tests whose tables
  are out of order on purpose now expect the warning.

### Changed

- "Merge group" is now "namespace group", the term of the HED specification
  for the schemas that a version specification lists in one namespace. The
  message of `multipleVersionsOfSameLibrarySchema`, comments and test titles
  use the new term; no code, issue name or API changes.
- Replaced action versions with hashes for security.
- Removed the custom `browserFilesAlias` configuration; the ESM build handling
  is simplified.
- The bundled partnered libraries (`lang` 1.0.0-1.2.0, `score` 1.2.0-2.2.0) are
  now their unmerged files, merged with the bundled standard partner when
  loaded. Each loads to the same schema as its merged file, and the built
  package is about 37% smaller.
- The JSON spec tests now come from the
  [hed-tests](https://github.com/hed-standard/hed-tests) repository, checked out
  as the git submodule `spec_tests/hed-tests` instead of the vendored
  `spec_tests/javascriptTests.json`. Cases this validator does not pass yet are
  skipped by name in `spec_tests/skippedTests.js`. Clone with
  `--recurse-submodules` or run `git submodule update --init` before `npm run
testSpecs`.
- The tests no longer use the `testlib` library, which hed-schemas is retiring:
  library tests use the bundled `lang` and `score` schemas, `score_1.1.0` for
  the remote-loading test, or the hed-tests test schemas loaded by path. The
  `HED_testlib_*.xml` copies under `tests/otherTestData/` are removed, as are
  three tests the hed-tests SCHEMA_LOAD_FAILED cases already cover.
- The parser and issue classes follow hed-typescript's idioms (realignment
  phases 1 and 2): `ParsedHedTag` has `value`, `splitValue`, `remainder`,
  `takesValue` and `hasUnitClass` getters (`value` is `''` and `splitValue`
  `null` for a tag without a value) and a two-argument constructor;
  `Issue.message` is computed from the parameters, which `addParameters` adds
  without overwriting (`generateMessage` is now a no-op and deprecated);
  `updateIssueParameters` is renamed `addIssueParameters` (no alias is kept);
  `BidsHedIssue` gains `toString` and `addIssueParameters`; internal
  errors are thrown as `IssueError`.
- The schema layer follows hed-typescript's layout (realignment phase 3):
  `src/schema/entries.js` and `src/schema/parser.js` are split into one file
  per class under `src/schema/entries/` and `src/schema/parser/`; `Schema`,
  `Schemas` and `SchemaXmlCollection` are renamed `HedSchema`, `HedSchemas` and
  `HedSchemaXMLCollection`; `Schema` and `Schemas` stay in `types/index.d.ts`
  as deprecated type aliases (they were never run-time exports). A
  schema attribute holds one set of properties and a `recursive` flag; every
  property a schema defines is registered (8.3.0 and later gain 13
  domain/range properties); `getSingleAttributeValue` and `getAttributeValues`
  replace `getAttributeValue`, which is kept as deprecated (see Deprecated).
  Removed with the old property model:
  `SchemaProperty.isCategoryProperty`, `isTypeProperty`, `isRoleProperty`,
  `SchemaAttribute.categoryProperty`, `typeProperty`, `roleProperties`, and
  `propertyNames`. This is not a major version change
  because the schema entry classes were never exported by the package: they
  are reachable only inside the object `buildSchemasFromVersion` returns, no
  known consumer uses the removed members, and the schema class declarations
  in `types/index.d.ts` are to be withdrawn from the public declarations before
  this release. Those declarations now match the runtime (members that never
  existed, such as `getValue` and `SchemaTag.isUnitClass`, are gone, and
  `SchemaUnitClass.units` is a `Map`). A schema that uses an undefined
  attribute or gives `rooted` two values reports `invalidSchema`
  (SCHEMA_LOAD_FAILED) instead of an internal error. `core-js-pure` is no
  longer a dependency, so building a schema in a browser needs the native
  `Set` methods (2024 browsers and later).
- A `unitClass` or `valueClass` name the schema does not define is dropped
  when the schema is built, as in hed-typescript, instead of being kept as an
  undefined entry in the tag's class list.
- Value validation reads a tag's value classes from its value-taking schema
  tag (`SchemaTag.valueClasses`) instead of the raw `valueClass` attribute,
  which is no longer kept among the tag's value attributes (as `unitClass`
  already was not).
- Realignment phase 4 (loader, BIDS layer, utils), as hed-typescript: schemas
  load through a loader class (`AbstractHedSchemaLoader` with a Node.js and a
  browser loader); the ESM build selects the browser loader and a browser
  stand-in for `BidsDirectoryAccessor` (now in its own module) through the
  `browser` field of `package.json`, so it bundles no Node.js module and no
  longer polyfills them; the BIDS classes follow hed-typescript's shapes
  (`BidsFileAccessor` takes the schema builder in its constructor,
  `OrganizedBidsCandidates`, `BidsPathOrganizer`). In the ESM build
  `BidsDirectoryAccessor.create` now throws instead of returning an empty
  dataset. The default export of `src/bids/index.js` is gone (the package
  exports were always named).
- Bundled schemas load on demand; the ESM build ships one chunk per schema.
- A schema listed twice in one namespace group, whatever the version and including
  the standard schema, is reported as `multipleVersionsOfSameLibrarySchema`
  when the version string is parsed (same SCHEMA_LOAD_FAILED code), replacing
  `schemaGroupInvalid` after loading.
- `parseHedStrings` returns `null` for the whole list when any string fails to
  parse, as hed-typescript.
- The `BidsFileAccessor` modules moved to `src/bids/accessors/` (#950):
  `datasetParser.js` -> `file.js`, `directoryAccessor.js` (and `.browser.js`)
  -> `directory.js` (and `.browser.js`), `webAccessor.js` -> `web.js`. The
  package exports only its root, so imports from `hed-validator` are unchanged.
- The packaged `reservedTags.json` is refreshed from hed-specification and now
  carries `specificationVersion` and `fileVersion`. The validator refuses
  `reservedTags.json` or `characterSets.json` (an `IssueError` with code
  `internalError` when the module loads) when its file version major number is
  not 1, as HED specification Appendix A.6.1 requires (#955).
- The packaged copies of the specification's files take the specification's
  names: `src/data/json/reserved_tags.json` and
  `src/data/json/character_sets.json` (#987). `character_sets.json` is
  refreshed from hed-specification `main`, which removed the unused set
  `numeric`.
- Unit plurals come from the specification's `unit_plurals.json`, packaged
  verbatim as `src/data/json/unit_plurals.json`, instead of being derived by
  the `pluralize` package (HED specification 3.1.4.4, #986). A unit name that
  the file lists has that plural, any other unit name has none, and a unit
  symbol has none. So `degrees-Celsius` and `millidegrees-Celsius` are now
  valid and `degree-Celsiuses` is UNITS_INVALID; `uVS` (score), which
  `pluralize` derived from the unit `uV`, is now UNITS_INVALID. A
  `unit_plurals.json` whose file version major number is not 1 is refused.
- Repeated tag expressions are compared under the case rule of HED
  specification 3.2.3 (#995): a tag extension and the name of a definition are
  compared without case, a value as written. So `Red/Blech, Red/blech`,
  `Def/MyColor, Def/mycolor` and `Def/Acc/4.5, def/acc/4.5` are now
  TAG_EXPRESSION_REPEATED, while `Label/abc, Label/ABC` stays valid. The
  `duplicateTag` message shows the compared form, with the extension or name
  lowercased.
- Definition names match without case, and identical `Definition` groups in
  one string are one definition, not a repeat (HED specification 3.2.8.1,
  DEFINITION_INVALID i; #993). `(Definition/X, (Red)), (Definition/X, (Red))`
  and definitions of `X` and `x` with the same contents are now valid;
  different contents under one name stay DEFINITION_INVALID.
- Sidecar annotations follow HED specification 3.2.9.2 (#996): a categorical
  value annotated `n/a` has an entry and contributes nothing to its row (it was
  TAG_INVALID); an empty or blank categorical annotation is SIDECAR_INVALID
  (`emptySidecarCategoricalAnnotation`); and the annotation of a value entry
  that is empty, blank or `n/a` is PLACEHOLDER_INVALID (`missingPlaceholder`;
  an empty one was INTERNAL_ERROR).
- A deprecated unit or unit modifier gives the warning ELEMENT_DEPRECATED
  (`deprecatedUnit`, #994). `SchemaUnit.modifiersUsed(value)` returns the SI
  modifiers a unit string uses, and `ParsedHedTag.deprecatedUnitElements`
  the names of a tag's deprecated unit and modifiers.
- A sidecar entry whose annotation is not a string is refused when the entry
  is read, and definitions are collected from every categorical annotation
  that parses, as in hed-typescript.
- The hed-tests submodule moved to `6dcdc18`. The ten new cases this
  validator does not pass yet are skipped in `spec_tests/skippedTests.js`,
  each naming its issue (#993, #994, #995, #996, #997); the seven for #993,
  #994, #995 and #996 are removed again.
- A sidecar annotation with curly braces is checked under rule 10 of HED
  specification 3.2.9.3 (#997): with every reference removed, and with each
  annotation of each referenced column substituted, one column at a time and
  the other references removed (a value column with its `#` unfilled; `{HED}`
  is only removed). A repeated expression in any of these is
  TAG_EXPRESSION_REPEATED in the sidecar alone (`duplicateTagInSubstitution`,
  once per annotation, naming the substitution). So `(Red, {HED}), (Red)` and
  `(Red, {color})` with an annotation `Red` of `color` are now invalid. The
  number of strings checked is the sum, not the product, of the referenced
  columns' annotations; repeats that need two columns filled at once are found
  in the assembled row. Row assembly and this check remove a reference with
  the same function, `replaceColumnReferences` in `src/parser/parseUtils.js`.
- A tag or group that holds a `#` placeholder is not a repeated expression:
  `Label/#, Label/#` can only repeat once its values are known, in the
  assembled row.
- The hed-tests submodule moved to `7169b09`. The rule-10 skips are removed;
  five new cases are skipped (namespace names without case, HED specification
  3.1.1; blanks next to a slash inside a value, TAG_INVALID b).
- A blank next to a slash inside a value is allowed (specification 3.2.2,
  TAG_INVALID b; #1009): `Description/left / right` and `Def/Note/left / right`
  are valid, and the blanks are judged by the value's class. A blank next to a
  slash of the tag path, the slash that begins the value, or the slash before
  the second part of a `Definition`, `Def` or `Def-expand` value is still
  TAG_INVALID (`Event /Sensory-event`, `Label/ abc`, `Def/Note/ left`). The
  tokenizer records these blanks and the tag converter decides once the tag is
  matched to the schema. A slash followed only by blanks before a comma or
  parenthesis (`Label/abc/ ,`, `Label/abc/,`) is TAG_INVALID, as at the end of
  the string. The hed-tests case `tag-blank-next-to-slash-in-value` is no
  longer skipped.
- Namespace names are case-insensitive (specification 3.1.1; #1007): `ts`,
  `TS` and `Ts` are one namespace, both among the entries of a version
  specification and between it and the tags of an annotation. `TS:Red` matches
  a schema listed as `ts:8.4.0`, and `ts:Red, TS:Red` is TAG_EXPRESSION_REPEATED.
  Entries whose namespaces differ only in case form one namespace group, so
  `['ts:8.5.0', 'TS:8.4.0']` fails to load (SCHEMA_LOAD_FAILED). The keys of
  `HedSchemas.schemas` and each schema's `prefix` are in lower case, and
  `HedSchemas.getSchema` ignores case; a tag's `toString()` keeps its prefix as
  typed. The four hed-tests cases skipped for this are no longer skipped.
- A definition beside other tags in an annotation is DEFINITION_INVALID
  instead of TAG_INVALID (specification 3.2.9.2; #999), as in
  `Sensory-event, (Definition/X, (Red))`. The issue `illegalInExclusiveContext`
  keeps its name and message. The hed-tests case
  `definition-invalid-beside-other-tags` is no longer skipped.
- A version specification that names a standard schema before 8.0.0 fails to
  load as SCHEMA_LOAD_FAILED, checked when the specification is read and again
  when a loaded file's header gives such a version (specification 3.1.1,
  SCHEMA_LOAD_FAILED g; #1002). The issue `deprecatedStandardSchemaVersion`
  (VERSION_DEPRECATED) is renamed `unsupportedStandardSchemaVersion`, and
  VERSION_DEPRECATED is no longer reported. `SchemasSpec.addSchemaSpec` rejects
  a prefix that is not ASCII letters only (`invalidSchemaSpecification`,
  SCHEMA_LOAD_FAILED h), as `SchemasSpec.parseVersionSpecs` already did.
- `src/data/json/reserved_tags.json` is replaced with the hed-specification
  file, in which `Event-context` requires a timeline, and the hed-tests
  submodule is moved to `b723d2b`.
- A `#` in a tag name is TAG_INVALID instead of PLACEHOLDER_INVALID
  (specification Appendix B, TAG_INVALID a and d): `Red#`, `Label#`, `Bl#ech`
  and `#/x` are tags that are not in the schema, and are reported as
  `invalidTag`. A `#` that follows a slash of its tag is still
  PLACEHOLDER_INVALID (`Label/a#b`, and `Label/#` where placeholders are not
  allowed). This includes the names the schema's value nodes are stored
  under: `Label-#` is not a tag name and is reported as `invalidTag`, not as
  an invalid value of `Label`.
- A negative `Duration` or `Delay` value is TEMPORAL_TAG_ERROR
  (`temporalTagValueLimit`; specification 3.2.8.4, Appendix B
  TEMPORAL_TAG_ERROR p). `(Duration/-3 s, (Red))` and `(Delay/-2 s, (Red))`
  were valid. The limit is the `minValue` of the tag's entry in
  `reserved_tags.json`, which with `maxValue` is new in that file; the number
  is compared as written, before any unit conversion, so `Duration/-0.5 ms`
  and `Duration/-3` are also errors. Zero is allowed. The bundled
  `src/data/json/reserved_tags.json` is the current file of the
  specification.
- An empty group is reported once. `(Red, ())` and `(((   ))), Red` gave two
  identical TAG_EMPTY issues (`emptyTagFound`) at the same index, one for the
  missing tag and one for the empty group; only the empty group is reported.
  A missing tag in a group that has other content, such as `(Red, )`, is
  still reported.
- A namespace prefix with no tag after it is TAG_EMPTY (`emptyTagFound`;
  specification 3.2.7.3, Appendix B TAG_EMPTY d). `ts:` and `Red, ts:` were
  valid, because a prefix at the end of the string was dropped; a prefix
  alone in a group, `(ts:)`, is reported again instead of being taken for an
  empty group. The message names the prefix. The hed-tests submodule is
  moved to `7389c7e`.

### Deprecated

- `SchemaUnit.isPrefixUnit`: the `unitPrefix` attribute is deprecated in the
  schema and no longer has an effect on validation, so the getter only reports
  that a unit carries the attribute. It is removed in hed-validator 5.
- `Issue.generateMessage()` does nothing (the message is computed from the
  current parameters) and is removed in hed-validator 5.0.0.
- Constructing an `Issue` without its `parameters` argument is deprecated;
  from hed-validator 5.0.0 the argument is required. `generateIssue` is
  unaffected: it still defaults the parameters to `{}`.
- The type names `Schema` and `Schemas` in `types/index.d.ts` are deprecated
  aliases of `HedSchema` and `HedSchemas` and are absent from hed-validator
  5.0.0.
- `getAttributeValue(attributeName, alwaysReturnArray)` on schema entries is
  deprecated and removed in hed-validator 5.0.0; use `getSingleAttributeValue`
  or `getAttributeValues`. It returns what it returned in 4.2.0: a single
  value unwrapped unless `alwaysReturnArray` is true, several values as an
  array.
- `ParsedHedTag.isUnitClass()` is deprecated and removed in hed-validator
  5.0.0; use the `hasUnitClass` getter, whose value it returns.
- Extra arguments to `new IssueError(issue, ...params)`, which are passed on
  to the `Error` constructor (such as `{ cause }`), are deprecated; from
  hed-validator 5.0.0 the constructor takes only the issue.

### Fixed

- A definition whose contents hold, at any level, a tag with the `unique`
  attribute, own or inherited, is DEFINITION_INVALID (the new issue
  `uniqueTagInDefinition`). It was accepted, except that `Event-context` was
  reported as TAG_GROUP_ERROR.
- Rows of the extra sections (Sources, Prefixes and External annotations)
  with the same key must have the same contents, in two partnered library
  schemas of one namespace group and in a library schema and its standard schema
  partner, also when the library is loaded alone; other contents fail to
  load with `lazyPartneredSchemasConflictingRow` (SCHEMA_LOAD_FAILED). The
  key is `source`, `prefix`, or `prefix` and `id`, compared without
  regard to case. Identical rows are kept once, as the partner's row when the
  key is the partner's; `inLibrary` and the case of the key are not
  compared. The rows a library contributes are every row of an unmerged file
  and the rows with `inLibrary`, in any capitalization, in a merged file. A
  key repeated within one schema is a compliance error of that schema, which
  loads: each of its rows is compared with the partner and the other
  libraries. Before, the extra sections were not read.
- The library name in a version specification is compared without regard to
  case: `Lang_1.1.0` loads `lang_1.1.0`, and `['lang_1.1.0', 'LANG_1.0.0']`
  lists one library twice (`multipleVersionsOfSameLibrarySchema`). A schema
  fetched from hed-schemas is read from its lowercase path.
- A merged library file whose copy of an element of its standard schema
  partner differs from the partner loads with the partner listed, in either
  order, as it loads alone; the first copy is kept and the two are not
  compared. Before, it failed with `lazyPartneredSchemasShareTag` or
  `lazyPartneredSchemasShareEntry`.
- `inLibrary` names every library that contributes a shared element, in
  lowercase and in the order of the version specification; before, only the
  first library was kept, as written. Two unmerged libraries that declare the
  same unit class or unit are both named.
- A merged library file whose copy of a schema attribute, schema property or
  unit of its standard schema partner differs from the partner loads with the
  partner listed, as it does for tags and unit classes.
- A standard schema file that writes a reserved tag in other case (`DELAY`)
  is loaded with the spelling of `reserved_tags.json`, so the checks of
  reserved tags find it.
- A value that an element gives in two attribute elements of one name is kept
  once, so a single-valued attribute such as `conversionFactor` or
  `defaultUnits` written twice no longer gives an internal error when read.
- An inherited tag, unit class or value class name that a tag already gives
  in other case is not added again, so two libraries whose tags differ only
  in that way load together.
- A "#" child that a merged library file's copy of its standard partner adds
  to a partner tag, without `inLibrary`, is part of that copy: the first copy
  is kept, so the file loads with its partner listed as it does alone. A "#"
  child that a library adds as its own is still rejected.
- A merged library file's own copy of its standard partner is used whether or
  not the standard schema is also listed, in either order, as in hed-python.
  The listed standard schema was used instead, so a file whose copy differs
  from it loaded differently when the standard was listed: with a copy that
  gives `Event` a "#" child, `Event/5` was TAG_EXTENSION_INVALID. When the
  first copy is kept and a later copy's "#" child is discarded, the tags
  below that "#" are discarded with it instead of becoming top-level tags.
- The TypeScript declaration of the `SchemaEntryManager` constructor takes the
  optional `caseInsensitive` argument.
- An onset is a number only when, with the spaces around it removed, it is a
  `numericClass` value: the numbers of the BIDS number format. `0x10` and
  `0b10` were read as 16 and 2 seconds; like `Infinity`, they now have no
  time. A tab around an onset is no longer removed.
- Unit class, value class, schema attribute and schema property names are
  compared without regard to case, where they are defined and where they are
  used (specification 3.1.5): `unitClass=TimeUnits`, `valueClass=NumericClass`
  and `{TakesValue}` now resolve. `getEntry` and `hasEntry` of those entry
  managers accept any capitalization, and their keys keep the defined
  spelling. The attribute accessors of schema entries (`hasAttribute`,
  `hasBooleanAttribute`, `getSingleAttributeValue`, `getAttributeValues`,
  `getAttributeValue`) accept any capitalization, so an attribute defined as
  `SiUnit` still marks an SI unit; `booleanAttributeNames` and
  `valueAttributeNames` keep the defined spelling. A tag or name written with
  other capitalization in two libraries of a namespace group is one element,
  which keeps the spelling of the first schema listed (specification
  3.1.2.4), whether the libraries are loaded merged or unmerged; before, a
  unit shared by such unit classes failed to load with
  `lazyPartneredSchemasShareUnitInDifferentUnitClasses`. Unit and unit
  modifier names stay case-sensitive.
- A tag's value attributes include the `isPartOf`, `relatedTag` and
  `suggestedTag` values of its ancestors, which the schema makes inherited
  (no `annotationProperty`). `Event/Experiment-control` has
  `suggestedTag` `Task-property` from `Event`, and `Sensory-event` has its own
  two values followed by `Task-property`; a `#` child inherits them too. The
  values are the tag's own first, then each ancestor's from the closest,
  without repeats, as in hed-python. No validation uses these attributes.
- A tag with a `#` child no longer inherits `extensionAllowed`: `Age` (a child
  of `Agent-trait`) had it, while hed-python gives it neither to such a tag nor
  to its `#`. No result changes, since what follows such a tag is always its
  value.
- The bundled `lang_1.2.0`, `score_2.2.0` and `mouse_1.0.0` library schemas
  are the current hed-schemas `schemas_xml_unmerged/` files. The old copies
  repeated rows of their standard partner's Sources, Prefixes and External
  annotations sections (specification Appendix B, SCHEMA_LIBRARY_INVALID h).
- A value too small for a double is compared with a `Duration` or `Delay`
  limit by its sign: `Duration/-1e-400 s` was valid because the number became
  `-0`. A long run of digits in such a value no longer slows validation: the
  number pattern took time quadratic in the number of digits.
- A string that ends inside a group whose `(` is directly before its last tag
  (`(Green`, `Red, (Green`) is PARENTHESES_MISMATCH (`unclosedParenthesis`).
  The tokenizer raised an issue name that does not exist, so the string was
  reported as INTERNAL_ERROR, and it also reported COMMA_MISSING for the
  same defect.
- A unit is always written after its value (specification 3.1.4.4, 3.2.4): the
  deprecated `unitPrefix` attribute no longer changes where a unit is looked
  for. `Quantity/$ 50` is reported as UNITS_INVALID instead of being accepted,
  and `Quantity/50 $` is valid with the ELEMENT_DEPRECATED warning instead of
  being UNITS_INVALID.
- A dummy sidecar entry may be a single HED string that holds only definitions,
  such as `{"my_defs": {"HED": "(Definition/MyDef, (Red))"}}` (specification
  3.2.8.1). It was reported as DEFINITION_INVALID; its definitions are now
  registered, and the one-placeholder rule of value entries does not apply to
  it. A string that mixes definitions with other tags is still an error.
- A definition in the sidecar entry of a column that the table has is reported
  as DEFINITION_INVALID (`definitionInColumnEntry`) whether or not a row uses
  the annotation (specification 3.2.8.1). It was reported only for a row that
  used it. The sidecar alone, or with a table that lacks the column, is valid.
- A tag with `unique` and its descendants count together, so a tag and its
  child in one event are reported as TAG_NOT_UNIQUE (specification 3.2.10.3).
- A top-level tag group holds at most one tag with `topLevelTagGroup`, a tag
  and its descendant counting as two; a second is reported as TAG_GROUP_ERROR
  (`multipleTopLevelTagGroupTags`, specification 3.2.7.2). Groups whose such
  tags are all reserved tags keep their own rules.
- A `Def-expand` group inside an `Event-context` group is reported as
  TAG_GROUP_ERROR (`defExpandInEventContext`), and `Event-context` in a table
  without an `onset` column as TAG_GROUP_ERROR
  (`reservedTagInNonTemporalContext`), specification 3.2.8.5. `Onset` there
  is still TEMPORAL_TAG_ERROR.
- A `Delay` group is checked for TAG_EXPRESSION_REPEATED at its row time plus
  the delay, as part of the event marker at that time, without the `Delay` tag
  (specification 3.2.8.4 and 3.2.10.3).
- A `Delay` group that moves is its own scope for `unique`, in HED strings,
  sidecar values and rows alike, so a unique tag in the group and another one
  outside it are no longer reported as TAG_NOT_UNIQUE; the event marker at the
  delayed time is checked instead (specification 3.2.8.4). The scope follows
  the form of the group, not the value of `Delay`, so a sidecar value with
  `Delay/# s` is scoped as the row it becomes.

- `parseHedString` reports a HED string that is not a string (such as a
  number) as `invalidTagString` (`TAG_INVALID`) instead of throwing when
  placeholders are not allowed, and the message no longer says only null or
  undefined.
- A schema with two tags of the same name, apart from case or exactly (such as
  `Mini-tag` under `Mini-tag`), loads: the first tag of the name is kept, and a
  duplicate child no longer becomes its own parent. Loading assumes that a
  schema is compliant and loads it even if it is not (hed-specification
  3.1.2.4); hed-python's schema compliance check reports the duplicate as
  `SCHEMA_DUPLICATE_NODE`. Before 4.3.0 a duplicate that differed by case was
  rejected as `duplicateTagsInSchema` (`SCHEMA_DUPLICATE_NODE`), and an exact
  duplicate could make a tag its own parent.
- The other single-schema errors that stopped a load no longer do, as above:
  an attribute the schema does not define is ignored (was `invalidSchema`,
  `SCHEMA_LOAD_FAILED`); a `rooted` attribute with several values uses the
  first (was `invalidSchema`); a top-level `#` is skipped (was an internal
  error); and a unit class, unit, unit modifier, value class, schema attribute
  or property listed twice in one schema keeps its first declaration instead
  of the last, or instead of failing as `lazyPartneredSchemasShareEntry` when
  the two declarations differ. Several libraries in one namespace are new in
  hed-specification 4.0.0, so loading a schema that used to fail is a fix.
- A unit that two library schemas of one namespace group list in different unit
  classes fails to load as `lazyPartneredSchemasShareUnitInDifferentUnitClasses`
  (`SCHEMA_LOAD_FAILED`): the unit class is the parent of a unit, and a shared
  element must have the same ancestor path in each schema (hed-specification
  3.1.2.4). It loaded, with the unit in both classes.
- An unmerged partnered library schema that declares a unit class, unit, unit
  modifier, value class or schema attribute with the name of one of its
  standard partner fails to load as `lazyPartneredSchemaOverloadsStandardEntry`
  (`SCHEMA_LOAD_FAILED`), as a tag already did
  (`lazyPartneredSchemaOverloadsStandardTag`); hed-specification 3.1.2.4 and
  7.4.1. A unit class named only to add units (no description, no attributes)
  still loads, and now adds its units instead of failing as
  `lazyPartneredSchemasShareEntry`.
- The `unmerged` header attribute is read in any case, and a library file
  marked `unmerged="False"` loads as merged instead of unmerged.
- A sidecar warning (such as `extendedTag` or `deprecatedUnit`) is reported
  once, not once for each of the two passes that `BidsHedSidecarValidator`
  makes over the annotations.
- A schema file that is well-formed XML but has no `HED` root or no `schema`
  element is reported as `localSchemaLoadFailed` (SCHEMA_LOAD_FAILED) instead of
  throwing a bare `TypeError`.
- A schema file that is not well-formed XML, or that lacks one of the sections
  `schema`, `unitClassDefinitions`, `unitModifierDefinitions`,
  `valueClassDefinitions`, `schemaAttributeDefinitions` and
  `propertyDefinitions`, fails to load with SCHEMA_LOAD_FAILED (#985); the
  message names the XML error or the section, with the new internal codes
  `schemaXmlNotWellFormed` and `missingSchemaSection`. A missing section used to
  load as if it were empty. An empty section still loads, and the sources,
  prefixes and external annotations sections may still be missing.
- Tag extensions follow specification 3.2.5 rules 5 and 6 (hed-tests
  `placeholder-invalid-after-extension`, `tag-extension-invalid-no-letter`): a
  `#` after an extension term or in place of one (`Item/Blech/#`, `Item/#`) is
  PLACEHOLDER_INVALID in a sidecar as in an events file (it was
  TAG_EXTENSION_INVALID), while `Onset/#` stays TAG_EXTENSION_INVALID; and an
  extension term must contain a letter, so `Item/Blech/3` and `Item/1-2` are
  TAG_EXTENSION_INVALID for every schema version. A letter is A-Z or a-z, or any
  Unicode letter from standard schema 8.3.0. The spec tests now use hed-tests
  54f137e.
- esbuild 0.28.1 and later work with `esbuild-plugins-node-modules-polyfill`:
  `legacy-peer-deps` is enabled in `.npmrc`.
- Improved error reporting for duplicate tags.
- `dateTimeClass` values are checked against the BIDS Datetime format (RFC 3339
  with an optional offset, hour 00-23, fraction of 1 to 6 digits) and the date
  must exist in the Gregorian calendar (hed-tests
  `value-invalid-date-time-format`).
- Compound SI units such as `m-per-s` and `m^3` take one SI modifier per
  component: `cm-per-us` and `mm^3` are valid, `kmm-per-s` is not. A
  `defaultUnits` value that is a derived form (`mA`, `kOhm` in HED 8.5.0)
  resolves to its base unit. A placeholder with `unitClass=anyUnits` (`Quantity`
  in HED 8.5.0) accepts a unit from any unit class, preferring a listed unit
  over a derived one (hed-tests `units-invalid-compound-units`,
  `units-invalid-any-units`). Conversion factors written as powers of ten
  (`10^-15`) are read as powers, not as `10e-15`.
- In a timeline file, a `Delay` or `Duration` value whose unit has no
  `conversionFactor` (such as `month` or `year`) cannot be converted to seconds
  and is reported as TEMPORAL_TAG_ERROR; `Delay` values in other time units are
  converted before being added to the onset (hed-tests
  `temporal-tag-error-delay-not-convertible`,
  `temporal-tag-error-duration-not-convertible`). A non-numeric value or an
  invalid unit remains a VALUE_INVALID or UNITS_INVALID error.
- A value column referenced in curly braces has every distinct value checked,
  even in rows whose selected template does not substitute it (hed-tests
  `bad-value-in-curly-column`).
- A column value or a `Def/Name/value` value is substituted for the `#`
  placeholder literally; a value containing `$` (such as `$5`, `$$` or `$&`)
  was treated as a JavaScript replacement pattern.
- Schema namespace groups follow specification 3.1.2.4, and the schemas of a group
  are merged while they are parsed, as in hed-typescript (`src/schema/parser.js`,
  `src/schema/init.js`): each entry-type parser runs over every schema of the
  namespace and writes into one map, so a unit class declared by several
  libraries is built once with all their units and every unit is built against
  the merged unit modifiers. An element declared by several schemas is kept once
  when the declarations are equivalent (same attributes, description, ancestor
  path and `#` child, ignoring `inLibrary` and `hedId`) and is an error
  otherwise, in the tags and in the auxiliary sections. A schema name (a library
  or the standard schema) may be listed only once per namespace group, whatever the
  versions; every library in a group must have the same standard partner; a
  listed standard schema must be that partner and becomes the base of the merged
  schema; an unpartnered library must be alone in its namespace. The
  `PartneredSchema` and `PartneredSchemaMerger` classes are gone. Schema entries
  take their `description` in the constructor; `SchemaTag` takes its parent in
  the constructor and a `SchemaValueTag` registers itself with its parent;
  `SchemaEntryManager` is immutable after construction and offers a
  `definitions` copy. Every entry has `equivalent(other)`. The issue codes are
  those of hed-typescript (`nonPartneredSchemaWithAnotherSchema`,
  `differentWithStandard`, `lazyPartneredSchemaOverloadsStandardTag`,
  `lazyPartneredSchemasShareTag`, `lazyPartneredSchemasShareEntry`) plus
  `schemaGroupInvalid` for a repeated schema name, all SCHEMA_LOAD_FAILED.
  Fixes the hed-tests SCHEMA_LOAD_FAILED cases, including a crash when loading
  an unpartnered library schema with an empty definitions section.
- `HED_RUN_SKIPPED=1 npm run testSpecs` runs the cases listed in
  `spec_tests/skippedTests.js` instead of skipping them. One case is skipped at
  hed-tests 07ac29a: `temporal-tag-error-delay-with-anchored-marker`, whose
  string tests expect a lone `Inset` and a lone `Offset` to pass.
- `src/data/json/reservedTags.json` is a verbatim copy of the
  `reserved_tags.json` that the HED specification publishes (section 3.2.8,
  Appendix A.6); the new `reserved_tags.yml` workflow fails when it drifts from
  hed-specification main. Its rules apply in every standard schema version:
  - each reserved-tag group is checked against one governing row: `Delay` beside
    `Onset`, `Offset`, `Inset` or `Duration` is secondary, and a `Delay` alone
    needs exactly one inner group, so `(Delay/3 s)` is TEMPORAL_TAG_ERROR;
  - a wrong anchor or number of inner groups carries the row's code
    (TEMPORAL_TAG_ERROR for the temporal tags), a top-level tag the row does
    not allow stays TAG_GROUP_ERROR;
  - in a sidecar, a group holding a `{column}` splice is checked for its anchor
    and its minimum of inner groups on the assembled annotation, so
    `(Duration/3 s, {other})` is valid when `{other}` supplies the group;
  - a `{column}` inside an `Event-context` group is TAG_GROUP_ERROR;
  - `Definition/MyDef/3` is DEFINITION_INVALID (only `#` may follow the name);
  - a bare `Delay` or `Duration` is TAG_REQUIRES_CHILD in schemas without
    `requireChild` on them (8.0.0 to 8.2.0);
  - a `Def-expand` group with extra tags is DEF_EXPAND_INVALID;
  - in HED 8.0.0, whose time units have no `conversionFactor`, a timeline
    `Delay` or `Duration` in `s`, `second`, `seconds` or no unit converts as is;
    `ms` or `minute` is still TEMPORAL_TAG_ERROR.

  The dead `ReservedChecker.checkNonTopGroups` is removed (hed-tests e2753fb).

- A column name repeated in the header of a TSV file is TABULAR_INVALID, one
  error per repeated name, and the file is not validated further
  (specification 3.2.10; #896; hed-tests
  `tabular-invalid-duplicate-column-name`). `parseTSV` and `convertParsedTSVData` merged
  the repeated columns into one array, misaligning every row, and the merged
  annotations surfaced as a misleading TAG_EXPRESSION_REPEATED or not at all;
  they now keep only the first column of a repeated name. The new
  `findDuplicateHeaders` export returns the repeated names, and `BidsTsvFile`
  has a `duplicateColumns` property.
- Column names and top-level sidecar keys are no longer trimmed: they are used
  exactly as written (specification 3.2.10). A column name that begins or ends
  with a blank, tab, LF or CR is TABULAR_INVALID (b), a blank column name is
  TABULAR_INVALID (c), and a top-level sidecar key that begins or ends with one
  of those characters is SIDECAR_INVALID (d), with or without a `"HED"` entry
  (hed-tests `tabular-invalid-column-name-whitespace`,
  `tabular-invalid-blank-column-name`, `sidecar-invalid-key-whitespace`). The
  header is reported padded names first, then blank names by column position,
  then repeated names, and the file is not validated further; a padded or blank
  name is not also counted as a repeat. Before, `HED ` silently became the HED
  column, `trial` beside `trial ` was reported as a repeat, and a blank name was
  not reported. `BidsTsvFile` has `paddedColumns` and `blankColumns` properties,
  checked for text, `Map` and `{headers, rows}` input alike. A file whose only
  HED column is a padded `HED` is still validated, so its header is reported.
  Cell values are trimmed as before.
- The column names of `Map` and `{headers, rows}` TSV input are converted to
  text, as in a text file: a whole number is written without a decimal point
  (`1` and `1.0` become `"1"`), and `null`, `undefined` or `NaN` becomes `""`,
  a blank name. So `1` beside `"1"` is a repeated name, a numeric name matches
  the sidecar key `"1"`, and a `null` name no longer throws a TypeError.
- Cell values are no longer trimmed: they are used exactly as written
  (specification 3.2.9.1), as `Map` and `{headers, rows}` input already were.
  A value that begins or ends with a blank, tab, LF or CR in a column with
  HED annotations is TABULAR_INVALID (`paddedTsvValue`, specification 3.2.10.2,
  hed-tests `tabular-invalid-value-whitespace`), reported once per distinct
  value at its first line, before the HED column and assembly, and the file is
  not validated further; a value of only blanks and `n/a ` count, `''` and
  `n/a` are missing values, and the HED column is not checked. A key under
  `"HED"` in a categorical sidecar entry that begins or ends with one of those
  characters is SIDECAR_INVALID (`paddedSidecarCategoricalKey`, hed-tests
  `sidecar-invalid-value-key-whitespace`). Before, `go ` was trimmed to `go`
  and annotated silently. A HED-column cell such as `n/a ` or a blanks-only cell
  is still a missing value (`isMissingTsvValue`). A data line is a row and its
  cells are checked, whether or not it holds a tab: ` \t` is a row, and so is a
  line of one blank (a one-column table has no wrong cell count). An empty line
  is reported, not skipped (see the line rules below). Onsets are grouped
  without their surrounding whitespace when duplicate tags across rows are
  checked, so `19` with or without blanks around it is one onset. A categorical
  value with no key in a column whose annotation holds a `{column}` splice is
  SIDECAR_KEY_MISSING, as in other columns; it was an INTERNAL_ERROR.
- The line rules of a tabular file (specification 3.2.10, as in hed-typescript,
  hed-tests `tabular-invalid-blank-column-name`, `tabular-invalid-empty-line`
  and `tabular-invalid-cell-count`): the header is always line 1, so an empty
  first line is one blank column name (`blankTsvColumn`) instead of being
  skipped. One line break at the end of the contents is not a line; any other
  empty line is TABULAR_INVALID (`emptyTsvLine`), and a line whose number of
  tab-separated cells differs from line 1 is TABULAR_INVALID (`tsvCellCount`).
  Each offending line is reported with its `tsvLine`, in line order, after any
  header problem and before the sidecar is checked, and the rows are not
  validated further. `{headers, rows}` input is checked too (`rows[0]` is the
  header row; a row with no cells is an empty line); `Map` input has no rows to
  check. `BidsTsvFile` has the new fields `emptyLines` and `badCellCounts`.
  These checks run only on a file that carries HED: a column or sidecar entry
  named `HED`, or a cell of the first non-empty line of text data that is `HED`
  once trimmed, so an empty first line does not hide the HED column. A blank
  column name alone does not.
- A partnered library loaded from its unmerged file now gives the same schema
  as its merged file:
  - its elements carry `inLibrary`, so redeclaring a tag of the standard partner
    is rejected as in the merged form (#923);
  - a tag placed by `rooted` inherits its anchor's attributes, such as
    `extensionAllowed` (#924);
  - a library loaded without a listed standard schema keeps its own name and
    version instead of its partner's (#925).

  `tests/otherTests/unmergedSchemas.spec.js` compares both forms of every
  partnered hed-tests library (#676).

- Value characters follow the specification's `character_sets.json`, copied
  verbatim to `src/data/json/characterSets.json` (the new
  `character_sets.yml` workflow checks the copy); `classRegex.json` is gone.
  - From HED 8.5.0, a value class's own `allowedCharacter` declaration defines
    its characters, so a library class such as testaux `auxClass` (`letters`)
    no longer accepts any value; before 8.5.0 the file's per-version defaults
    apply (#884).
  - A value whose placeholder declares no value class is checked against
    `value-text` (#886).
  - A character a class does not allow is CHARACTER_INVALID, naming the
    character, its code point, its index and what the class allows (#885); a
    broken whole-value rule (numericClass, dateTimeClass) stays VALUE_INVALID.
  - The characters no HED string may contain come from the file.
  - Before HED 8.3.0, a non-ASCII character is allowed only where the value
    class allows it, so `Label/café` is CHARACTER_INVALID under 8.2.0.
- `ParsedHedTag.unitClasses` was always empty; `parseHedStrings` ignored its
  `fullValidation` argument; `ParsedHedGroup.subParsedGroupIterator(tagName)`
  yielded every group instead of those with the named tag; the sidecar
  validator's second error check never stopped validation before the
  full-validation pass; and an internal error during `BidsDataset.create` was
  reported as a plain object without a severity instead of a `BidsHedIssue`
  (it keeps its location, the dataset root or `Uploaded files`).
- A file that could not be read or parsed during BIDS dataset creation is named
  in its I/O error message; the file name was blank. Definition and placeholder
  issues found in a sidecar now carry its file path, as other sidecar issues
  do.
- Comparing two declarations of a schema entry joined attribute values with
  `|`, so `["a|b", "c"]` matched `["a", "b|c"]`; values are now compared item
  by item.
- `BidsWebAccessor` took the dataset root from the first uploaded file whose
  path ended in `dataset_description.json`, so a derivative description (or a
  `my_dataset_description.json`) uploaded before the raw one became the root
  and the raw files were dropped. The root is now the directory of the
  shallowest file named exactly `dataset_description.json`. A file whose
  `File.text()` rejects now reads as `null`, giving a file read error instead
  of rejecting the whole validation.
- An `Inset` or a second `Offset` after the `Offset` of its event was ignored;
  it is now TEMPORAL_TAG_ERROR (`inactiveOnset`), since only a new `Onset` can
  follow an `Offset` (specification 3.2.8.3, Appendix B TEMPORAL_TAG_ERROR g
  and j; #1000). The hed-tests case `temporal-tag-error-inset-outside-its-event`
  is no longer skipped.
- Rows of a timeline table were joined into one event marker by the text of
  their onsets, so `1.0` and `1.00` were checked apart and two `n/a` rows
  together. Rows whose onsets are equal as numbers are now joined, within
  1e-9 as in hed-python, and an `n/a` row is never joined (specification
  3.2.10.4; #1001).
- A row with an empty `onset` cell was read as time 0 when its `Onset`,
  `Offset`, `Inset` or `Delay` group was checked, since `Number('')` is 0. An
  empty or blank onset now means the row has no time, as `n/a` does, and these
  tags there are TEMPORAL_TAG_ERROR (`temporalTagInNonTemporalContext`;
  specification 3.2.10.4, Appendix B TEMPORAL_TAG_ERROR o).

### Dependencies

- `pluralize` is no longer a dependency (#986).
- `js-yaml` upgraded to 4.2.0 or later to address a security vulnerability.
- TypeScript is installed as in hed-typescript: version 7 as `@typescript/native`
  (provides `tsc`) and version 6 as `typescript` (used by TypeDoc), so the
  documentation workflow no longer downgrades TypeScript before running TypeDoc.

## 4.2.0 — 2026-05-18

### Added

- `BidsWebAccessor` — a new browser-compatible BIDS file accessor that
  reads dataset files from browser `File` objects provided via an
  `<input webkitdirectory>` element or drag-and-drop upload. Schema loading is
  performed via remote HTTPS fetching. This enables in-browser BIDS/HED
  validation without a server. ([#718])

- Tests for `BidsWebAccessor` covering core accessor behavior. ([#718])

- The main package is now fully browser-friendly via its ESM build
  (`dist/esm/index.js`). The `exports` map exposes both `browser` and
  `import` conditions pointing to the ESM bundle. ([#719])

### Changed

- The browser UI application (`browser/`) has been removed from this package
  and moved to a dedicated repository:
  [hed-standard/hed-web](https://github.com/hed-standard/hed-web). ([#721])

- CI GitHub Actions: the `deploy-pages` workflow now deploys documentation
  only; browser app build steps have been removed. ([#720])

- Bundling refactored for better ESM/browser compatibility (stage 1). ([#719])

- `ts-jest` removed from dev dependencies; TypeScript upgraded to 6.0.2, then
  6.0.3. ([#697])

- `tsconfig.json` handling revised to address TypeScript 6.x deprecations. ([#692])

- README updated to reflect separation of browser interface into `hed-web`. ([#721])

### Fixed

- Picomatch security vulnerability addressed. ([#692])

- CI workflow permissions tightened to reduce attack surface. ([#692])

### Dependencies

- `fast-xml-parser` updated through 5.5.8 → 5.8.0 ([#728], [#732])
- `fast-xml-builder` updated 1.1.5 → 1.2.0 ([#722])
- `eslint` updated through 10.1.0 → 10.4.0 ([#730])
- `@babel/preset-env` updated 7.29.0 → 7.29.5 ([#724])
- `@babel/plugin-transform-modules-systemjs` updated 7.29.0 → 7.29.4 ([#723])
- `jest` / `jest-environment-node` / `@jest/globals` updated 30.3.0 → 30.4.2 ([#725], [#727], [#734])
- `semver` updated 7.7.4 → 7.8.0 ([#726])
- `tsx` updated 4.21.0 → 4.22.2 ([#731])
- `globals` updated 17.4.0 → 17.6.0
- `prettier` updated 3.8.1 → 3.8.3
- `typedoc` updated 0.28.18 → 0.28.19
- `@types/node` updated 25.5.0 → 25.9.0 ([#733])
- `typescript` updated 6.0.2 → 6.0.3
- `actions/deploy-pages` updated 4 → 5
- `actions/upload-pages-artifact` updated 4 → 5

[#692]: https://github.com/hed-standard/hed-javascript/pull/692
[#697]: https://github.com/hed-standard/hed-javascript/pull/697
[#718]: https://github.com/hed-standard/hed-javascript/pull/718
[#719]: https://github.com/hed-standard/hed-javascript/pull/719
[#720]: https://github.com/hed-standard/hed-javascript/pull/720
[#721]: https://github.com/hed-standard/hed-javascript/pull/721
[#722]: https://github.com/hed-standard/hed-javascript/pull/722
[#723]: https://github.com/hed-standard/hed-javascript/pull/723
[#724]: https://github.com/hed-standard/hed-javascript/pull/724
[#725]: https://github.com/hed-standard/hed-javascript/pull/725
[#726]: https://github.com/hed-standard/hed-javascript/pull/726
[#727]: https://github.com/hed-standard/hed-javascript/pull/727
[#728]: https://github.com/hed-standard/hed-javascript/pull/728
[#730]: https://github.com/hed-standard/hed-javascript/pull/730
[#731]: https://github.com/hed-standard/hed-javascript/pull/731
[#732]: https://github.com/hed-standard/hed-javascript/pull/732
[#733]: https://github.com/hed-standard/hed-javascript/pull/733
[#734]: https://github.com/hed-standard/hed-javascript/pull/734

---

## 4.1.4 — 2025-08-11

### Changed

- Replaced the `xml2js` XML parser with `fast-xml-parser`. `xml2js` was
  causing multiple downstream build issues as well as problems in this package
  itself.

- Simplified and refactored schema XML parsing code: merged the mini-XPath
  parser into the main parser class and refactored several methods.

- CI GitHub Actions updated to use OpenID Connect for npm publishing instead
  of long-lived access tokens.

- Package `repository` URL shortened to canonical short form in
  `package.json`.

- Type test infrastructure: added a Unix shell script for running type tests
  locally; switched to standard Bourne shell.

---

## 4.1.3 — 2025-08-11

### Changed

- Merged the ESM build configurations, which had been split in 4.1.0, using
  the browser configuration as the base. This resolves remaining build issues
  introduced by the split. ([#527])

- Updated test configuration for compatibility with Node 22.

[#527]: https://github.com/hed-standard/hed-javascript/pull/527

---

## 4.1.2 — 2025-08-09

### Changed

- Replaced the `cross-fetch` polyfill with Node's built-in `fetch`. As a
  result the minimum Node.js version has been bumped from 18 to 22. ([#526])

- JSON spec tests are now excluded from the default `npm test` run; they only
  execute via `npm run testSpecs`. ([#526])

[#526]: https://github.com/hed-standard/hed-javascript/pull/526

---

## 4.1.1 — 2025-08-09

This patch release fixes type declaration issues discovered in 4.1.0.

### Fixed

- TypeScript type declarations corrected to match the intended public interface
  and the BIDS validator integration code. ([#524])

- Potential null-pointer dereferences in `BidsFile` subclasses fixed. ([#524])

- Windows CR-LF line endings converted to Unix LF throughout the repository.
  ([#525])

[#524]: https://github.com/hed-standard/hed-javascript/pull/524
[#525]: https://github.com/hed-standard/hed-javascript/pull/525

---

## 4.1.0 — 2025-08-05

### Added

- Initial browser-based HED validation application (`browser/`): dataset
  upload, sidecar merging, and JSON validation; interface elements including
  validation buttons, clear/reset, and issue-report download; full support for
  both web and filesystem workflows. ([#400], [#403], [#416], [#417])

- TypeScript type declarations (`types/index.d.ts`) for the public API. ([#496])

- Scripts for local type testing:
  `scripts/test-types-local-windows.ps1`,
  `scripts/test-types-local-unix.sh`, and
  `scripts/test-types-local.js`. ([#496])

- Bundled HED schemas expanded: now includes HED 8.4.0 and other current
  schema versions, with proper access across environments. ([#381], [#443],
  [#496])

- Static factory methods on BIDS file classes for constructing objects directly
  from file paths. ([#384], [#397])

- Jekyll-based GitHub Pages site hosting the TypeDoc API documentation and the
  browser validator. ([#426], [#428])

### Changed

- TypeDoc API documentation reorganized and enhanced. ([#426], [#428], [#436])

- Test framework split into separate paths for Node and browser environments.
  ([#344], [#445], [#446])

- Code coverage configuration moved from Code Climate to Qlty. ([#520])

- GitHub Actions CI workflows updated: added browser test automation and
  stabilized the deployment flow. ([#344], [#445], [#446])

- Internal file-loading, schema-parsing, and environment-separation code
  reorganized. ([#468], [#510])

- Tokenizer and sidecar context-based error reporting improved. ([#468])

- Legacy dependencies removed; Jest and Vite configurations improved.

### Dependencies

- `eslint` updated 9.22.0 → 9.31.0
- `typedoc` updated 0.28.0 → 0.28.7
- `typescript` updated 5.8.2 → 5.8.3
- `jest` updated 29.7.0 → 30.0.5
- `prettier` updated 3.5.3 → 3.6.2
- `esbuild` updated 0.25.1 → 0.25.8
- Related plugins (`eslint-plugin-prettier`, `eslint-config-prettier`, etc.)
  updated accordingly

[#344]: https://github.com/hed-standard/hed-javascript/pull/344
[#381]: https://github.com/hed-standard/hed-javascript/pull/381
[#384]: https://github.com/hed-standard/hed-javascript/pull/384
[#397]: https://github.com/hed-standard/hed-javascript/pull/397
[#400]: https://github.com/hed-standard/hed-javascript/pull/400
[#403]: https://github.com/hed-standard/hed-javascript/pull/403
[#416]: https://github.com/hed-standard/hed-javascript/pull/416
[#417]: https://github.com/hed-standard/hed-javascript/pull/417
[#426]: https://github.com/hed-standard/hed-javascript/pull/426
[#428]: https://github.com/hed-standard/hed-javascript/pull/428
[#436]: https://github.com/hed-standard/hed-javascript/pull/436
[#443]: https://github.com/hed-standard/hed-javascript/pull/443
[#445]: https://github.com/hed-standard/hed-javascript/pull/445
[#446]: https://github.com/hed-standard/hed-javascript/pull/446
[#468]: https://github.com/hed-standard/hed-javascript/pull/468
[#496]: https://github.com/hed-standard/hed-javascript/pull/496
[#510]: https://github.com/hed-standard/hed-javascript/pull/510
[#520]: https://github.com/hed-standard/hed-javascript/pull/520

---

## 4.0.1 — 2025-03-17

### Fixed

- Fixed a bug in which top-level tags used inside column splices were not
  correctly validated as part of a group when appearing in sidecars. ([#321],
  [#322], [#324])

- Added a stronger validity check for spliced group issues. ([#326])

- Added tests for `n/a` handling in the onset column. ([#319])

### Changed

- Private fields and methods reverted from JavaScript `#`-prefix syntax back
  to underscore-prefix convention, due to a lack of tool support for the
  number-sign syntax.

- GitHub Actions test configuration restructured. ([#323])

- Code Climate issues addressed. ([#320])

### Dependencies

- `esbuild` updated 0.25.0 → 0.25.1 ([#316])
- `eslint` / `@eslint/js` updated 9.21.0 → 9.22.0 ([#313], [#314])
- `eslint-config-prettier` updated 10.0.2 → 10.1.1 ([#317])
- `pretty-quick` updated 4.0.0 → 4.1.1 ([#315])
- `typedoc` updated 0.27.9 → 0.28.0 ([#325])

[#313]: https://github.com/hed-standard/hed-javascript/pull/313
[#314]: https://github.com/hed-standard/hed-javascript/pull/314
[#315]: https://github.com/hed-standard/hed-javascript/pull/315
[#316]: https://github.com/hed-standard/hed-javascript/pull/316
[#317]: https://github.com/hed-standard/hed-javascript/pull/317
[#319]: https://github.com/hed-standard/hed-javascript/pull/319
[#320]: https://github.com/hed-standard/hed-javascript/pull/320
[#321]: https://github.com/hed-standard/hed-javascript/issues/321
[#322]: https://github.com/hed-standard/hed-javascript/pull/322
[#323]: https://github.com/hed-standard/hed-javascript/pull/323
[#324]: https://github.com/hed-standard/hed-javascript/pull/324
[#325]: https://github.com/hed-standard/hed-javascript/pull/325
[#326]: https://github.com/hed-standard/hed-javascript/pull/326

---

## 4.0.0 — 2025-03-08

This is the fourth major version of `hed-validator` — a substantial rewrite of
the code and public interface. It delivers full compliance with the current
HED-3G specification and correct implementation of definition and temporal tag
validation, which were not properly implemented in earlier versions.

> **Note:** This release was inadvertently published to npm as version 5.0.0 due
> to a typo. That npm release has been pulled. Use v4.0.0.

### Added

- Complete new validation pipeline: tokenizer, splitter, parser, and tag
  converter rewritten from scratch with HED-3G compliance. ([#208], [#212],
  [#213], [#219], [#227])

- Object-based JSON test datasets replacing the previous inline JavaScript
  test cases; test data separated from test scripts. ([#208], [#209], [#210],
  [#220])

- JSON-based spec tests shared with the Python HED validator, run as a
  separate GitHub Actions workflow. ([#236], [#275])

- Full support for definition and temporal tag validation: `Definition`,
  `Onset`, `Offset`, `Duration`, and `Delay` tags handled correctly,
  including duplicate-onset detection. ([#225], [#226], [#228], [#237],
  [#238], [#239], [#243])

- Warning support added alongside errors: `deprecated` and `extension`
  warnings, missing sidecar key warnings. ([#293], [#294], [#295])

- Bundled Score 2.0.0 schema data. ([#204], [#302])

- `esbuild` build producing `dist/commonjs/` and `dist/esm/` outputs. ([#267])

- Dependabot configuration for automated dependency updates. ([#254])

- JSON spec test support extended to handle multi-schema versions. ([#276])

### Changed

- **Public API redesigned.** The previous APIs giving direct access to
  parsing, schema-loading, and validation internals have been removed. The
  dataset-level validation API (`BidsDataset`) has also been removed due to
  performance issues with large datasets. ([#279])

  The public API is:
  - `BidsSidecar` — JSON sidecar files
  - `BidsJsonFile` — non-sidecar JSON files (e.g. `dataset_description.json`)
  - `BidsTsvFile` — TSV event files
  - `BidsHedIssue` — issue objects type-compatible with the BIDS `Issue` type
  - `buildBidsSchemas(datasetDescription)` — async function returning a
    `Schemas` object (opaque to callers) from a `BidsJsonFile` of
    `dataset_description.json`
  - Validation is performed by calling `.validate(schemas)` on any `BidsFile`
    subclass

- Source code reorganized under `src/`, with issues moved to `src/issues/`.
  ([#248], [#251])

- Validation now stops at the first error found rather than attempting to
  collect all errors, reducing spurious cascading error messages.

- Issue handling revamped: `IssueError` used throughout; special issue
  parameters moved to a static `Map`. ([#287], [#288], [#311])

- Error codes updated and aligned with the HED spec. ([#288])

- `BidsFile` constructor parameter order changed: file object before data
  arguments. ([#285])

- `BidsFile` constructor signatures finalized for BIDS validator
  compatibility. ([#301], [#310])

- Private fields on `SchemaTag` converted to use setters. ([#241])

- Documentation (JSDoc) corrected and improved; sphinx-js removed due to
  security issues; TypeDoc adopted. ([#245], [#246], [#247], [#249], [#250])

- Unused code removed: `RegexClass`, skipped tests, legacy dependencies.
  ([#244], [#252])

- husky configuration updated. ([#309])

- Date-time value class parsing corrected to avoid confusion with namespace
  syntax. ([#272])

### Removed

- HED version 2 support removed entirely. ([#216])

- Syntax-only validation mode removed.

- `BidsDataset` and whole-dataset validation API removed. ([#279])

- `sphinx` and `sphinx-js` dev dependencies removed. ([#249], [#250])

### Dependencies

- `typedoc` updated 0.25.13 → 0.27.9 ([#255])
- `typescript` updated 5.4.5 → 5.8.2 ([#260], [#305])
- `eslint` updated 8.22.0 → 9.22.0 ([#261], then incrementally)
- `prettier` updated 3.2.5 → 3.5.3 ([#266], [#282], [#291], [#298], [#307])
- `esbuild` updated 0.20.2 → 0.25.0 ([#267], [#284])
- `semver` updated 7.6.0 → 7.7.1 ([#257], [#277], [#289])
- `globals` updated 15.14.0 → 16.0.0 ([#290], [#308])
- `husky` updated 9.0.11 → 9.1.7 ([#256])
- `cross-fetch` updated 4.0.0 → 4.1.0 ([#259])
- `unicode-name` updated 1.0.2 → 1.0.4 ([#262])
- `date-fns` updated 3.6.0 → 4.1.0 ([#264])
- `date-and-time` updated 3.1.1 → 3.6.0 ([#265])
- `eslint-config-prettier` updated 9.1.0 → 10.0.2 ([#258])
- `eslint-plugin-prettier` updated 5.1.3 → 5.2.3 ([#263])

[#204]: https://github.com/hed-standard/hed-javascript/pull/204
[#208]: https://github.com/hed-standard/hed-javascript/pull/208
[#209]: https://github.com/hed-standard/hed-javascript/pull/209
[#210]: https://github.com/hed-standard/hed-javascript/pull/210
[#212]: https://github.com/hed-standard/hed-javascript/pull/212
[#213]: https://github.com/hed-standard/hed-javascript/pull/213
[#216]: https://github.com/hed-standard/hed-javascript/pull/216
[#219]: https://github.com/hed-standard/hed-javascript/pull/219
[#220]: https://github.com/hed-standard/hed-javascript/pull/220
[#225]: https://github.com/hed-standard/hed-javascript/pull/225
[#226]: https://github.com/hed-standard/hed-javascript/pull/226
[#227]: https://github.com/hed-standard/hed-javascript/pull/227
[#228]: https://github.com/hed-standard/hed-javascript/pull/228
[#236]: https://github.com/hed-standard/hed-javascript/pull/236
[#237]: https://github.com/hed-standard/hed-javascript/pull/237
[#238]: https://github.com/hed-standard/hed-javascript/pull/238
[#239]: https://github.com/hed-standard/hed-javascript/pull/239
[#241]: https://github.com/hed-standard/hed-javascript/pull/241
[#243]: https://github.com/hed-standard/hed-javascript/pull/243
[#244]: https://github.com/hed-standard/hed-javascript/pull/244
[#245]: https://github.com/hed-standard/hed-javascript/pull/245
[#246]: https://github.com/hed-standard/hed-javascript/pull/246
[#247]: https://github.com/hed-standard/hed-javascript/pull/247
[#248]: https://github.com/hed-standard/hed-javascript/pull/248
[#249]: https://github.com/hed-standard/hed-javascript/pull/249
[#250]: https://github.com/hed-standard/hed-javascript/pull/250
[#251]: https://github.com/hed-standard/hed-javascript/pull/251
[#252]: https://github.com/hed-standard/hed-javascript/pull/252
[#254]: https://github.com/hed-standard/hed-javascript/pull/254
[#255]: https://github.com/hed-standard/hed-javascript/pull/255
[#256]: https://github.com/hed-standard/hed-javascript/pull/256
[#257]: https://github.com/hed-standard/hed-javascript/pull/257
[#258]: https://github.com/hed-standard/hed-javascript/pull/258
[#259]: https://github.com/hed-standard/hed-javascript/pull/259
[#260]: https://github.com/hed-standard/hed-javascript/pull/260
[#261]: https://github.com/hed-standard/hed-javascript/pull/261
[#262]: https://github.com/hed-standard/hed-javascript/pull/262
[#263]: https://github.com/hed-standard/hed-javascript/pull/263
[#264]: https://github.com/hed-standard/hed-javascript/pull/264
[#265]: https://github.com/hed-standard/hed-javascript/pull/265
[#266]: https://github.com/hed-standard/hed-javascript/pull/266
[#267]: https://github.com/hed-standard/hed-javascript/pull/267
[#272]: https://github.com/hed-standard/hed-javascript/pull/272
[#275]: https://github.com/hed-standard/hed-javascript/pull/275
[#276]: https://github.com/hed-standard/hed-javascript/pull/276
[#277]: https://github.com/hed-standard/hed-javascript/pull/277
[#279]: https://github.com/hed-standard/hed-javascript/pull/279
[#282]: https://github.com/hed-standard/hed-javascript/pull/282
[#284]: https://github.com/hed-standard/hed-javascript/pull/284
[#285]: https://github.com/hed-standard/hed-javascript/pull/285
[#287]: https://github.com/hed-standard/hed-javascript/pull/287
[#288]: https://github.com/hed-standard/hed-javascript/pull/288
[#289]: https://github.com/hed-standard/hed-javascript/pull/289
[#290]: https://github.com/hed-standard/hed-javascript/pull/290
[#291]: https://github.com/hed-standard/hed-javascript/pull/291
[#293]: https://github.com/hed-standard/hed-javascript/pull/293
[#294]: https://github.com/hed-standard/hed-javascript/pull/294
[#295]: https://github.com/hed-standard/hed-javascript/pull/295
[#298]: https://github.com/hed-standard/hed-javascript/pull/298
[#301]: https://github.com/hed-standard/hed-javascript/pull/301
[#302]: https://github.com/hed-standard/hed-javascript/pull/302
[#305]: https://github.com/hed-standard/hed-javascript/pull/305
[#307]: https://github.com/hed-standard/hed-javascript/pull/307
[#308]: https://github.com/hed-standard/hed-javascript/pull/308
[#309]: https://github.com/hed-standard/hed-javascript/pull/309
[#310]: https://github.com/hed-standard/hed-javascript/pull/310
[#311]: https://github.com/hed-standard/hed-javascript/pull/311

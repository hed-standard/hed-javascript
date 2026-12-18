import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import chai from 'chai'
const assert = chai.assert
import { beforeAll, describe, it } from '@jest/globals'

import { generateIssue } from '../../src/issues/issues'
import { buildSchemas, buildSchemasFromVersion } from '../../src/schema/init'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { buildBidsSchemas } from '../../src/bids/schema'
import { BidsJsonFile } from '../../src/bids/index.js'
import { IssueError } from '../../src/issues/issues.js'
import { getLocalSchemaVersions } from '../../src/schema/config.js'
import { parseStandaloneString } from '../../src/parser/parser.js'

const testSchemasDir = 'spec_tests/hed-tests/json_test_data/test_schemas/hedxml'

describe('HED schemas', () => {
  describe('Schema loading', () => {
    describe('Bundled HED schemas', () => {
      it('a standard schema can be loaded from locally stored schema', async () => {
        const spec1 = new SchemaSpec('', '8.0.0', '', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1)

        const hedSchemas = await buildSchemas(specs)

        assert.strictEqual(hedSchemas.baseSchema.version, spec1.version, 'Schema has wrong version number')
      })

      it('a library schema can be loaded from locally stored schema', async () => {
        const spec1 = new SchemaSpec('', '1.1.0', 'lang', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1)

        const hedSchemas = await buildSchemas(specs)

        assert.strictEqual(hedSchemas.baseSchema.version, spec1.version, 'Schema has wrong version number')
        assert.strictEqual(hedSchemas.baseSchema.library, spec1.library, 'Schema has wrong library name')
      })

      it('the mouse library schema can be loaded from locally stored schema', async () => {
        const spec1 = new SchemaSpec('', '1.0.0', 'mouse', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1)

        const hedSchemas = await buildSchemas(specs)

        assert.strictEqual(hedSchemas.baseSchema.version, spec1.version, 'Schema has wrong version number')
        assert.strictEqual(hedSchemas.baseSchema.library, spec1.library, 'Schema has wrong library name')
      })

      it('a base schema with a prefix can be loaded from locally stored schema', async () => {
        const spec1 = new SchemaSpec('nk', '8.0.0', '', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1)

        const hedSchemas = await buildSchemas(specs)
        const schema1 = hedSchemas.getSchema(spec1.prefix)

        assert.strictEqual(schema1.version, spec1.version, 'Schema has wrong version number')
        assert.strictEqual(schema1.library, spec1.library, 'Schema has wrong library name')
      })

      it('multiple local schemas can be loaded', async () => {
        const spec1 = new SchemaSpec('nk', '8.0.0', '', '')
        const spec2 = new SchemaSpec('ts', '1.1.0', 'lang', '')
        const spec3 = new SchemaSpec('', '1.1.0', 'lang', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1).addSchemaSpec(spec2).addSchemaSpec(spec3)

        const hedSchemas = await buildSchemas(specs)
        const schema1 = hedSchemas.getSchema(spec1.prefix)
        const schema2 = hedSchemas.getSchema(spec2.prefix)
        const schema3 = hedSchemas.getSchema(spec3.prefix)

        assert.strictEqual(schema1.version, spec1.version, 'Schema 1 has wrong version number')
        assert.strictEqual(schema1.library, spec1.library, 'Schema 1 has wrong library name')
        assert.strictEqual(schema2.version, spec2.version, 'Schema 2 has wrong version number')
        assert.strictEqual(schema2.library, spec2.library, 'Schema 2 has wrong library name')
        assert.strictEqual(schema3.version, spec3.version, 'Schema 3 has wrong version number')
        assert.strictEqual(schema3.library, spec3.library, 'Schema 3 has wrong library name')

        const schema4 = hedSchemas.getSchema('baloney')
        assert.isUndefined(schema4, 'baloney schema exists')
      })
    })

    describe('Remote HED schemas', () => {
      it('a HED 3 schema can be loaded remotely', async () => {
        // score 1.1.0 is on hed-schemas but not bundled, so this test needs the network.
        const spec1 = new SchemaSpec('', '1.1.0', 'score', '')
        const specs = new SchemasSpec().addSchemaSpec(spec1)

        const hedSchemas = await buildSchemas(specs)
        const schema1 = hedSchemas.getSchema(spec1.prefix)

        assert.strictEqual(schema1.version, spec1.version, 'Schema has wrong version number')
        assert.strictEqual(schema1.library, spec1.library, 'Schema has wrong library name')
      })
    })

    describe('Local HED schemas', () => {
      it('a standard schema can be loaded from a path', async () => {
        const localHedSchemaFile = 'src/data/schemas/HED8.0.0.xml'
        const localHedSchemaVersion = '8.0.0'
        const schemaSpec = new SchemaSpec('', '', '', localHedSchemaFile)
        const schemasSpec = new SchemasSpec().addSchemaSpec(schemaSpec)

        const hedSchemas = await buildSchemas(schemasSpec)

        const hedSchemaVersion = hedSchemas.baseSchema.version
        assert.strictEqual(hedSchemaVersion, localHedSchemaVersion, 'Schema has wrong version number')
      })

      it('a library schema can be loaded from a path', async () => {
        const localHedLibrarySchemaName = 'testminimal'
        const localHedLibrarySchemaVersion = '2.0.0'
        const localHedLibrarySchemaFile = `${testSchemasDir}/HED_testminimal_2.0.0.xml`
        const schemaSpec = new SchemaSpec(localHedLibrarySchemaName, '', '', localHedLibrarySchemaFile)
        const schemasSpec = new SchemasSpec().addSchemaSpec(schemaSpec)

        const hedSchemas = await buildSchemas(schemasSpec)

        const hedSchema = hedSchemas.getSchema(localHedLibrarySchemaName)
        assert.strictEqual(hedSchema.library, localHedLibrarySchemaName, 'Schema has wrong library name')
        assert.strictEqual(hedSchema.version, localHedLibrarySchemaVersion, 'Schema has wrong version number')
      })
    })
  })

  describe('HED-3G schemas', () => {
    const localHedSchemaFile = 'src/data/schemas/HED8.0.0.xml'
    let hedSchemas

    beforeAll(async () => {
      const spec2 = new SchemaSpec('', '8.0.0', '', localHedSchemaFile)
      const specs = new SchemasSpec().addSchemaSpec(spec2)
      hedSchemas = await buildSchemas(specs)
    })

    it('should contain all of the tag group tags', () => {
      const tagGroupTags = ['def-expand']
      const schemaTagGroupTags = hedSchemas.baseSchema.entries.tags.getEntriesWithBooleanAttribute('tagGroup')
      assert.hasAllKeys(schemaTagGroupTags, tagGroupTags)
    })

    it('should contain all of the top-level tag group tags', () => {
      const tagGroupTags = ['definition', 'event-context', 'onset', 'offset']
      const schemaTagGroupTags = hedSchemas.baseSchema.entries.tags.getEntriesWithBooleanAttribute('topLevelTagGroup')
      assert.hasAllKeys(schemaTagGroupTags, tagGroupTags)
    })

    it('should contain all of the unit classes with their units and default units', () => {
      const defaultUnits = {
        accelerationUnits: 'm-per-s^2',
        angleUnits: 'radian',
        areaUnits: 'm^2',
        currencyUnits: '$',
        frequencyUnits: 'Hz',
        intensityUnits: 'dB',
        jerkUnits: 'm-per-s^3',
        memorySizeUnits: 'B',
        physicalLengthUnits: 'm',
        speedUnits: 'm-per-s',
        timeUnits: 's',
        volumeUnits: 'm^3',
        weightUnits: 'g',
      }
      const allUnits = {
        accelerationUnits: ['m-per-s^2'],
        angleUnits: ['radian', 'rad', 'degree'],
        areaUnits: ['m^2'],
        currencyUnits: ['dollar', '$', 'point'],
        frequencyUnits: ['hertz', 'Hz'],
        intensityUnits: ['dB', 'candela', 'cd'],
        jerkUnits: ['m-per-s^3'],
        memorySizeUnits: ['byte', 'B'],
        physicalLengthUnits: ['metre', 'm', 'inch', 'foot', 'mile'],
        speedUnits: ['m-per-s', 'mph', 'kph'],
        timeUnits: ['second', 's', 'day', 'minute', 'hour'],
        volumeUnits: ['m^3'],
        weightUnits: ['g', 'gram', 'pound', 'lb'],
      }

      const schemaUnitClasses = hedSchemas.baseSchema.entries.unitClasses
      for (const [unitClassName, unitClass] of schemaUnitClasses) {
        const defaultUnit = unitClass.defaultUnit
        assert.strictEqual(
          defaultUnit.name,
          defaultUnits[unitClassName],
          `Default unit for unit class '${unitClassName}'`,
        )
        assert.sameDeepMembers(
          Array.from(unitClass.units.values()).map((unit) => unit.name),
          allUnits[unitClassName],
          `All units for unit class '${unitClassName}'`,
        )
      }
    })

    it('should contain the correct (large) numbers of tags with certain attributes', () => {
      const expectedAttributeTagCount = {
        requireChild: 7,
        takesValue: 88,
      }

      const schemaTags = hedSchemas.baseSchema.entries.tags
      for (const [attribute, count] of Object.entries(expectedAttributeTagCount)) {
        assert.lengthOf(
          schemaTags.getEntriesWithBooleanAttribute(attribute),
          count,
          'Mismatch on attribute ' + attribute,
        )
      }

      const expectedTagCount = 1110
      assert.lengthOf(schemaTags, expectedTagCount, 'Mismatch on overall tag count')

      const expectedUnitClassCount = 27
      const schemaTagsWithUnitClasses = schemaTags.filter(([, tag]) => tag.hasUnitClasses)
      assert.lengthOf(schemaTagsWithUnitClasses, expectedUnitClassCount, 'Mismatch on unit class tag count')
    })
  })

  /**
   * Check tests with issues.
   *
   * This base function uses the generic {@link HedValidator} validator class.
   *
   * @param {Object<string, string>} testStrings A mapping of test strings.
   * @param {Object<string, *>} expectedResults The expected results for each test string.
   * @param {Object<string, Issue[]>} expectedIssues The expected issues for each test string.
   * @param {function(string): void} testFunction A test-specific function that executes the required validation check.
   */
  const checkWithIssues = function (testStrings, expectedResults, expectedIssues, testFunction) {
    for (const [testStringKey, testString] of Object.entries(testStrings)) {
      assert.property(expectedResults, testStringKey, testStringKey + ' is not in expectedResults')
      assert.property(expectedIssues, testStringKey, testStringKey + ' is not in expectedIssues')
      try {
        const testResult = testFunction(testString)
        assert.deepStrictEqual(testResult, expectedResults[testStringKey], testString)
      } catch (issueError) {
        const testIssues = [issueError.issue]
        assert.sameDeepMembers(testIssues, expectedIssues[testStringKey], testString)
      }
    }
  }

  describe('HED 3 SchemaSpec tests', () => {
    it('should return a SchemaSpec and no issues when valid', () => {
      const tests = {
        just_version: '8.1.0',
        just_library: 'score_1.0.0',
        base_with_nick: 'bt:8.1.0',
      }
      const expectedResults = {
        just_version: new SchemaSpec('', '8.1.0'),
        just_library: new SchemaSpec('', '1.0.0', 'score'),
        base_with_nick: new SchemaSpec('bt', '8.1.0'),
      }
      const expectedIssues = {
        just_version: [],
        just_library: [],
        base_with_nick: [],
      }

      checkWithIssues(tests, expectedResults, expectedIssues, SchemaSpec.parseVersionSpec)
    })

    it('should return issues when invalid', () => {
      const tests = {
        bad_version: '3.1.a',
      }
      const expectedResults = {
        bad_version: null,
      }
      const expectedIssues = {
        bad_version: [generateIssue('invalidSchemaSpecification', { spec: '3.1.a' })],
      }

      checkWithIssues(tests, expectedResults, expectedIssues, SchemaSpec.parseVersionSpec)
    })
  })

  describe('HED 3 SchemasSpec tests', () => {
    it('should return a SchemasSpec and no issues when valid', () => {
      const schemas1 = new SchemasSpec()
      schemas1.addSchemaSpec(new SchemaSpec('', '8.1.0', '', ''))

      const tests = {
        just_version: '8.1.0',
      }
      const expectedResults = {
        just_version: schemas1,
      }
      const expectedIssues = {
        just_version: [],
      }

      checkWithIssues(tests, expectedResults, expectedIssues, SchemasSpec.parseVersionSpecs)
    })

    it('should return issues when invalid', () => {
      const tests = {
        bad_version: '3.1.a',
      }
      const expectedResults = {
        bad_version: new SchemasSpec(),
      }
      const expectedIssues = {
        bad_version: [generateIssue('invalidSchemaSpecification', { spec: '3.1.a' })],
      }

      checkWithIssues(tests, expectedResults, expectedIssues, SchemasSpec.parseVersionSpecs)
    })
  })

  describe('Schema parsing and building functions', () => {
    describe('buildSchemasFromVersion', () => {
      it('should build schemas from a single version string', async () => {
        const versionString = '8.0.0'
        const schemas = await buildSchemasFromVersion(versionString)

        assert.isNotNull(schemas, 'Schemas should not be null')
        assert.strictEqual(schemas.baseSchema.version, '8.0.0', 'Schema version should match')
        assert.strictEqual(schemas.baseSchema.library, '', 'Base schema should have empty library')
      })

      it('should build schemas from a library version string', async () => {
        const versionString = 'lang_1.1.0'
        const schemas = await buildSchemasFromVersion(versionString)

        assert.isNotNull(schemas, 'Schemas should not be null')
        assert.strictEqual(schemas.baseSchema.version, '1.1.0', 'Schema version should match')
        assert.strictEqual(schemas.baseSchema.library, 'lang', 'Schema library should match')
      })

      it('should build schemas from comma-separated version strings', async () => {
        const versionString = '8.4.0, lang_1.1.0'
        const schemas = await buildSchemasFromVersion(versionString)

        assert.isNotNull(schemas, 'Schemas should not be null')
        // Should have multiple schemas available
        assert.isNotNull(schemas.baseSchema, 'Should have a base schema')
      })

      it('should build schemas from comma-separated version strings with spaces', async () => {
        const versionString = '  8.4.0  ,  score_2.1.0  '
        const schemas = await buildSchemasFromVersion(versionString)

        assert.isNotNull(schemas, 'Schemas should not be null')
        // The listed standard schema is the base of the namespace group; the library's tags are merged into it.
        assert.strictEqual(schemas.baseSchema.library, '')
        assert.strictEqual(schemas.baseSchema.version, '8.4.0')
        assert.strictEqual(schemas.baseSchema.withStandard, '8.4.0')
        assert.isDefined(schemas.baseSchema.entries.tags.getEntry('event'), 'standard tags are present')
        assert.isTrue(
          [...schemas.baseSchema.entries.tags.values()].some((tag) => tag.hasAttribute('inLibrary')),
          'library tags are present',
        )
      })

      it('should build schemas from multiple partnered schemas', async () => {
        const versionString = '8.4.0, lang_1.1.0, score_2.1.0'
        const schemas = await buildSchemasFromVersion(versionString)

        assert.isNotNull(schemas, 'Schemas should not be null')
        assert.strictEqual(schemas.baseSchema.withStandard, '8.4.0')
        assert.strictEqual(schemas.baseSchema.entries.tags.length, 1994)
      })

      it('should handle version strings with prefix', async () => {
        const versionString = 'nick:8.0.0'
        const schemas = await buildSchemasFromVersion(versionString)
        assert.isNotNull(schemas, 'Schemas should not be null')
        assert.strictEqual(schemas.schemas.get('nick').version, '8.0.0', 'Schema version should match')
      })

      it('should throw error for invalid version specification', async () => {
        const invalidVersionString = 'invalid_version_format'

        try {
          await buildSchemasFromVersion(invalidVersionString)
          assert.fail('Should have thrown an error for invalid version')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })

      it('should throw error for empty version string', async () => {
        try {
          await buildSchemasFromVersion('')
          assert.fail('Should have thrown an error for empty version')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'missingSchemaSpecification')
        }
      })
    })

    describe('SchemaSpec.parseVersionSpec', () => {
      it('should parse a simple version specification', () => {
        const spec = SchemaSpec.parseVersionSpec('8.0.0')

        assert.strictEqual(spec.prefix, '', 'Prefix should be empty')
        assert.strictEqual(spec.version, '8.0.0', 'Version should match')
        assert.strictEqual(spec.library, '', 'Library should be empty')
      })

      it('should parse a library version specification', () => {
        const spec = SchemaSpec.parseVersionSpec('testlib_2.0.0')

        assert.strictEqual(spec.prefix, '', 'Prefix should be empty')
        assert.strictEqual(spec.version, '2.0.0', 'Version should match')
        assert.strictEqual(spec.library, 'testlib', 'Library should match')
      })

      it('should parse a specification with prefix', () => {
        const spec = SchemaSpec.parseVersionSpec('nick:8.0.0')

        assert.strictEqual(spec.prefix, 'nick', 'Prefix should match')
        assert.strictEqual(spec.version, '8.0.0', 'Version should match')
        assert.strictEqual(spec.library, '', 'Library should be empty')
      })

      it('should parse a specification with prefix and library', () => {
        const spec = SchemaSpec.parseVersionSpec('nick:testlib_2.0.0')

        assert.strictEqual(spec.prefix, 'nick', 'Prefix should match')
        assert.strictEqual(spec.version, '2.0.0', 'Version should match')
        assert.strictEqual(spec.library, 'testlib', 'Library should match')
      })

      it('should throw IssueError for invalid version format', async () => {
        try {
          await buildSchemasFromVersion('invalid_version')
          assert.fail('Should have thrown an error for empty version')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })

      it('should throw IssueError for too many colons', async () => {
        try {
          await SchemaSpec.parseVersionSpec('nick:more:colons:8.0.0')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })

      it('should throw IssueError for too many underscores', async () => {
        try {
          await SchemaSpec.parseVersionSpec('lib_more_underscores_8.0.0')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })

      it('should throw error for non-alphabetic prefix', async () => {
        try {
          await SchemaSpec.parseVersionSpec('nick123:8.0.0')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })

      it('should throw IssueError for non-alphabetic library name', async () => {
        try {
          await SchemaSpec.parseVersionSpec('lib123_8.0.0')
        } catch (error) {
          assert.instanceOf(error, IssueError)
          assert.strictEqual(error.issue.internalCode, 'invalidSchemaSpecification')
        }
      })
    })

    describe('SchemasSpec.parseVersionSpecs', () => {
      it('should parse a single schema specification string', () => {
        const specsObj = SchemasSpec.parseVersionSpecs('8.0.0')

        assert.instanceOf(specsObj, SchemasSpec, 'Should return SchemasSpec instance')
        assert.strictEqual(specsObj.data.size, 1, 'Should contain one prefix entry')
        const specs = specsObj.data.get('')
        assert.isArray(specs, 'Should have array of specs for empty prefix')
        assert.lengthOf(specs, 1, 'Should contain one spec')
        assert.strictEqual(specs[0].version, '8.0.0', 'Version should match')
      })

      it('should parse an array of schema specification strings', () => {
        const specsObj = SchemasSpec.parseVersionSpecs(['8.0.0', 'testlib_2.0.0'])

        assert.instanceOf(specsObj, SchemasSpec, 'Should return SchemasSpec instance')
        assert.strictEqual(specsObj.data.size, 1, 'Should contain one prefix entry (both have empty prefix)')
        const specs = specsObj.data.get('')
        assert.lengthOf(specs, 2, 'Should contain two specs')
        assert.strictEqual(specs[0].version, '8.0.0', 'First version should match')
        assert.strictEqual(specs[1].version, '2.0.0', 'Second version should match')
        assert.strictEqual(specs[1].library, 'testlib', 'Second library should match')
      })

      it('should handle mixed specification formats with different prefixes', () => {
        const specsObj = SchemasSpec.parseVersionSpecs(['nick:8.0.0', 'testlib_2.0.0', 'other:8.1.0'])

        assert.strictEqual(specsObj.data.size, 3, 'Should contain three prefix entries')

        const nickSpecs = specsObj.data.get('nick')
        assert.lengthOf(nickSpecs, 1, 'Should have one spec for nick prefix')
        assert.strictEqual(nickSpecs[0].prefix, 'nick', 'Nick prefix should match')
        assert.strictEqual(nickSpecs[0].version, '8.0.0', 'Nick version should match')

        const emptySpecs = specsObj.data.get('')
        assert.lengthOf(emptySpecs, 1, 'Should have one spec for empty prefix')
        assert.strictEqual(emptySpecs[0].library, 'testlib', 'Library should match')

        const otherSpecs = specsObj.data.get('other')
        assert.lengthOf(otherSpecs, 1, 'Should have one spec for other prefix')
        assert.strictEqual(otherSpecs[0].version, '8.1.0', 'Other version should match')
      })
    })

    describe('buildBidsSchemas', () => {
      it('should return null for BidsJsonFile without HEDVersion', async () => {
        const bidsFile = new BidsJsonFile('test', { path: 'test.json' }, { otherField: 'value' })

        assert.isNull(await buildBidsSchemas(bidsFile), 'Should return null when no HEDVersion')
      })

      it('should return null for BidsJsonFile with null jsonData', async () => {
        const bidsFile = new BidsJsonFile('test', { path: 'test.json' }, null)

        assert.isNull(await buildBidsSchemas(bidsFile), 'Should return null when jsonData is null')
      })

      it('should return null for BidsJsonFile with undefined jsonData', async () => {
        const bidsFile = new BidsJsonFile('test', { path: 'test.json' }, undefined)

        assert.isNull(await buildBidsSchemas(bidsFile), 'Should return null when jsonData is undefined')
      })
    })
  })

  describe('Namespace names without case (specification 3.1.1)', () => {
    const issueCodes = (issues) => issues.map((issue) => issue.hedCode)

    it('a tag prefix matches a namespace in another case', async () => {
      const lowerSchemas = await buildSchemasFromVersion('8.5.0, ts:8.4.0')
      const [, lowerErrors] = parseStandaloneString('TS:Red, Ts:Blue', lowerSchemas)
      assert.deepStrictEqual(lowerErrors, [])
      const upperSchemas = await buildSchemasFromVersion('8.5.0, TS:8.4.0')
      const [, upperErrors] = parseStandaloneString('ts:Red', upperSchemas)
      assert.deepStrictEqual(upperErrors, [])
      assert.deepStrictEqual(Array.from(upperSchemas.schemas.keys()), ['', 'ts'])
      assert.strictEqual(upperSchemas.getSchema('Ts'), upperSchemas.getSchema('ts'))
      assert.isUndefined(upperSchemas.getSchema(undefined))
    })

    it('a tag keeps its typed prefix in its original form and shows the namespace in lower case when formatted', async () => {
      const schemas = await buildSchemasFromVersion('8.5.0, ts:8.4.0')
      const [parsedString, errors] = parseStandaloneString('TS:Red', schemas)
      assert.deepStrictEqual(errors, [])
      const [tag] = parsedString.tags
      assert.strictEqual(tag.toString(), 'TS:Red')
      assert.strictEqual(tag.format(false), 'ts:Red')
      assert.strictEqual(tag.normalized, 'ts:Red')
    })

    it('two tags whose prefixes differ only in case are a repeated expression', async () => {
      const schemas = await buildSchemasFromVersion('8.5.0, ts:8.4.0')
      const [, errors] = parseStandaloneString('ts:Red, TS:Red', schemas)
      assert.deepStrictEqual(issueCodes(errors), ['TAG_EXPRESSION_REPEATED'])
      const groupSchemas = await buildSchemasFromVersion('sc:score_2.2.0, SC:lang_1.2.0')
      const [, groupErrors] = parseStandaloneString('sc:Red, SC:Red', groupSchemas)
      assert.deepStrictEqual(issueCodes(groupErrors), ['TAG_EXPRESSION_REPEATED'])
    })

    it('entries whose namespaces differ only in case are one namespace group', async () => {
      const schemas = await buildSchemasFromVersion('ts:8.4.0, TS:lang_1.1.0')
      assert.deepStrictEqual(Array.from(schemas.schemas.keys()), ['ts'])
      const [, errors] = parseStandaloneString('TS:Red, ts:Arabic', schemas)
      assert.deepStrictEqual(errors, [])
    })

    it('the same schema twice in one namespace, in different cases, fails to load', async () => {
      const standardError = await buildSchemasFromVersion('ts:8.5.0, TS:8.4.0').catch((caught) => caught)
      assert.instanceOf(standardError, IssueError)
      assert.deepStrictEqual(
        standardError.issue,
        generateIssue('multipleVersionsOfSameLibrarySchema', { schema: 'the standard schema', prefix: 'ts' }),
      )
      const libraryError = await buildSchemasFromVersion('sc:score_2.1.0, SC:score_2.2.0').catch((caught) => caught)
      assert.instanceOf(libraryError, IssueError)
      assert.deepStrictEqual(
        libraryError.issue,
        generateIssue('multipleVersionsOfSameLibrarySchema', { schema: 'library "score"', prefix: 'sc' }),
      )
    })

    it('an unpartnered library schema cannot share its namespace with another schema in a different case', async () => {
      const specs = new SchemasSpec()
        .addSchemaSpec(new SchemaSpec('ts', '8.4.0'))
        .addSchemaSpec(new SchemaSpec('sc', '', '', 'tests/schemaData/HED_score_1.0.0.xml'))
        .addSchemaSpec(new SchemaSpec('SC', '1.1.0', 'lang'))
      const error = await buildSchemas(specs).catch((caught) => caught)
      assert.instanceOf(error, IssueError)
      assert.deepStrictEqual(error.issue, generateIssue('nonPartneredSchemaWithAnotherSchema', { prefix: 'sc' }))
    })
  })

  describe('Version specifications (specification 3.1.1, SCHEMA_LOAD_FAILED g and h)', () => {
    const thrown = (callback) => {
      try {
        callback()
      } catch (caught) {
        return caught
      }
      return undefined
    }

    it('a standard schema version before 8.0.0 fails when the specification is read', async () => {
      const expected = generateIssue('unsupportedStandardSchemaVersion', { version: '7.2.0' })
      for (const versionSpec of ['7.2.0', 'ts:7.2.0']) {
        const error = thrown(() => SchemaSpec.parseVersionSpec(versionSpec))
        assert.instanceOf(error, IssueError, versionSpec)
        assert.deepStrictEqual(error.issue, expected, versionSpec)
      }
      assert.deepStrictEqual(thrown(() => SchemasSpec.parseVersionSpecs(['8.4.0', 'ts:7.2.0'])).issue, expected)
      const buildError = await buildSchemasFromVersion('7.2.0').catch((caught) => caught)
      assert.instanceOf(buildError, IssueError)
      assert.deepStrictEqual(buildError.issue, expected)
      assert.strictEqual(expected.hedCode, 'SCHEMA_LOAD_FAILED')
    })

    it('a library schema version before 8.0.0 is not a standard version', () => {
      const spec = SchemaSpec.parseVersionSpec('la:lang_1.1.0')
      assert.strictEqual(spec.version, '1.1.0')
      assert.strictEqual(spec.library, 'lang')
    })

    it('a schema file whose header gives a standard version before 8.0.0 fails to load', async () => {
      const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-schema-'))
      try {
        const file = path.join(directory, 'HED7.2.0.xml')
        const xml = fs.readFileSync('src/data/schemas/HED8.0.0.xml', 'utf8')
        fs.writeFileSync(file, xml.replace('<HED version="8.0.0"', '<HED version="7.2.0"'))
        const specs = new SchemasSpec().addSchemaSpec(new SchemaSpec('', '', '', file))
        const error = await buildSchemas(specs).catch((caught) => caught)
        assert.instanceOf(error, IssueError)
        assert.deepStrictEqual(error.issue, generateIssue('unsupportedStandardSchemaVersion', { version: '7.2.0' }))
      } finally {
        fs.rmSync(directory, { recursive: true, force: true })
      }
    })

    it('a namespace name must be ASCII letters, in a version specification or a SchemaSpec', () => {
      const badSpec = 'v2:testconflict_2.1.1'
      const parseError = thrown(() => SchemasSpec.parseVersionSpecs(['testconflict_2.1.0', badSpec]))
      assert.instanceOf(parseError, IssueError)
      assert.deepStrictEqual(parseError.issue, generateIssue('invalidSchemaSpecification', { spec: badSpec }))
      const addError = thrown(() => new SchemasSpec().addSchemaSpec(new SchemaSpec('v2', '2.1.1', 'testconflict')))
      assert.instanceOf(addError, IssueError)
      assert.deepStrictEqual(addError.issue, generateIssue('invalidSchemaSpecification', { spec: badSpec }))
      const accented = 'é'
      const accentError = thrown(() => SchemasSpec.parseVersionSpecs(['8.4.0', `${accented}:lang_1.1.0`]))
      assert.strictEqual(accentError?.issue?.hedCode, 'SCHEMA_LOAD_FAILED')
      const accentAddError = thrown(() => new SchemasSpec().addSchemaSpec(new SchemaSpec(accented, '1.1.0', 'lang')))
      assert.deepStrictEqual(
        accentAddError?.issue,
        generateIssue('invalidSchemaSpecification', { spec: `${accented}:lang_1.1.0` }),
      )
      const specs = SchemasSpec.parseVersionSpecs(['8.4.0', 'la:lang_1.1.0'])
      assert.deepStrictEqual(Array.from(specs.data.keys()), ['', 'la'])
    })

    it('a library name must be ASCII letters, in a version specification or a SchemaSpec', () => {
      for (const [prefix, library, spec] of [
        ['', 'lang2', 'lang2_1.1.0'],
        ['la', 'my-lang', 'la:my-lang_1.1.0'],
      ]) {
        const parseError = thrown(() => SchemasSpec.parseVersionSpecs([spec]))
        assert.deepStrictEqual(parseError?.issue, generateIssue('invalidSchemaSpecification', { spec }))
        const addError = thrown(() => new SchemasSpec().addSchemaSpec(new SchemaSpec(prefix, '1.1.0', library)))
        assert.deepStrictEqual(addError?.issue, generateIssue('invalidSchemaSpecification', { spec }))
      }
    })
  })

  describe('getLocalSchemaVersions', () => {
    it('should return schema versions without HED or HED_ prefixes', () => {
      const versions = getLocalSchemaVersions()

      // Verify that the function returns an array
      assert.isArray(versions, 'Should return an array')
      assert.isAbove(versions.length, 0, 'Should return at least one version')

      // Test specific known transformations
      assert.include(versions, '8.0.0', 'Should include 8.0.0 (from HED8.0.0)')
      assert.include(versions, '8.1.0', 'Should include 8.1.0 (from HED8.1.0)')
      assert.include(versions, 'lang_1.0.0', 'Should include lang_1.0.0 (from HED_lang_1.0.0)')
      assert.include(versions, 'score_2.0.0', 'Should include score_2.0.0 (from HED_score_2.0.0)')
      assert.include(versions, 'mouse_1.0.0', 'Should include mouse_1.0.0 (from HED_mouse_1.0.0)')

      // Verify that no versions start with "HED"
      const hedPrefixedVersions = versions.filter((version) => version.startsWith('HED'))
      assert.lengthOf(hedPrefixedVersions, 0, 'No versions should start with "HED"')

      // Verify that no versions start with "HED_"
      const hedUnderscorePrefixedVersions = versions.filter((version) => version.startsWith('HED_'))
      assert.lengthOf(hedUnderscorePrefixedVersions, 0, 'No versions should start with "HED_"')
    })

    it('should return a copy of the versions array to avoid external modifications', () => {
      const versions1 = getLocalSchemaVersions()
      const versions2 = getLocalSchemaVersions()

      // Modify the first array
      versions1.push('test-version')

      // Verify the second array is unchanged
      assert.notInclude(
        versions2,
        'test-version',
        'Second array should not be affected by modifications to first array',
      )
    })
  })
})

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals'

import { IssueError } from '../../src/issues/issues'
import HedSchemaLoader from '../../src/schema/loader'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { isSemanticVersion } from '../../src/utils/version'

// A version is a semantic version exactly as written: major.minor.patch with optional prerelease and build parts, no
// leading "v" and no spaces. Anything else fails to load with SCHEMA_LOAD_FAILED before any schema is looked up.

describe('isSemanticVersion', () => {
  it.each(['8.5.0', '0.0.1', '10.20.30', '8.5.0-alpha.1', '8.5.0+build', '8.5.0-rc.1+build.5'])(
    'should accept "%s"',
    (version) => {
      expect(isSemanticVersion(version)).toBe(true)
    },
  )

  it.each([
    '',
    ' ',
    '8',
    '8.5',
    '8.5.0.1',
    '8.05.0',
    '8.5.x',
    'v8.5.0',
    'V8.5.0',
    '=8.5.0',
    ' 8.5.0',
    '8.5.0 ',
    '8.5.0\n',
    '8.5. 0',
    '8.5.0-',
    '8.5.0-01',
    '99999999999999999999.0.0',
    true,
    undefined,
    null,
  ])('should refuse %j', (version) => {
    expect(isSemanticVersion(version)).toBe(false)
  })
})

describe('Version strings', () => {
  let loadSpy
  let fetchSpy

  beforeEach(() => {
    loadSpy = jest.spyOn(HedSchemaLoader.prototype, 'loadSchema')
    fetchSpy = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found', text: async () => '' })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const loadString = (version) => new HedSchemaLoader().buildSchemasFromVersion(version)
  const loadList = async (versions) => new HedSchemaLoader().buildSchemas(SchemasSpec.parseVersionSpecs(versions))

  const expectLoadFailure = (error, internalCode) => {
    expect(error).toBeInstanceOf(IssueError)
    expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
    expect(error.issue.internalCode).toBe(internalCode)
  }

  describe('in a version specification string', () => {
    it.each([
      'v8.5.0',
      '8.5',
      'score_v2.1.0',
      'sc:v8.5.0',
      '8.5.0,',
      ',8.5.0',
      '8.4.0, ,score_2.1.0',
      ',',
      'sc: score_2.1.0',
      '8.4.0,v8.5.0',
    ])('should refuse "%s" before any lookup', async (version) => {
      const error = await loadString(version).catch((caught) => caught)
      expectLoadFailure(error, 'invalidSchemaSpecification')
      expect(loadSpy).not.toHaveBeenCalled()
    })

    it.each(['', '   ', undefined])('should report %j as no version specification', async (version) => {
      const error = await loadString(version).catch((caught) => caught)
      expectLoadFailure(error, 'missingSchemaSpecification')
      expect(loadSpy).not.toHaveBeenCalled()
    })

    it('should name the whole string when an entry is empty', async () => {
      const error = await loadString('8.5.0,').catch((caught) => caught)
      expect(error.issue.parameters.spec).toBe('8.5.0,')
    })

    it.each([
      [' 8.5.0 ', '8.5.0'],
      ['8.4.0, score_2.1.0', '8.4.0'],
      ['8.4.0 ,score_2.1.0', '8.4.0'],
    ])('should ignore the spaces around the entries of "%s"', async (version, standardVersion) => {
      const schemas = await loadString(version)
      expect(schemas.baseSchema.version).toBe(standardVersion)
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it.each(['8.5.0-alpha.1', '8.5.0+build'])('should look for the semantic version "%s"', async (version) => {
      const error = await loadString(version).catch((caught) => caught)
      expectLoadFailure(error, 'remoteSchemaLoadFailed')
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })
  })

  describe('in a version specification list', () => {
    it.each([
      [['8.5.0', '']],
      [['']],
      [['8.5.0 ']],
      [[' 8.5.0']],
      [['v8.5.0']],
      [['8.4.0', ' score_2.1.0']],
      [['8.4.0', 'score_2.1.0 ']],
    ])('should refuse %j before any lookup', async (versions) => {
      const error = await loadList(versions).catch((caught) => caught)
      expectLoadFailure(error, 'invalidSchemaSpecification')
      expect(loadSpy).not.toHaveBeenCalled()
    })

    it('should load a list of semantic versions', async () => {
      const schemas = await loadList(['8.4.0', 'score_2.1.0'])
      expect(schemas.baseSchema.version).toBe('8.4.0')
    })
  })

  describe('in a schema file header', () => {
    const readSchema = (directory, name) => fs.readFileSync(path.join(__dirname, '../..', directory, name), 'utf8')
    const standardXml = readSchema('src/data/schemas', 'HED8.5.0.xml')
    const mergedXml = readSchema('tests/schemaData', 'HED_pmsame_1.0.0.xml')
    const unmergedXml = readSchema('tests/schemaData', 'HED_testaux_1.2.0_unmerged.xml')
    const libraryXml = { merged: mergedXml, unmerged: unmergedXml }
    let tempDir

    const withAttribute = (xml, name, value) =>
      xml.replace(/<HED [^>]*>/, (header) => header.replace(new RegExp(` ${name}="[^"]*"`), ` ${name}="${value}"`))

    const loadText = async (text) => {
      const file = path.join(tempDir, 'schema.xml')
      fs.writeFileSync(file, text)
      return new HedSchemaLoader().buildSchemas(new SchemasSpec().addSchemaSpec(new SchemaSpec('', '', '', file)))
    }

    beforeAll(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-version-strings-'))
    })

    afterAll(() => {
      fs.rmSync(tempDir, { recursive: true, force: true })
    })

    it.each(['v8.5.0', ' 8.5.0 ', '8.5.0 ', '8.5', '', 'true'])('should refuse version="%s"', async (version) => {
      const error = await loadText(withAttribute(standardXml, 'version', version)).catch((caught) => caught)
      expectLoadFailure(error, 'localSchemaLoadFailed')
      expect(error.issue.parameters.error).toContain(`header version "${version}" is not a semantic version`)
    })

    describe.each(['merged', 'unmerged'])('of a library that is %s', (form) => {
      it.each(['8.5', 'v8.5.0', ' 8.5.0', '', 'true'])(
        'should refuse withStandard="%s" before looking for the partner',
        async (withStandard) => {
          const text = withAttribute(libraryXml[form], 'withStandard', withStandard)
          const error = await loadText(text).catch((caught) => caught)
          expectLoadFailure(error, 'localSchemaLoadFailed')
          expect(error.issue.parameters.error).toContain(
            `header withStandard "${withStandard}" is not a semantic version`,
          )
          // The only schema looked for is the file itself.
          expect(loadSpy).toHaveBeenCalledTimes(1)
          expect(fetchSpy).not.toHaveBeenCalled()
        },
      )
    })

    it('should load a merged library whose partner is not a released version', async () => {
      const schemas = await loadText(withAttribute(mergedXml, 'withStandard', '8.9.0'))
      expect(schemas.baseSchema.withStandard).toBe('8.9.0')
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it('should not find the partner of an unmerged library when it is not a released version', async () => {
      const error = await loadText(withAttribute(unmergedXml, 'withStandard', '8.9.0')).catch((caught) => caught)
      expectLoadFailure(error, 'remoteSchemaLoadFailed')
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })
  })
})

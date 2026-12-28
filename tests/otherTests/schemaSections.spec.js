import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals'

import * as config from '../../src/schema/config'
import { buildSchemas } from '../../src/schema/init'
import HedSchemaLoader from '../../src/schema/loader'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { IssueError } from '../../src/issues/issues'

// Every XML schema file has its section elements; SCHEMA_SECTION_MISSING
// says only the prologue, epilogue, sources, prefixes and external annotations may be missing at load. A file that is not well-formed
// XML or lacks a required section fails to load with SCHEMA_LOAD_FAILED, naming the problem. The broken
// files are made from the bundled HED 8.5.0 in a temporary directory.
describe('Schema files with missing sections', () => {
  const requiredSections = [
    'schema',
    'unitClassDefinitions',
    'unitModifierDefinitions',
    'valueClassDefinitions',
    'schemaAttributeDefinitions',
    'propertyDefinitions',
  ]
  const optionalSections = ['prologue', 'epilogue', 'schemaSources', 'schemaPrefixes', 'externalAnnotations']

  const xml = fs.readFileSync(path.join(__dirname, '../../src/data/schemas/HED8.5.0.xml'), 'utf8')
  const sectionPattern = (section) => new RegExp(`<${section}>[\\s\\S]*?</${section}>`)
  let tempDir

  const loadText = async (name, text) => {
    const file = path.join(tempDir, `HED8.5.0_${name}.xml`)
    fs.writeFileSync(file, text)
    return buildSchemas(new SchemasSpec().addSchemaSpec(new SchemaSpec('', '8.5.0', '', file)))
  }

  const loadError = (name, text) => loadText(name, text).catch((caught) => caught)

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-schema-sections-'))
  })

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  it('finds every section in the bundled file', () => {
    for (const section of [...requiredSections, ...optionalSections]) {
      expect(xml).toMatch(sectionPattern(section))
    }
  })

  it.each(requiredSections)('should fail to load without the "%s" section', async (section) => {
    const error = await loadError(`no_${section}`, xml.replace(sectionPattern(section), ''))
    expect(error).toBeInstanceOf(IssueError)
    expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
    expect(error.issue.parameters.error).toContain(`no "${section}" element`)
    expect(error.issue.parameters.error).toContain(
      'Every section but the prologue, epilogue, sources, prefixes and external annotations is required',
    )
  })

  it('should fail to load a file without a HED element', async () => {
    const error = await loadError('no_HED', '<?xml version="1.0" ?>\n<schema></schema>\n')
    expect(error).toBeInstanceOf(IssueError)
    expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
    expect(error.issue.parameters.error).toContain('no "HED" element')
  })

  it('should fail to load a file that is not well-formed XML', async () => {
    const error = await loadError('half', xml.slice(0, Math.floor(xml.length / 2)))
    expect(error).toBeInstanceOf(IssueError)
    expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
    expect(error.issue.parameters.error).toContain('not well-formed XML')
  })

  describe.each([
    ['empty', '<name></name>'],
    ['blank', '<name>  </name>'],
    ['missing', ''],
  ])('with a name that is %s', (kind, replacement) => {
    it.each([
      ['node', '<node>'],
      ['attribute', '<attribute>'],
      ['unitClassDefinition', '<unitClassDefinition>'],
      ['unit', '<unit>'],
      ['unitModifierDefinition', '<unitModifierDefinition>'],
      ['valueClassDefinition', '<valueClassDefinition>'],
      ['schemaAttributeDefinition', '<schemaAttributeDefinition>'],
      ['property', '<property>'],
      ['propertyDefinition', '<propertyDefinition>'],
    ])('should fail to load when it is the name of the "%s" element', async (element, tag) => {
      const text = xml.replace(new RegExp(`(${tag}\\s*)<name>[^<]*</name>`), (_, start) => start + replacement)
      expect(text).not.toBe(xml)
      const error = await loadError(`${kind}_${element}`, text)
      expect(error).toBeInstanceOf(IssueError)
      expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
      expect(error.issue.parameters.error).toContain(`a "${element}" element with an empty name or no name`)
    })
  })

  it('should name the element that contains the one without a name', async () => {
    const error = await loadError('nested', xml.replace('<name>Sensory-event</name>', ''))
    expect(error.issue.parameters.error).toContain('in the "node" element "Event"')
  })

  it('should load a file with an empty section and no optional sections', async () => {
    let text = xml.replace(sectionPattern('propertyDefinitions'), '<propertyDefinitions/>')
    for (const section of optionalSections) {
      text = text.replace(sectionPattern(section), '')
    }
    const schemas = await loadText('empty_properties', text)
    expect(schemas.baseSchema.version).toBe('8.5.0')
    expect(schemas.baseSchema.entries.tags.hasEntry('event')).toBe(true)
  })
})

// The header of every schema file names its version, and that version is a semantic version
// (major.minor.patch). A file without one does not load, with SCHEMA_LOAD_FAILED, whether it is a standard or a library
// schema, merged or unmerged, and whether it is read from a local path, the bundled copies or the HED repository.
describe('Schema files with a missing or invalid header version', () => {
  const schemaFile = (directory, name) => path.join(__dirname, '../..', directory, name)
  const standardXml = fs.readFileSync(schemaFile('src/data/schemas', 'HED8.5.0.xml'), 'utf8')
  const unmergedXml = fs.readFileSync(schemaFile('tests/schemaData', 'HED_testaux_1.2.0_unmerged.xml'), 'utf8')
  const mergedXml = fs.readFileSync(schemaFile('tests/schemaData', 'HED_pmsame_1.0.0.xml'), 'utf8')
  const headerPattern = /<HED [^>]*>/
  let tempDir

  const withHeader = (xml, header) => xml.replace(headerPattern, header)
  const withoutVersion = (xml) => xml.replace(headerPattern, (header) => header.replace(/ version="[^"]*"/, ''))
  const withVersion = (xml, version) =>
    xml.replace(headerPattern, (header) => header.replace(/ version="[^"]*"/, ` version="${version}"`))

  const loadText = async (name, text) => {
    const file = path.join(tempDir, name)
    fs.writeFileSync(file, text)
    return buildSchemas(new SchemasSpec().addSchemaSpec(new SchemaSpec('', '', '', file)))
  }

  const expectLoadFailure = (error, text) => {
    expect(error).toBeInstanceOf(IssueError)
    expect(error.issue.hedCode).toBe('SCHEMA_LOAD_FAILED')
    expect(error.issue.parameters.error).toContain(text)
  }

  const missing = 'header has no "version" attribute'
  const invalid = (version) => `header version "${version}" is not a semantic version`

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-schema-header-version-'))
  })

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  it.each([
    ['a standard schema without a version', 'HED_standard_no_version.xml', withoutVersion(standardXml), missing],
    ['a standard schema with version "8.5"', 'HED_standard_8.5.xml', withVersion(standardXml, '8.5'), invalid('8.5')],
    [
      'a standard schema whose header has no attributes',
      'HED_no_attributes.xml',
      withHeader(standardXml, '<HED>'),
      missing,
    ],
    ['an unmerged library without a version', 'HED_unmerged_no_version.xml', withoutVersion(unmergedXml), missing],
    ['an unmerged library with version "1.2"', 'HED_unmerged_1.2.xml', withVersion(unmergedXml, '1.2'), invalid('1.2')],
    ['a merged library without a version', 'HED_merged_no_version.xml', withoutVersion(mergedXml), missing],
    ['a merged library with version "1.0"', 'HED_merged_1.0.xml', withVersion(mergedXml, '1.0'), invalid('1.0')],
  ])('should fail to load %s from a local path', async (_, name, text, message) => {
    const error = await loadText(name, text).catch((caught) => caught)
    expectLoadFailure(error, message)
    expect(error.issue.internalCode).toBe('localSchemaLoadFailed')
    expect(error.issue.parameters.path).toBe(path.join(tempDir, name))
  })

  it('should fail to load a bundled schema with an invalid header version', async () => {
    jest.spyOn(config, 'getBundledSchema').mockResolvedValue(withVersion(standardXml, '8.5'))
    const error = await new HedSchemaLoader().buildSchemasFromVersion('8.5.0').catch((caught) => caught)
    expectLoadFailure(error, invalid('8.5'))
    expect(error.issue.internalCode).toBe('bundledSchemaLoadFailed')
  })

  it('should fail to load a remote schema without a header version', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => withoutVersion(mergedXml) })
    const error = await new HedSchemaLoader()
      .loadSchema(new SchemaSpec('', '1.0.0', 'notbundled'))
      .catch((caught) => caught)
    expectLoadFailure(error, missing)
    expect(error.issue.internalCode).toBe('remoteSchemaLoadFailed')
    expect(error.issue.parameters.spec).toContain('notbundled')
  })

  it('should load an unmerged library with a valid header version as before', async () => {
    const schemas = await loadText('HED_testaux_1.2.0_unmerged.xml', unmergedXml)
    expect(schemas.baseSchema.version).toBe('1.2.0')
    expect(schemas.baseSchema.library).toBe('testaux')
  })
})

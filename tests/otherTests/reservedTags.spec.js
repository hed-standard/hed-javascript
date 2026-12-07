import chai from 'chai'
const assert = chai.assert
import { beforeAll, describe, it, jest } from '@jest/globals'

import { buildSchemasFromVersion } from '../../src/schema/init'
import { BidsSidecar, BidsTsvFile } from '../../src/bids'
import parseTSV from '../../src/bids/tsvParser'
import { Definition, DefinitionManager } from '../../src/parser/definitionManager'
import { parseHedString } from '../../src/parser/parser'
import { ReservedChecker } from '../../src/parser/reservedChecker'
import reservedTagsData from '../../src/data/json/reserved_tags.json'
import { IssueError } from '../../src/issues/issues'
import { checkFileVersion } from '../../src/utils/specFiles'

// The rules of src/data/json/reserved_tags.json (the specification's reserved_tags.json, section 3.2.8).
describe('Reserved tags from the published reserved_tags.json', () => {
  const schemaVersions = ['8.0.0', '8.1.0', '8.2.0', '8.4.0']
  const schemasByVersion = new Map()

  beforeAll(async () => {
    for (const version of schemaVersions) {
      schemasByVersion.set(version, await buildSchemasFromVersion(version))
    }
  })

  const newDefManager = (hedSchemas) => {
    const defManager = new DefinitionManager()
    const [definition, issues] = Definition.createDefinition('(Definition/MyColor, (Label/Pie))', hedSchemas)
    assert.isEmpty(issues, 'the test definition should be valid')
    defManager.addDefinition(definition)
    return defManager
  }

  // The HED codes of the errors (not warnings) in a list of Issue or BidsHedIssue objects.
  const errorCodes = (issues) =>
    issues
      .filter((issue) => (issue.severity ?? issue.level) === 'error')
      .map((issue) => issue.hedIssue?.hedCode ?? issue.hedCode)

  const validateString = (hedString, version = '8.4.0') => {
    const [, errorIssues] = parseHedString(hedString, schemasByVersion.get(version), false, false, true)
    return errorCodes(errorIssues)
  }

  const validateSidecar = (sidecar, version = '8.4.0') => {
    const hedSchemas = schemasByVersion.get(version)
    const bidsSidecar = new BidsSidecar('sidecar', { path: 'sidecar.json' }, sidecar, newDefManager(hedSchemas))
    return errorCodes(bidsSidecar.validate(hedSchemas))
  }

  const validateEvents = (tsvText, sidecar = {}, version = '8.4.0') => {
    const hedSchemas = schemasByVersion.get(version)
    const tsvFile = new BidsTsvFile(
      'events',
      { path: 'events.tsv' },
      parseTSV(tsvText),
      sidecar,
      newDefManager(hedSchemas),
    )
    return errorCodes(tsvFile.validate(hedSchemas))
  }

  describe('The loaded file', () => {
    it('has the seven rows of tags and the three two-part tags of valueForms', () => {
      assert.sameMembers(
        [...ReservedChecker.reservedMap.keys()],
        ['Definition', 'Delay', 'Duration', 'Event-context', 'Inset', 'Offset', 'Onset'],
      )
      assert.sameMembers([...ReservedChecker.getInstance().twoPartValueTags], ['Definition', 'Def', 'Def-expand'])
      assert.deepEqual(ReservedChecker.reservedMap.get('Delay').secondaryWith, ['Duration', 'Onset', 'Offset', 'Inset'])
    })
  })

  describe('The governing row of a group (rule 3)', () => {
    const cases = [
      ['(Onset, Def/MyColor, Delay/3 s)', []],
      ['(Offset, Def/MyColor, Delay/3 s)', []],
      ['(Inset, Def/MyColor, Delay/3 s, (Red))', []],
      ['(Duration/3 s, Delay/2 s, (Red))', []],
      ['(Delay/3 s, (Red))', []],
      ['(Delay/3 s)', ['TEMPORAL_TAG_ERROR']],
      ['(Delay/3 s, Duration/2 s)', ['TEMPORAL_TAG_ERROR']],
      ['(Delay/3 s, (Red), (Blue))', ['TEMPORAL_TAG_ERROR']],
      ['(Offset, Def/MyColor, Delay/3 s, (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Onset, Duration/2 s, Def/MyColor)', ['TAG_GROUP_ERROR']],
      ['(Delay/3 s, Delay/2 s, (Red))', ['TAG_GROUP_ERROR']],
      ['(Onset, Def/MyColor, Red)', ['TAG_GROUP_ERROR']],
    ]
    it.each(cases)('"%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateString(hedString), expected)
    })
  })

  describe('Anchors (rule 2) carry the row code (rule 6)', () => {
    const cases = [
      ['(Duration/3 s, Def/MyColor, (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Duration/3 s, (Def-expand/MyColor, (Label/Pie)), (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Duration/3 s, ((Def/MyColor), Red))', []],
      ['(Onset, (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Onset, Def/MyColor, Def/MyColor2)', ['TEMPORAL_TAG_ERROR']],
      ['(Event-context, Def/MyColor, (Red))', ['TAG_GROUP_ERROR']],
    ]
    it.each(cases)('"%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateString(hedString), expected)
    })
  })

  describe('The rules apply in every standard schema version', () => {
    const cases = [
      ['(Delay/3 s)', ['TEMPORAL_TAG_ERROR']],
      ['(Duration/3 s, Def/MyColor, (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Red, (Duration/3 s, (Blue)))', ['TAG_GROUP_ERROR']],
      ['(Duration, (Red))', ['TAG_REQUIRES_CHILD']],
      ['(Delay, (Red))', ['TAG_REQUIRES_CHILD']],
      ['(Onset, Def/MyColor, Delay/3 s)', []],
    ]
    for (const version of ['8.0.0', '8.1.0', '8.2.0']) {
      it.each(cases)(`under ${version} "%s" gives %j`, (hedString, expected) => {
        assert.deepEqual(validateString(hedString, version), expected)
      })
    }
  })

  describe('Group rules wait for column splices (rule 5)', () => {
    it('accepts groups whose splice supplies the inner group or the anchor', () => {
      for (const template of ['(Duration/3 s, {other})', '(Delay/3 s, {other})', '(Duration/3 s, ({other}))']) {
        assert.isEmpty(validateSidecar({ event_code: { HED: { face: template } }, other: { HED: { x: '(Red)' } } }))
      }
      assert.isEmpty(
        validateSidecar({ event_code: { HED: { face: '(Onset, {other})' } }, other: { HED: { x: 'Def/MyColor' } } }),
      )
    })

    it('checks the assembled annotation', () => {
      const events = 'onset\tduration\tevent_code\tother\n4.5\t0\tface\tx\n'
      const supplies = (value) => ({
        event_code: { HED: { face: '(Duration/3 s, {other})' } },
        other: { HED: { x: value } },
      })
      assert.isEmpty(validateEvents(events, supplies('(Red)')))
      assert.deepEqual(validateEvents(events, supplies('Red')), ['TAG_GROUP_ERROR'])
      const twoGroups = {
        event_code: { HED: { face: '(Onset, Def/MyColor, {other}, {third})' } },
        other: { HED: { x: '(Red)' } },
        third: { HED: { y: '(Blue)' } },
      }
      const twoGroupEvents = 'onset\tduration\tevent_code\tother\tthird\n4.5\t0\tface\tx\ty\n'
      assert.isEmpty(validateSidecar(twoGroups))
      assert.deepEqual(validateEvents(twoGroupEvents, twoGroups), ['TEMPORAL_TAG_ERROR'])
    })

    it('defers what a splice may still change', () => {
      // The splice may supply Onset, which then governs and requires the anchor (rule 3).
      const marker = {
        event_code: { HED: { face: '(Delay/3 s, Def/MyColor, {marker})' } },
        marker: { HED: { on: 'Onset', off: 'Offset' } },
      }
      assert.isEmpty(validateSidecar(marker))
      assert.isEmpty(validateEvents('onset\tduration\tevent_code\tmarker\n4.5\t0\tface\ton\n', marker))
      // A splice-only inner group vanishes when its column is n/a, so two of them may become one.
      const twoSplices = {
        event_code: { HED: { face: '(Duration/3 s, ({a}), ({b}))' } },
        a: { HED: { x: 'Red' } },
        b: { HED: { y: 'Blue' } },
      }
      assert.isEmpty(validateSidecar(twoSplices))
      const events = (b) => `onset\tduration\tevent_code\ta\tb\n4.5\t0\tface\tx\t${b}\n`
      assert.isEmpty(validateEvents(events('n/a'), twoSplices))
      assert.deepEqual(validateEvents(events('y'), twoSplices), ['TEMPORAL_TAG_ERROR'])
    })

    it('still rejects what a substitution cannot repair', () => {
      const sidecar = (template) => ({ event_code: { HED: { face: template } }, other: { HED: { x: '(Red)' } } })
      assert.deepEqual(validateSidecar(sidecar('(Duration/3 s, Def/MyColor, {other})')), ['TEMPORAL_TAG_ERROR'])
      assert.deepEqual(validateSidecar(sidecar('(Offset, Def/MyColor, (Blue), {other})')), ['TEMPORAL_TAG_ERROR'])
      assert.deepEqual(validateSidecar(sidecar('(Onset, Def/MyColor, Red, {other})')), ['TAG_GROUP_ERROR'])
      // Two anchors stay an error even where a splice could change the governing row.
      assert.deepEqual(
        validateSidecar(sidecar('(Delay/3 s, Def/MyColor, (Def-expand/MyColor, (Label/Pie)), {other})')),
        ['TEMPORAL_TAG_ERROR'],
      )
    })
  })

  describe('A column splice in a group whose row has allowSpliceInGroup false (rule 5)', () => {
    it('rejects a splice inside an Event-context group', () => {
      const sidecar = { event_code: { HED: { face: '(Event-context, {other})' } }, other: { HED: { x: '(Red)' } } }
      assert.deepEqual(validateSidecar(sidecar), ['TAG_GROUP_ERROR'])
      const nested = { event_code: { HED: { face: '(Event-context, ({other}))' } }, other: { HED: { x: 'Red' } } }
      assert.deepEqual(validateSidecar(nested), ['TAG_GROUP_ERROR'])
    })

    it('accepts a splice beside an Event-context group', () => {
      const sidecar = {
        event_code: { HED: { face: '(Event-context, (Blue)), {other}' } },
        other: { HED: { x: '(Red)' } },
      }
      assert.isEmpty(validateSidecar(sidecar))
    })
  })

  // Specification 3.2.8.5 and Appendix B TAG_GROUP_ERROR f: an Event-context group holds no Def-expand group.
  describe('A Def-expand group inside Event-context (TAG_GROUP_ERROR f)', () => {
    const cases = [
      ['(Event-context, ((Def-expand/MyColor, (Label/Pie))))', ['TAG_GROUP_ERROR']],
      [
        '(Event-context, (Red, ((Def-expand/MyColor, (Label/Pie)), (Label/Initiation-time, Time-value/1.0 s))))',
        ['TAG_GROUP_ERROR'],
      ],
      ['(Event-context, ((Def/MyColor)))', []],
      [
        '(Event-context, ((Def/MyColor, (Label/Initiation-time, Time-value/1.0 s)), ((Red), (Label/Initiation-time, Time-value/2.5 s))))',
        [],
      ],
      ['(Event-context, (Red)), (Def-expand/MyColor, (Label/Pie))', []],
      ['(Event-context, (Red, (Def/MyColor, Blue)))', []],
    ]
    it.each(cases)('string "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateString(hedString), expected)
    })

    it('reports each Def-expand group', () => {
      const [, errorIssues] = parseHedString(
        '(Event-context, ((Def-expand/MyColor, (Label/Pie))), ((Def-expand/MyColor, (Label/Pie)), Red))',
        schemasByVersion.get('8.4.0'),
        false,
        false,
        true,
      )
      assert.deepEqual(
        errorIssues.map((issue) => issue.internalCode),
        ['defExpandInEventContext', 'defExpandInEventContext'],
      )
    })

    it('checks sidecars and timeline rows', () => {
      const sidecar = { event_code: { HED: { code1: '(Event-context, ((Def-expand/MyColor, (Label/Pie))))' } } }
      assert.deepEqual(validateSidecar(sidecar), ['TAG_GROUP_ERROR'])
      const events = 'onset\tduration\tHED\n4.5\t0\t(Event-context, ((Def-expand/MyColor, (Label/Pie))))\n'
      assert.deepEqual(validateEvents(events), ['TAG_GROUP_ERROR'])
    })
  })

  // Specification 3.2.8.5 and Appendix B TAG_GROUP_ERROR g: Event-context is timeline only.
  describe('Event-context in a table without an onset column (TAG_GROUP_ERROR g)', () => {
    it('is TAG_GROUP_ERROR without onset and valid with onset', () => {
      assert.deepEqual(validateEvents('duration\tHED\n0\tBlue, (Event-context, ((Red)))\n'), ['TAG_GROUP_ERROR'])
      assert.isEmpty(validateEvents('onset\tduration\tHED\n4.5\t0\tBlue, (Event-context, ((Red)))\n'))
      const sidecar = { event_code: { HED: { code1: '(Event-context, ((Def/MyColor)))' } } }
      assert.deepEqual(validateEvents('duration\tevent_code\tHED\n0\tcode1\tRed\n', sidecar), ['TAG_GROUP_ERROR'])
    })

    it('leaves Onset without onset a TEMPORAL_TAG_ERROR', () => {
      assert.deepEqual(validateEvents('duration\tHED\n0\t(Onset, Def/MyColor)\n'), ['TEMPORAL_TAG_ERROR'])
    })

    it('reports both codes for a row with both kinds of tag', () => {
      assert.sameMembers(validateEvents('duration\tHED\n0\t(Onset, Def/MyColor), (Event-context, ((Red)))\n'), [
        'TEMPORAL_TAG_ERROR',
        'TAG_GROUP_ERROR',
      ])
    })
  })

  describe('The two-part value of Definition (DEFINITION_INVALID l)', () => {
    const definitions = (definition) => ({ defs: { HED: { def1: definition } } })
    it.each([
      ['(Definition/NewDef/3, (Label/#))', ['DEFINITION_INVALID']],
      ['(Definition/NewDef/Extra, (Red))', ['DEFINITION_INVALID']],
      ['(Definition/NewDef/#, (Label/#))', []],
      ['(Definition/NewDef, (Red))', []],
    ])('"%s" gives %j', (definition, expected) => {
      assert.deepEqual(validateSidecar(definitions(definition)), expected)
    })
  })

  describe('A Def-expand group with extra tags (DEF_EXPAND_INVALID f)', () => {
    it('is DEF_EXPAND_INVALID', () => {
      assert.deepEqual(validateString('(Def-expand/MyColor, (Label/Pie), Blue)'), ['DEF_EXPAND_INVALID'])
    })
  })

  describe('Time conversion in a schema without conversion factors (8.0.0)', () => {
    const timeline = (annotation) => `onset\tduration\tHED\n4.5\t0\t${annotation}\n`
    it.each([
      ['(Duration/3 s, (Red))', []],
      ['(Duration/3 second, (Red))', []],
      ['(Duration/3 seconds, (Red))', []],
      ['(Duration/3, (Red))', []],
      ['(Delay/3 s, (Blue))', []],
      ['(Duration/300 ms, (Red))', ['TEMPORAL_TAG_ERROR']],
      ['(Duration/2 minute, (Red))', ['TEMPORAL_TAG_ERROR']],
    ])('timeline "%s" gives %j', (annotation, expected) => {
      assert.deepEqual(validateEvents(timeline(annotation), {}, '8.0.0'), expected)
    })

    it('converts the default unit with factor 1', () => {
      const [parsedString] = parseHedString('Duration/3 second', schemasByVersion.get('8.0.0'), false, false, false)
      assert.strictEqual(parsedString.tags[0].valueAsDefaultUnit(), 3)
    })

    it('converts only the default unit and its SI spelling in another factorless class', () => {
      // 8.0.0 weightUnits: default g (SI) with gram (SI) and pound (not SI). A class whose default is not SI
      // (intensityUnits: dB beside candela and cd) accepts only the default; no 8.0.0 tag uses that class.
      const convert = (text) =>
        parseHedString(text, schemasByVersion.get('8.0.0'), false, false, false)[0].tags[0].valueAsDefaultUnit()
      assert.strictEqual(convert('Weight/3 g'), 3)
      assert.strictEqual(convert('Weight/3 gram'), 3)
      assert.isNull(convert('Weight/3 pound'))
      assert.isNull(convert('Weight/3 kg'))
      // A compound default unit (speedUnits: m-per-s) is its own unmodified form; a modified component is not.
      assert.strictEqual(convert('Speed/3 m-per-s'), 3)
      assert.strictEqual(convert('Speed/3'), 3)
      assert.isNull(convert('Speed/3 km-per-s'))
    })

    it('accepts any unit of the class in a descriptor table', () => {
      assert.isEmpty(validateEvents('duration\tHED\n0\t(Duration/2 minute, (Red))\n', {}, '8.0.0'))
    })

    it('converts minutes in a schema with conversion factors', () => {
      assert.isEmpty(validateEvents(timeline('(Duration/2 minute, (Red))'), {}, '8.4.0'))
    })
  })

  // Specification 3.2.8.4: the group placed at the delayed time, and the rest of its row, keep the schema prefix of
  // each tag, so tags of different schemas are not taken for a repeated expression.
  describe('A Delay group keeps the schema prefixes of its tags', () => {
    let prefixedSchemas
    beforeAll(async () => {
      prefixedSchemas = await buildSchemasFromVersion('8.4.0, ts:8.3.0')
    })

    const validatePrefixedEvents = (rows) => {
      const tsvText = 'onset\tduration\tHED\n' + rows.join('\n') + '\n'
      const tsvFile = new BidsTsvFile('events', { path: 'events.tsv' }, parseTSV(tsvText), {}, new DefinitionManager())
      return errorCodes(tsvFile.validate(prefixedSchemas))
    }

    it('in the rest of the row', () => {
      assert.isEmpty(validatePrefixedEvents(['1.0\t0\tts:Red, (Delay/2 s, (Blue))', '1.0\t0\tRed']))
      assert.deepEqual(validatePrefixedEvents(['1.0\t0\tts:Red, (Delay/2 s, (Blue))', '1.0\t0\tts:Red']), [
        'TAG_EXPRESSION_REPEATED',
      ])
    })

    it('in the group placed at the delayed time without its Delay tag', () => {
      assert.isEmpty(
        validatePrefixedEvents(['1.0\t0\t(ts:Duration/1 s, Delay/2 s, (Blue))', '3.0\t0\t(Duration/1 s, (Blue))']),
      )
      assert.deepEqual(
        validatePrefixedEvents(['1.0\t0\t(ts:Duration/1 s, Delay/2 s, (Blue))', '3.0\t0\t(ts:Duration/1 s, (Blue))']),
        ['TAG_EXPRESSION_REPEATED'],
      )
    })
  })
})

// Specification Appendix A.6.1: refuse a file whose file version major number is not 1.
describe('File version of reserved_tags.json', () => {
  const check = (fields) => () =>
    checkFileVersion({ ...reservedTagsData, ...fields }, 'fileVersion', 'reserved_tags.json')
  const refusal = (fn) => {
    const error = assert.throws(fn, IssueError)
    assert.strictEqual(error.issue.internalCode, 'internalError')
    return error.message
  }

  it('the packaged file carries an X.Y.Z specificationVersion and a fileVersion with major 1', () => {
    assert.match(reservedTagsData.specificationVersion, /^\d+\.\d+\.\d+$/)
    assert.match(reservedTagsData.fileVersion, /^1\.\d+\.\d+$/)
    assert.doesNotThrow(check({}))
  })

  it.each(['1.0.0', '1.4.0', '1.0.7'])('accepts fileVersion %s', (version) => {
    assert.doesNotThrow(check({ fileVersion: version }))
  })

  it.each([
    ['major 2', '2.0.0'],
    ['major 0', '0.9.0'],
    ['two parts', '1.0'],
    ['a prefix', 'v1.0.0'],
    ['a number', 1],
  ])('refuses %s', (title, version) => {
    const message = refusal(check({ fileVersion: version }))
    assert.include(message, `reserved_tags.json has fileVersion ${JSON.stringify(version)}`)
  })

  it('refuses a file without fileVersion, including one with the character-sets spelling', () => {
    const { fileVersion, ...withoutVersion } = reservedTagsData
    assert.include(
      refusal(() => checkFileVersion(withoutVersion, 'fileVersion', 'reserved_tags.json')),
      'reserved_tags.json has fileVersion missing',
    )
    assert.include(
      refusal(() =>
        checkFileVersion({ ...withoutVersion, file_version: fileVersion }, 'fileVersion', 'reserved_tags.json'),
      ),
      'reserved_tags.json has fileVersion missing',
    )
  })

  it('refuses the packaged file when the module loads', async () => {
    await jest.isolateModulesAsync(async () => {
      jest.doMock('../../src/data/json/reserved_tags.json', () => ({ ...reservedTagsData, fileVersion: '2.0.0' }))
      const IsolatedIssueError = (await import('../../src/issues/issues')).IssueError
      let caught = null
      try {
        await import('../../src/parser/reservedChecker')
      } catch (error) {
        caught = error
      }
      assert.instanceOf(caught, IsolatedIssueError)
      assert.strictEqual(caught.issue.internalCode, 'internalError')
      assert.include(caught.message, 'reserved_tags.json has fileVersion "2.0.0"')
    })
    jest.dontMock('../../src/data/json/reserved_tags.json')
  })
})

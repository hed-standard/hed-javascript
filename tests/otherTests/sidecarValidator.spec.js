import chai from 'chai'
const assert = chai.assert
import { beforeAll, describe, it } from '@jest/globals'

import { BidsSidecar } from '../../src/bids/types/json'
import { BidsTsvFile } from '../../src/bids/types/tsv'
import { buildSchemasFromVersion } from '../../src/schema/init'

describe('BidsHedSidecarValidator', () => {
  let hedSchemas

  beforeAll(async () => {
    hedSchemas = await buildSchemasFromVersion('8.4.0')
  })

  it('should stop before the full-validation pass when the string checks found errors', () => {
    // The missing definition is found by the string checks; the ungrouped Onset only by the full-validation pass.
    const sidecar = new BidsSidecar(
      'task-test_events.json',
      { path: 'task-test_events.json' },
      { event_code: { HED: { face: 'Def/Missing-def, Onset' } } },
    )
    const issues = sidecar.validate(hedSchemas)
    assert.deepStrictEqual(
      issues.map((issue) => issue.hedIssue.internalCode),
      ['missingDefinitionForDef'],
    )
  })

  it('should add the sidecar key and file path to definition and placeholder issues', () => {
    const sidecar = new BidsSidecar(
      'task-test_events.json',
      { path: 'task-test_events.json' },
      { event_code: { HED: { face: 'Def/Missing-def' } } },
    )
    const [issue] = sidecar.validate(hedSchemas)
    assert.strictEqual(issue.hedIssue.parameters.sidecarKey, 'event_code')
    assert.strictEqual(issue.hedIssue.parameters.filePath, 'task-test_events.json')
    assert.include(issue.issueMessage, 'File path: "task-test_events.json"')

    const valueSidecar = new BidsSidecar(
      'task-test_events.json',
      { path: 'task-test_events.json' },
      { age: { HED: 'Label/abc' } },
    )
    const [placeholderIssue] = valueSidecar.validate(hedSchemas)
    assert.strictEqual(placeholderIssue.hedIssue.internalCode, 'missingPlaceholder')
    assert.strictEqual(placeholderIssue.hedIssue.parameters.sidecarKey, 'age')
    assert.strictEqual(placeholderIssue.hedIssue.parameters.filePath, 'task-test_events.json')
    assert.include(placeholderIssue.issueMessage, 'File path: "task-test_events.json"')
  })

  const sidecarIssues = (sidecarData) =>
    new BidsSidecar('task-test_events.json', { path: 'task-test_events.json' }, sidecarData).validate(hedSchemas)

  const codes = (issues) => issues.map((issue) => issue.hedIssue.hedCode)

  const tableCodes = (contents, sidecarData) =>
    codes(
      new BidsTsvFile('events.tsv', { path: 'events.tsv' }, contents, sidecarData)
        .validate(hedSchemas)
        .filter((issue) => issue.severity === 'error'),
    )

  describe('substitution of curly-brace references', () => {
    const defs = { HED: { d1: '(Definition/MyDef, (Red))' } }

    it.each([
      ['a bare tag in a Duration group', { dur: { HED: '(Duration/#, {b})' }, b: { HED: { p: 'Red' } } }],
      [
        'a bare tag in an Onset group',
        { defs, a: { HED: { x: '(Onset, Def/MyDef, {b})' } }, b: { HED: { p: 'Red' } } },
      ],
      [
        'a column referenced twice',
        { defs, a: { HED: { x: '(Onset, Def/MyDef, {b}), {b}' } }, b: { HED: { p: 'Red' } } },
      ],
      ['a tag that needs a group', { a: { HED: { x: 'Blue, {b}' } }, b: { HED: { p: 'Onset' } } }],
      ['a later annotation', { dur: { HED: '(Duration/#, {b})' }, b: { HED: { p: '(Red)', q: 'Red' } } }],
      ['an annotation that fails by itself', { a: { HED: { x: 'Onset, {b}' } }, b: { HED: { p: 'Red' } } }],
    ])('should report one error when the only referenced column gives %s', (_, sidecarData) => {
      assert.deepStrictEqual(codes(sidecarIssues(sidecarData)), ['TAG_GROUP_ERROR'])
    })

    it.each([
      ['a value entry', { a: { HED: '(Duration/#, {b})' }, b: { HED: { p: '(Red)', q: 'n/a' } } }],
      ['a categorical entry', { a: { HED: { x: '(Duration/3 s, {b})' } }, b: { HED: { p: '(Red)', q: 'n/a' } } }],
      ['an entry with no other annotation', { a: { HED: { x: '(Duration/3 s, {b})' } }, b: { HED: { q: 'n/a' } } }],
    ])('should report one error when n/a leaves out a needed group in %s', (_, sidecarData) => {
      assert.deepStrictEqual(codes(sidecarIssues(sidecarData)), ['TEMPORAL_TAG_ERROR'])
      assert.deepStrictEqual(tableCodes('onset\ta\tb\n1.0\tx\tp\n', sidecarData), ['TEMPORAL_TAG_ERROR'])
    })

    it('should report a repeat once when another annotation is n/a', () => {
      const issues = sidecarIssues({ a: { HED: { x: 'Blue, {b}' } }, b: { HED: { p: 'Blue', q: 'n/a' } } })
      assert.deepStrictEqual(codes(issues), ['TAG_EXPRESSION_REPEATED'])
    })

    it('should report only the error of a blank annotation', () => {
      const issues = sidecarIssues({ a: { HED: { x: '(Duration/3 s, {b})' } }, b: { HED: { p: '(Red)', q: ' ' } } })
      assert.deepStrictEqual(codes(issues), ['SIDECAR_INVALID'])
    })

    it('should name the sidecar key and the annotation as written', () => {
      const [issue] = sidecarIssues({ dur: { HED: '(Duration/#, {b})' }, b: { HED: { p: 'Red' } } })
      assert.strictEqual(issue.hedIssue.parameters.sidecarKey, 'dur')
      assert.strictEqual(issue.hedIssue.parameters.filePath, 'task-test_events.json')
      assert.include(issue.issueMessage, '(Duration/#, {b})')
    })

    it.each([
      ['every annotation supplies the tag group', { dur: { HED: '(Duration/#, {b})' }, b: { HED: { p: '(Red)' } } }],
      [
        'the annotation is n/a and nothing is needed',
        { defs, a: { HED: { x: '(Onset, Def/MyDef, {b})' } }, b: { HED: { p: '(Red)', q: 'n/a' } } },
      ],
      [
        'only the reference is left out for n/a',
        { a: { HED: { x: '{b}', y: 'Red, ({b})' } }, b: { HED: { q: 'n/a' } } },
      ],
      ['both annotations have a placeholder', { a: { HED: '(Label/#, {b})' }, b: { HED: 'Label/#' } }],
      [
        'another column is referenced',
        {
          defs,
          a: { HED: { x: '(Onset, Def/MyDef, {b}, {c})' } },
          b: { HED: { p: 'Red' } },
          c: { HED: { q: '(Blue)' } },
        },
      ],
      [
        'the HED column is referenced too',
        { defs, a: { HED: { x: '(Onset, Def/MyDef, {b}, {HED})' } }, b: { HED: { p: 'Red' } } },
      ],
    ])('should accept the sidecar when %s', (_, sidecarData) => {
      assert.deepStrictEqual(sidecarIssues(sidecarData), [])
    })
  })

  describe('definitions in an entry that curly braces reference', () => {
    const b = { HED: { p: '(Definition/New, (Red))' } }
    const c = { HED: { p: 'Green' } }

    it.each([
      ['alone', { a: { HED: { x: '{b}' } }, b }],
      ['beside a tag', { a: { HED: { x: 'Blue, {b}' } }, b }],
      ['beside another reference', { a: { HED: { x: '(Blue, {b}), {c}' } }, b, c }],
      ['beside the HED column', { a: { HED: { x: 'Blue, {b}, {HED}' } }, b }],
      ['in a value entry', { a: { HED: 'Label/#, {b}, {c}' }, b, c }],
      ['in two entries', { a: { HED: { x: '(Blue, {b})' } }, c: { HED: { x: '(Green, {b})' } }, b }],
      ['when it is one string', { a: { HED: { x: 'Blue, {b}, {c}' } }, b: { HED: b.HED.p }, c }],
    ])('should give one error for an entry referenced %s', (_, sidecarData) => {
      const issues = sidecarIssues(sidecarData)
      assert.deepStrictEqual(codes(issues), ['DEFINITION_INVALID'])
      assert.strictEqual(issues[0].hedIssue.internalCode, 'definitionInReferencedEntry')
      assert.strictEqual(issues[0].hedIssue.parameters.sidecarKey, 'b')
      assert.include(issues[0].hedIssue.parameters.definition, 'Definition/New')
    })

    it('should give one error for each definition', () => {
      const two = { HED: { p: '(Definition/New, (Red))', q: '(Definition/Other, (Blue))' } }
      const issues = sidecarIssues({ a: { HED: { x: 'Blue, {b}' } }, b: two })
      assert.deepStrictEqual(codes(issues), ['DEFINITION_INVALID', 'DEFINITION_INVALID'])
    })

    it('should give one error whether or not the table has the column', () => {
      const sidecarData = { a: { HED: { x: '(Blue, {b}), {c}' } }, b, c }
      assert.deepStrictEqual(tableCodes('onset\ta\tb\tc\n1.0\tx\tp\tp\n', sidecarData), ['DEFINITION_INVALID'])
      assert.deepStrictEqual(tableCodes('onset\ta\tc\n1.0\tx\tp\n', sidecarData), ['DEFINITION_INVALID'])
    })

    it('should accept a definitions entry that is not referenced', () => {
      assert.deepStrictEqual(sidecarIssues({ a: { HED: { x: 'Blue, {c}, Def/New' } }, b, c }), [])
    })
  })

  describe('a column name with a # in curly braces', () => {
    const column = { HED: { x: 'Red' } }

    it.each([
      ['a value entry with a placeholder', { a: { HED: '(Label/#, {col#1})' }, 'col#1': column }],
      ['a categorical entry', { a: { HED: { abc: '(Blue, {col#1})' } }, 'col#1': column }],
    ])('should not count as a placeholder in %s', (_, sidecarData) => {
      assert.deepStrictEqual(sidecarIssues(sidecarData), [])
      assert.deepStrictEqual(tableCodes('onset\ta\tcol#1\n1.0\tabc\tx\n', sidecarData), [])
    })

    it('should not supply the placeholder that a value entry needs', () => {
      const issues = sidecarIssues({ a: { HED: 'Blue, {col#1}' }, 'col#1': column })
      assert.deepStrictEqual(codes(issues), ['PLACEHOLDER_INVALID'])
    })

    it('should be kept when a row fills the placeholder', () => {
      const sidecarData = { a: { HED: 'Label/#, {col#1}' }, 'col#1': column }
      assert.deepStrictEqual(tableCodes('onset\ta\tcol#1\tHED\n1.0\tabc\tx\tRed\n', sidecarData), [
        'TAG_EXPRESSION_REPEATED',
      ])
    })
  })

  describe('entries with definitions', () => {
    const d1 = '(Definition/X, (Red))'

    it.each([
      ['an ordinary annotation after the definition', { d1, d2: 'Blue' }, 'Blue'],
      ['an ordinary annotation before the definition', { d2: 'Blue', d1 }, 'Blue'],
      ['two definitions', { d1, d2: '(Definition/Y, (Red))', d3: 'Blue' }, 'Blue'],
      ['an annotation with a placeholder', { d1, d2: 'Label/#' }, 'Label/#'],
      ['an n/a annotation', { d1, d2: 'n/a' }, 'n/a'],
    ])('should report one error for an entry with a definition and %s', (_, entry, string) => {
      const issues = sidecarIssues({ defs: { HED: entry } })
      assert.deepStrictEqual(codes(issues), ['DEFINITION_INVALID'])
      assert.strictEqual(issues[0].hedIssue.internalCode, 'definitionInMixedEntry')
      assert.strictEqual(issues[0].hedIssue.parameters.sidecarKey, 'defs')
      assert.strictEqual(issues[0].hedIssue.parameters.string, string)
    })

    it('should report only the error of an annotation that is invalid by itself', () => {
      const issues = sidecarIssues({ defs: { HED: { d1, d2: 'Blue, Blue' } } })
      assert.deepStrictEqual(codes(issues), ['TAG_EXPRESSION_REPEATED'])
    })

    it('should accept an entry that holds only definitions, beside an annotated column', () => {
      const issues = sidecarIssues({ defs: { HED: { d1, d2: '(Definition/Y)' } }, a: { HED: { x: 'Blue', y: 'n/a' } } })
      assert.deepStrictEqual(issues, [])
    })
  })

  describe('placeholders of a Def-expand group', () => {
    const defs = { HED: { d1: '(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))' } }
    const group = '(Def-expand/Acc/#, (Acceleration/# m-per-s^2, Red))'

    it.each([
      ['by itself', group],
      ['inside another group', `(Blue, ${group})`],
    ])('should count as one %s', (_, annotation) => {
      assert.deepStrictEqual(sidecarIssues({ defs, a: { HED: annotation } }), [])
    })

    it.each([
      ['another placeholder beside the group', `${group}, Label/#`, 'PLACEHOLDER_INVALID'],
      ['two such groups', `(Blue, ${group}), ${group}`, 'PLACEHOLDER_INVALID'],
      ['no placeholder', '(Def-expand/Acc/4.5, (Acceleration/4.5 m-per-s^2, Red))', 'PLACEHOLDER_INVALID'],
      [
        'the placeholder only on the tag',
        '(Def-expand/Acc/#, (Acceleration/4.5 m-per-s^2, Red))',
        'DEF_EXPAND_INVALID',
      ],
      ['the placeholder only inside', '(Def-expand/Acc/4.5, (Acceleration/# m-per-s^2, Red))', 'DEF_EXPAND_INVALID'],
      ['other contents', '(Def-expand/Acc/#, (Acceleration/# m-per-s^2, Label/#))', 'DEF_EXPAND_INVALID'],
    ])('should report one error for a value entry with %s', (_, annotation, code) => {
      assert.deepStrictEqual(codes(sidecarIssues({ defs, a: { HED: annotation } })), [code])
    })

    it('should refuse the placeholder in a categorical entry', () => {
      assert.deepStrictEqual(codes(sidecarIssues({ defs, a: { HED: { x: group } } })), ['PLACEHOLDER_INVALID'])
    })

    it('should take the value of a row in both places', () => {
      assert.deepStrictEqual(tableCodes('onset\ta\n1.0\t4.5\n', { defs, a: { HED: group } }), [])
    })

    it('should take the value of a row in both places when the column is referenced in curly braces', () => {
      const sidecarData = { defs, a: { HED: group }, b: { HED: { x: '(Blue, {a})' } } }
      assert.deepStrictEqual(tableCodes('onset\ta\tb\n1.0\t4.5\tx\n', sidecarData), [])
      assert.deepStrictEqual(tableCodes('onset\ta\tb\n1.0\t4.5\tn/a\n', sidecarData), [])
    })

    it('should still refuse a value of a row that the definition does not allow', () => {
      assert.isNotEmpty(tableCodes('onset\ta\n1.0\tabc\n', { defs, a: { HED: group } }))
    })
  })
})

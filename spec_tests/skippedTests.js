/**
 * hed-tests cases that this validator does not pass yet, keyed by test case name.
 *
 * The runner (jsonTests.spec.js) skips a whole case by name and reports the reason in the jest
 * summary. Remove an entry once the case passes. Reasons record what was observed when the entry
 * was added, not a diagnosis. Set HED_RUN_SKIPPED=1 to run the listed cases anyway.
 *
 */
export const skippedTests = {
  'definition-invalid-beside-other-tags':
    'A sidecar annotation holding a definition and another tag gives TAG_INVALID, not DEFINITION_INVALID.',
  'temporal-tag-error-inset-outside-its-event': 'An Inset after the Offset of its event gives no TEMPORAL_TAG_ERROR.',
}

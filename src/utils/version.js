/**
 * Version utilities.
 * @module
 */

import valid from 'semver/functions/valid'

/**
 * Determine whether a value is a semantic version exactly as written: major.minor.patch with optional -prerelease and
 * +build parts, and nothing else.
 *
 * The semver package also accepts a leading "v" and surrounding spaces, which semver.org does not.
 *
 * @param {*} version The value to test.
 * @returns {boolean} Whether the value is a semantic version.
 */
export function isSemanticVersion(version) {
  return typeof version === 'string' && /^\d\S*$/.test(version) && valid(version) !== null
}

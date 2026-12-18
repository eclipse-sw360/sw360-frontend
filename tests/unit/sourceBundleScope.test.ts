// Copyright (C) SW360 Frontend Authors. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { includeSubProjects } from '../../src/app/[locale]/projects/generateSourceCode/[id]/components/sourceBundleScope'

test('defaults to the current project when the query is missing', () => {
    expect(includeSubProjects(null)).toBe(false)
})

test('includes subprojects only for an explicit true value', () => {
    expect(includeSubProjects('true')).toBe(true)
    expect(includeSubProjects('false')).toBe(false)
    expect(includeSubProjects('')).toBe(false)
    expect(includeSubProjects('invalid')).toBe(false)
})

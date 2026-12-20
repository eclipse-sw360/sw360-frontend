// Copyright (C) Raj Aryan, 2027. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { projectUsageCounts } from '../../src/components/ResourcesUsing/projectUsage'

test('includes visible and restricted projects in the total', () => {
    expect(projectUsageCounts(3, 2)).toEqual({ total: 5, hasProjects: true })
    expect(projectUsageCounts(3, undefined)).toEqual({ total: 3, hasProjects: true })
})

test('shows usage when all projects are restricted', () => {
    expect(projectUsageCounts(0, 2)).toEqual({ total: 2, hasProjects: true })
    expect(projectUsageCounts(0, null)).toEqual({ total: 0, hasProjects: false })
})

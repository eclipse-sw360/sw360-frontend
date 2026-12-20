// SPDX-License-Identifier: EPL-2.0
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

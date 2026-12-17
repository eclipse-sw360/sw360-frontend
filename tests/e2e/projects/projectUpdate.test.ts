// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { projectFixtures } from './fixtures'
import { selectors } from './selectors'
import {
    clickFormTab,
    createProjectApi,
    deleteProjectApi,
    fillProjectSummary,
    gotoEditFromDetail,
    gotoProjectsPage,
    waitForProjectPageLoad,
} from './utils'

/**
 * Projects Update — Tests for editing existing projects.
 */
test.describe('Projects - Update', () => {
    let projectId: string

    test.beforeAll(async () => {
        projectId = await createProjectApi({
            name: projectFixtures.update.original.name,
            version: projectFixtures.update.original.version,
            visibility: projectFixtures.update.original.visibility,
            projectType: projectFixtures.update.original.projectType,
            description: projectFixtures.update.original.description,
        })
    })

    test.afterAll(async () => {
        await deleteProjectApi(projectId)
    })

    test('TC35: Navigate to edit page from detail page', async ({ page }) => {
        await page.goto(`/projects/detail/${projectId}`)
        await waitForProjectPageLoad(page)

        await gotoEditFromDetail(page)
        expect(page.url()).toContain(`/projects/edit/${projectId}`)
    })

    test('TC36: Edit page pre-populates existing project data', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        const nameInput = page.locator(selectors.form.name)
        await expect(nameInput).toHaveValue(projectFixtures.update.original.name)

        const versionInput = page.locator(selectors.form.version)
        await expect(versionInput).toHaveValue(projectFixtures.update.original.version)
    })

    test('TC37: Update project name and version', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        const modified = projectFixtures.update.modified
        await fillProjectSummary(page, {
            name: modified.name,
            version: modified.version,
            description: modified.description,
        })

        await page.locator(selectors.actions.updateProject).click()

        // Should redirect to detail page
        await page.waitForURL('**/projects/detail/**', { timeout: 20000 })
    })

    test('TC38: Updated values persist after save', async ({ page }) => {
        // Re-do the update in case TC37 had timing issues, then verify
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        const modified = projectFixtures.update.modified
        await fillProjectSummary(page, {
            name: modified.name,
            version: modified.version,
        })
        await page.locator(selectors.actions.updateProject).click()
        await page.waitForURL('**/projects/detail/**', { timeout: 30000 })
        await waitForProjectPageLoad(page)

        await expect(page.getByText(modified.name).first()).toBeVisible({ timeout: 10000 })
    })

    test('TC39: Update project type via dropdown', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        await page.locator(selectors.form.projectType).selectOption('SERVICE')
        await page.locator(selectors.actions.updateProject).click()

        await page.waitForURL('**/projects/detail/**', { timeout: 20000 })
    })

    test('TC40: Update administration clearing fields', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        await clickFormTab(page, 'Administration')

        await page.locator(selectors.admin.clearingSummary).fill('Updated clearing summary')

        // clearingTeam is a <select>, use selectOption
        // Go back to Summary tab to submit (button is above tabs)
        await page.locator(selectors.actions.updateProject).click()
        await page.waitForURL('**/projects/detail/**', { timeout: 20000 })
    })

    test('TC41: Edit page has Delete Project button', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        await expect(page.getByRole('button', { name: /delete project/i })).toBeVisible()
    })

    test('TC42: Cancel on edit page returns to project detail page', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        await page.getByRole('button', { name: 'Cancel' }).click()
        await page.waitForURL('**/projects/detail/**', { timeout: 10000 })
        await expect(page).toHaveURL(new RegExp(`/projects/detail/${projectId}`))
    })

    test('TC43: Edit page shows all form tabs', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)

        await expect(page.getByText('Summary', { exact: true }).first()).toBeVisible()
        await expect(page.getByText('Administration', { exact: true }).first()).toBeVisible()
        await expect(page.getByText('Linked Releases and Projects')).toBeVisible()
        await expect(page.getByText('Linked Packages').first()).toBeVisible()
    })
})

test.describe('Deprecated project releases', () => {
    test.use({ storageState: 'tests/.auth/clearingAdmin.json' })

    test('project release search identifies deprecated components without preventing linking', async ({ page }) => {
        let requestedDeprecation = false
        await page.route('**/resource/api/**', async (route) => {
            const url = new URL(route.request().url())
            if (url.pathname.endsWith('/projects/test-project')) {
                await route.fulfill({ json: { id: 'test-project', name: 'Test Project', roles: {}, _embedded: {} } })
            } else if (url.pathname.endsWith('/releases')) {
                requestedDeprecation = url.searchParams.get('includeComponentDeprecation') === 'true'
                await route.fulfill({
                    json: {
                        page: { size: 2, totalElements: 2, totalPages: 1, number: 0 },
                        _embedded: {
                            'sw360:releases': [
                                {
                                    id: 'old-release',
                                    name: 'Old component',
                                    version: '1.0',
                                    clearingState: 'APPROVED',
                                    _links: { 'sw360:component': { href: '/components/old' } },
                                    _embedded: { 'sw360:component': { deprecated: true } },
                                },
                                {
                                    id: 'new-release',
                                    name: 'Current component',
                                    version: '2.0',
                                    clearingState: 'APPROVED',
                                    _links: { 'sw360:component': { href: '/components/current' } },
                                    _embedded: { 'sw360:component': { deprecated: false } },
                                },
                            ],
                        },
                    },
                })
            } else {
                await route.fulfill({ json: { _embedded: {} } })
            }
        })

        await page.goto('/en/projects/edit/test-project?tab=linkedProjectsAndReleases')
        await page.getByRole('button', { name: 'Add Releases' }).click()
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('button', { name: 'Search', exact: true }).click()
        const oldRow = dialog.getByRole('row').filter({ hasText: 'Old component' })
        const currentRow = dialog.getByRole('row').filter({ hasText: 'Current component' })
        await expect(oldRow).toContainText('Deprecated')
        await expect(oldRow.getByRole('link', { name: 'Old component' })).toHaveAttribute('href', '/components/detail/old')
        await expect(currentRow).not.toContainText('Deprecated')
        expect(requestedDeprecation).toBe(true)
        await oldRow.getByRole('checkbox').check()
        await dialog.getByRole('button', { name: 'Link Releases' }).click()
        await expect(page.getByRole('row').filter({ hasText: 'Old component' })).toBeVisible()
    })
})

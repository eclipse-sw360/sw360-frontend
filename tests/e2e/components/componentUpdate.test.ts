// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { selectors } from './selectors'
import {
    clickButtonPreventingLink,
    createComponentApi,
    deleteComponentApi,
    fillComponentSummary,
    gotoEditFromDetail,
    waitForComponentPageLoad,
} from './utils'

const ts = Date.now().toString(36)

/**
 * Components Update — Tests for the edit page and update flow.
 */
test.describe.configure({ mode: 'serial' })
test.describe('Components - Update', () => {
    let componentId: string
    let successorComponentId: string
    const originalName = `PW Comp Update ${ts}`
    const successorName = `PW Successor ${ts}`
    const updatedDescription = 'Updated description by Playwright test'

    test.beforeAll(async () => {
        componentId = await createComponentApi({
            name: originalName,
            categories: 'Library',
            componentType: 'OSS',
            description: 'Original description before update',
        })
        successorComponentId = await createComponentApi({
            name: successorName,
            categories: 'Library',
            componentType: 'OSS',
        })
    })

    test.afterAll(async () => {
        await deleteComponentApi(componentId)
        await deleteComponentApi(successorComponentId)
    })

    // ─── Navigate to Edit ────────────────────────────────

    test('TC44: Navigate to edit page from detail', async ({ page }) => {
        await page.goto(`/components/detail/${componentId}`)
        await waitForComponentPageLoad(page)
        await gotoEditFromDetail(page)
        await expect(page).toHaveURL(new RegExp(`/components/edit/${componentId}`))
    })

    // ─── Edit Page Tabs ──────────────────────────────────

    test('TC45: Edit page shows Summary, Release, Attachments tabs', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        for (const tabName of ['Summary', 'Attachments']) {
            await expect(page.getByRole('tab', { name: tabName }).first()).toBeVisible({ timeout: 10000 })
        }
    })

    // ─── Pre-populated Fields ────────────────────────────

    test('TC46: Edit page has pre-populated name', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.form.name)).toHaveValue(originalName, { timeout: 10000 })
    })

    test('TC47: Edit page has pre-populated component type', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.form.componentType)).toHaveValue('OSS', { timeout: 15000 })
    })

    test('TC48: Edit page has pre-populated description', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.form.description)).toHaveValue('Original description before update')
    })

    // ─── Update Flow ─────────────────────────────────────

    test('TC49: Update component description', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        // Ensure the form is fully loaded with data before modifying
        await expect(page.locator(selectors.form.name)).toHaveValue(originalName, { timeout: 15000 })
        await fillComponentSummary(page, { description: updatedDescription })
        // Wait for React to process the state update and re-render
        await page.waitForTimeout(1000)

        // Track the PATCH response status
        let patchStatus = 0
        page.on('response', (resp) => {
            if (resp.url().includes(`/components/${componentId}`) && resp.request().method() === 'PATCH') {
                patchStatus = resp.status()
            }
        })

        // Prevent the parent <Link> from navigating (it points to the same edit page)
        await clickButtonPreventingLink(page.locator(selectors.actions.updateComponent))

        // Should redirect to detail page after PATCH completes
        await page.waitForURL(`**/components/detail/${componentId}**`, { timeout: 30000 })
        expect(patchStatus).toBe(200)
    })

    test('TC50: Updated description persists after reload', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.form.description)).toHaveValue(updatedDescription, { timeout: 15000 })
    })

    test('TC51: Update component type', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        // Ensure form data is loaded before modifying
        await expect(page.locator(selectors.form.name)).not.toHaveValue('', { timeout: 15000 })
        await page.locator(selectors.form.componentType).selectOption('INTERNAL')
        // Verify the select value changed
        await expect(page.locator(selectors.form.componentType)).toHaveValue('INTERNAL')
        // Wait for React to process the state update and re-render
        await page.waitForTimeout(1000)

        let patchStatus = 0
        page.on('response', (resp) => {
            if (resp.url().includes(`/components/${componentId}`) && resp.request().method() === 'PATCH') {
                patchStatus = resp.status()
            }
        })

        await clickButtonPreventingLink(page.locator(selectors.actions.updateComponent))
        await page.waitForURL(`**/components/detail/${componentId}**`, { timeout: 30000 })
        expect(patchStatus).toBe(200)
    })

    test('TC52: Updated component type persists', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.form.componentType)).toHaveValue('INTERNAL', { timeout: 15000 })
    })

    test('TC52a: users without the Clearing Admin role cannot deprecate a component', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)

        await expect(page.getByRole('switch', { name: 'Deprecated' })).toBeDisabled()
    })

    // ─── Cancel from Edit ────────────────────────────────

    test('TC53: Cancel button returns to detail page', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await page.locator(selectors.actions.cancelButton).click()
        await page.waitForURL(`**/components/detail/${componentId}**`, { timeout: 30000 })
    })

    // ─── Delete Button on Edit Page ──────────────────────

    test('TC54: Delete Component button visible on edit page', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.locator(selectors.actions.deleteComponent).first()).toBeVisible({ timeout: 10000 })
    })

    // ─── Update Component URL Fields ─────────────────────

    test('TC55: Update homepage URL', async ({ page }) => {
        await page.goto(`/components/edit/${componentId}`)
        await waitForComponentPageLoad(page)
        // Ensure form data is loaded before modifying
        await expect(page.locator(selectors.form.name)).not.toHaveValue('', { timeout: 15000 })
        await fillComponentSummary(page, { homepage: 'https://updated-homepage.example.com' })
        // Wait for React to process the state update and re-render
        await page.waitForTimeout(1000)

        await clickButtonPreventingLink(page.locator(selectors.actions.updateComponent))
        await page.waitForURL(`**/components/detail/${componentId}**`, { timeout: 30000 })
        // Verify on detail page
        await expect(page.getByText('https://updated-homepage.example.com').first()).toBeVisible({ timeout: 15000 })
    })
})

test.describe('Component deprecation and successor', () => {
    test.use({ storageState: 'tests/.auth/clearingAdmin.json' })

    test('newly deprecated component shows no successor until one is selected', async ({ page }) => {
        let updateAttempts = 0
        let eligibilityChecks = 0
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            if (route.request().method() === 'PATCH') {
                updateAttempts++
            }
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Successor loading test',
                    componentType: 'OSS',
                    deprecated: false,
                    _embedded: {},
                },
            })
        })
        await page.route('**/resource/api/components?**', async (route) => {
            await route.fulfill({
                json: {
                    page: { size: 1, totalElements: 1, totalPages: 1, number: 0 },
                    _embedded: { 'sw360:components': [{ id: 'successor-test', name: 'Replacement Component' }] },
                },
            })
            await page.route('**/resource/api/moderationrequest/validate**', async (route) => {
                eligibilityChecks++
                await route.fulfill({ status: 200, json: {} })
            })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        await expect(page.getByRole('status').filter({ hasText: 'This component is deprecated' })).not.toBeVisible()
        await page.getByRole('button', { name: 'Mark this component as deprecated and select an alternative.' }).hover()
        await expect(page.getByRole('tooltip')).toContainText('Mark this component as deprecated')
        await page.getByRole('switch', { name: 'Deprecated' }).check()
        await expect(page.getByText('Successor Component: None')).toBeVisible()
        await page.getByRole('button', { name: 'Update Component' }).click()
        await expect(page.locator('#form_submit').getByRole('alert')).toContainText('Select a successor component')
        expect(eligibilityChecks).toBe(0)
        expect(updateAttempts).toBe(0)
        await page.getByRole('button', { name: 'Select Successor Component' }).click()
        await page.getByRole('textbox', { name: 'Enter Search Text' }).fill('Replacement')
        await page.getByRole('button', { name: 'Search', exact: true }).click()
        await page.getByRole('dialog').getByRole('radio').check()
        await page.getByRole('dialog').getByRole('button', { name: 'Select Successor Component' }).click()
        await expect(page.getByText('Successor Component: Replacement Component')).toBeVisible()
        await expect(page.locator('#form_submit').getByRole('alert')).not.toBeVisible()
        const updateRequest = page.waitForRequest(
            (request) => request.url().includes('/components/successor-loading-test') && request.method() === 'PATCH',
        )
        await page.getByRole('button', { name: 'Update Component' }).click()
        expect((await updateRequest).postDataJSON()).toMatchObject({
            deprecated: true,
            successorComponentId: 'successor-test',
        })
    })

    test('saved successor name is loaded', async ({ page }) => {
        let savedDeprecated = true
        let savedSuccessor: string | null = 'successor-test'
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            if (route.request().method() === 'PATCH') {
                const payload = route.request().postDataJSON() as { deprecated: boolean; successorComponentId: string | null }
                savedDeprecated = payload.deprecated
                savedSuccessor = payload.successorComponentId
            }
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Successor loading test',
                    componentType: 'OSS',
                    deprecated: savedDeprecated,
                    successorComponentId: savedSuccessor,
                    _embedded: {},
                },
            })
        })
        await page.route('**/resource/api/components/successor-test', async (route) => {
            await route.fulfill({ json: { id: 'successor-test', name: 'Replacement Component' } })
        })
        await page.route('**/resource/api/components?**', async (route) => {
            await route.fulfill({
                json: {
                    page: { size: 1, totalElements: 1, totalPages: 1, number: 0 },
                    _embedded: { 'sw360:components': [{ id: 'successor-test', name: 'Replacement Component' }] },
                },
            })

        })
        await page.route('**/resource/api/moderationrequest/validate**', async (route) => {
            await route.fulfill({ status: 200, json: {} })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        await expect(page.getByRole('dialog')).not.toBeVisible()
        const banner = page.getByRole('status').filter({ hasText: 'This component is deprecated' })
        await expect(banner).toHaveClass(/alert-warning/)
        const successorLink = banner.getByRole('link', { name: 'Replacement Component' })
        await expect(successorLink).toHaveAttribute('href', '/components/detail/successor-test')
        await page.getByRole('tab', { name: 'Attachments' }).click()
        await expect(banner).toBeVisible()
        await expect(successorLink).toBeVisible()
        await page.getByRole('tab', { name: 'Summary' }).click()
        await expect(page.getByText('Successor Component: Replacement Component')).toBeVisible()

        const deprecated = page.getByRole('switch', { name: 'Deprecated' })
        const slider = page.locator('.flag-switch .slider')
        await expect(slider).toHaveCSS('background-color', 'rgb(93, 142, 169)')
        await deprecated.click()
        const confirmation = page.getByRole('dialog')
        await expect(confirmation).toContainText('The successor component will be cleared')
        await confirmation.getByRole('button', { name: 'Cancel' }).click()
        await expect(deprecated).toBeChecked()
        await expect(page.getByText('Successor Component: Replacement Component')).toBeVisible()
        await deprecated.click()
        await confirmation.getByRole('button', { name: 'Confirm' }).click()
        await expect(deprecated).not.toBeChecked()
        await expect(successorLink).toBeVisible()
        await expect(slider).toHaveCSS('background-color', 'rgb(204, 204, 204)')
        await expect(page.getByText('Successor Component: Replacement Component')).not.toBeVisible()
        const updateRequest = page.waitForRequest(
            (request) => request.url().includes('/components/successor-loading-test') && request.method() === 'PATCH',
        )
        await page.getByRole('button', { name: 'Update Component' }).click()
        expect((await updateRequest).postDataJSON()).toMatchObject({
            deprecated: false,
            successorComponentId: null,
        })
        await page.waitForURL('**/components/detail/successor-loading-test')
        await page.goto('/en/components/edit/successor-loading-test')
        await expect(deprecated).not.toBeChecked()
        await expect(banner).not.toBeVisible()
        await deprecated.check()
        await expect(slider).toHaveCSS('background-color', 'rgb(93, 142, 169)')
        await page.getByRole('button', { name: 'Select Successor Component' }).click()
        await page.getByRole('textbox', { name: 'Enter Search Text' }).fill('Replacement')
        await page.getByRole('button', { name: 'Search', exact: true }).click()
        await page.getByRole('dialog').getByRole('radio').check()
        await page.getByRole('dialog').getByRole('button', { name: 'Select Successor Component' }).click()
        const enableRequest = page.waitForRequest(
            (request) => request.url().includes('/components/successor-loading-test') && request.method() === 'PATCH',
        )
        await page.getByRole('button', { name: 'Update Component' }).click()
        expect((await enableRequest).postDataJSON()).toMatchObject({
            deprecated: true,
            successorComponentId: 'successor-test',
        })
        await page.waitForURL('**/components/detail/successor-loading-test')
        await page.goto('/en/components/edit/successor-loading-test')
        await expect(deprecated).toBeChecked()
    })

    test('non-clearing users cannot change deprecation or its successor', async ({ page }) => {
        await page.route('**/api/auth/session**', async (route) => {
            await route.fulfill({
                json: {
                    user: { email: 'test@example.org', userGroup: 'USER', access_token: 'test-token' },
                    expires: '2099-01-01T00:00:00.000Z',
                },
            })
        })
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Successor loading test',
                    componentType: 'OSS',
                    deprecated: true,
                    _embedded: {},
                },
            })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        await expect(page.getByRole('switch', { name: 'Deprecated' })).toBeDisabled()
        await expect(page.getByRole('button', { name: 'Select Successor Component' })).toBeDisabled()
    })

    test('ordinary edits remain possible for legacy deprecated components without a successor', async ({ page }) => {
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Successor loading test',
                    componentType: 'OSS',
                    deprecated: true,
                    _embedded: {},
                },
            })
        })
        await page.route('**/resource/api/moderationrequest/validate**', async (route) => {
            await route.fulfill({ status: 200, json: {} })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        const updateRequest = page.waitForRequest(
            (request) => request.url().includes('/components/successor-loading-test') && request.method() === 'PATCH',
        )
        await page.getByRole('button', { name: 'Update Component' }).click()
        expect((await updateRequest).postDataJSON()).toMatchObject({ deprecated: true, successorComponentId: null })
    })

    test('failed successor lookup does not remain in loading state', async ({ page }) => {
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Successor loading test',
                    componentType: 'OSS',
                    deprecated: true,
                    successorComponentId: 'missing-successor',
                    _embedded: {},
                },
            })
        })
        await page.route('**/resource/api/components/missing-successor', async (route) => {
            await route.fulfill({ status: 404, json: { message: 'Component not found' } })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        await expect(page.getByText('Successor Component: Error')).toBeVisible()
        await expect(
            page.getByRole('status').filter({ hasText: 'This component is deprecated' }).getByRole('link', { name: 'Error' }),
        ).toHaveAttribute('href', '/components/detail/missing-successor')
    })

    test('deprecation banner remains visible across component tabs', async ({ page }) => {
        await page.route('**/resource/api/**', async (route) => {
            const path = new URL(route.request().url()).pathname
            if (path.endsWith('/components/successor-loading-test')) {
                await route.fulfill({
                    json: {
                        id: 'successor-loading-test',
                        name: 'Successor loading test',
                        componentType: 'OSS',
                        deprecated: true,
                        successorComponentId: 'successor-test',
                        _embedded: {},
                    },
                })
            } else if (path.endsWith('/components/successor-test')) {
                await route.fulfill({ json: { id: 'successor-test', name: 'Replacement Component' } })
            } else {
                await route.fulfill({ json: { _embedded: {} } })
            }
        })

        await page.goto('/en/components/detail/successor-loading-test')
        const banner = page.getByRole('status').filter({ hasText: 'This component is deprecated' })
        await expect(banner).toHaveClass(/alert-warning/)
        await expect(banner.getByRole('link', { name: 'Replacement Component' })).toBeVisible()
        await page.getByRole('tab', { name: 'Attachments' }).click()
        await expect(banner).toBeVisible()
        await expect(banner.getByRole('link', { name: 'Replacement Component' })).toBeVisible()
    })

    test('successor search supports browsing, pagination and both search modes', async ({ page }) => {
        const requests: URL[] = []
        await page.route('**/resource/api/components/successor-loading-test', async (route) => {
            await route.fulfill({
                json: {
                    id: 'successor-loading-test',
                    name: 'Current component',
                    componentType: 'OSS',
                    deprecated: false,
                    _embedded: {},
                },
            })
        })
        await page.route('**/resource/api/components?**', async (route) => {
            const url = new URL(route.request().url())
            requests.push(url)
            const secondPage = url.searchParams.get('page') === '1'
            const filtered = url.searchParams.has('name') || url.searchParams.has('searchText')
            const noResults = url.searchParams.get('name') === 'No match'
            await route.fulfill({
                json: {
                    page: {
                        size: 10,
                        totalElements: noResults ? 0 : filtered ? 1 : 11,
                        totalPages: noResults ? 0 : filtered ? 1 : 2,
                        number: secondPage ? 1 : 0,
                    },
                    _embedded: {
                        'sw360:components': noResults ? [] : filtered || secondPage
                            ? [{ id: 'successor-test', name: 'Replacement Component', componentType: 'OSS' }]
                            : [{ id: 'successor-loading-test', name: 'Current component', componentType: 'OSS' }],
                    },
                },
            })
        })

        await page.goto('/en/components/edit/successor-loading-test')
        await page.getByRole('switch', { name: 'Deprecated' }).check()
        await page.getByRole('button', { name: 'Select Successor Component' }).click()
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('button', { name: 'Search', exact: true }).click()
        await expect(dialog.getByRole('radio', { name: 'Current component' })).toBeDisabled()
        expect(requests[0].searchParams.has('name')).toBe(false)
        await dialog.getByRole('button', { name: '2', exact: true }).click()
        await dialog.getByRole('radio', { name: 'Replacement Component' }).check()
        await dialog.getByRole('button', { name: '1', exact: true }).click()
        await expect(dialog.getByRole('button', { name: 'Select Successor Component' })).toBeEnabled()
        await dialog.getByRole('button', { name: '2', exact: true }).click()
        await expect(dialog.getByRole('radio', { name: 'Replacement Component' })).toBeChecked()

        await dialog.getByRole('textbox', { name: 'Enter Search Text' }).fill('Replacement')
        await dialog.getByRole('textbox', { name: 'Enter Search Text' }).press('Enter')
        await expect.poll(() => requests.at(-1)?.searchParams.get('name')).toBe('Replacement')
        await expect(dialog.getByRole('radio', { name: 'Replacement Component' })).toBeVisible()
        await expect(dialog.getByRole('button', { name: 'Select Successor Component' })).toBeDisabled()
        expect(requests.at(-1)?.searchParams.get('page')).toBe('0')
        await dialog.getByRole('textbox', { name: 'Enter Search Text' }).fill('No match')
        await dialog.getByRole('button', { name: 'Search', exact: true }).click()
        await expect(dialog.getByText('No data available in table')).toBeVisible()
        await dialog.getByRole('textbox', { name: 'Enter Search Text' }).fill('Replacement')
        await dialog.getByRole('checkbox', { name: 'By Name Only' }).uncheck()
        await dialog.getByRole('button', { name: 'Search', exact: true }).click()
        await expect.poll(() => requests.at(-1)?.searchParams.get('searchText')).toBe('Replacement')
        await dialog.getByRole('radio', { name: 'Replacement Component' }).check()
        await dialog.getByRole('button', { name: 'Select Successor Component' }).click()
        await expect(page.getByText('Successor Component: Replacement Component')).toBeVisible()
    })
})

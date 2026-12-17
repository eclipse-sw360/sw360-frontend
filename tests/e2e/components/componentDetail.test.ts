// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, type Page, test } from '@playwright/test'
import { selectors } from './selectors'
import { clickDetailTab, createComponentApi, deleteComponentApi, waitForComponentPageLoad } from './utils'

const ts = Date.now().toString(36)

/**
 * Components Detail Page — Tests for all tabs and detail view rendering.
 */
test.describe('Components - Detail Page', () => {
    let componentId: string
    const componentName = `PW Comp Detail ${ts}`

    test.beforeAll(async () => {
        componentId = await createComponentApi({
            name: componentName,
            categories: 'Library',
            componentType: 'OSS',
            description: 'Component for testing detail page tabs',
        })
    })

    test.afterAll(async () => {
        await deleteComponentApi(componentId)
    })

    test.beforeEach(async ({ page }) => {
        await page.goto(`/components/detail/${componentId}`)
        await waitForComponentPageLoad(page)
        await expect(page.getByRole('tab', { name: 'Summary' }).first()).toBeVisible({ timeout: 15000 })
    })

    // ─── Tab Visibility ──────────────────────────────────────

    test('TC29: Detail page shows all expected tabs', async ({ page }) => {
        const expectedTabs = ['Summary', 'Release Overview', 'Attachments', 'Vulnerabilities', 'Change Log']
        for (const tab of expectedTabs) {
            await expect(page.getByRole('tab', { name: tab }).first()).toBeVisible()
        }
    })

    test('TC30: Summary tab is active by default', async ({ page }) => {
        await expect(page.getByRole('tab', { name: 'Summary' }).first()).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Summary Tab ─────────────────────────────────────────

    test('TC31: Summary tab displays component name', async ({ page }) => {
        await expect(page.getByText(componentName).first()).toBeVisible()
    })

    test('TC32: Summary tab displays component type', async ({ page }) => {
        await expect(page.getByText(/OSS/).first()).toBeVisible()
    })

    test('TC33: Summary tab displays description', async ({ page }) => {
        await expect(page.getByText('Component for testing detail page tabs')).toBeVisible()
    })

    test('TC34: Summary tab shows created by info', async ({ page }) => {
        await expect(page.getByText(/SW360 Admin|setup@sw360/).first()).toBeVisible()
    })

    // ─── Release Overview Tab ────────────────────────────────

    test('TC35: Release Overview tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Release Overview')
        await expect(page.getByRole('tab', { name: 'Release Overview' }).first()).toHaveAttribute(
            'aria-selected',
            'true',
        )
    })

    // ─── Attachments Tab ─────────────────────────────────────

    test('TC36: Attachments tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Attachments')
        await expect(page.getByRole('tab', { name: 'Attachments' }).first()).toHaveAttribute(
            'aria-selected',
            'true',
        )
    })

    // ─── Vulnerabilities Tab ─────────────────────────────────

    test('TC37: Vulnerabilities tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Vulnerabilities')
        await expect(page.getByRole('tab', { name: 'Vulnerabilities' }).first()).toHaveAttribute(
            'aria-selected',
            'true',
            { timeout: 10000 },
        )
    })

    // ─── Change Log Tab ──────────────────────────────────────

    test('TC38: Change Log tab renders', async ({ page }) => {
        await clickDetailTab(page, /Change Log/)
        await expect(page.getByRole('tab', { name: /Change Log/ }).first()).toHaveAttribute(
            'aria-selected',
            'true',
            { timeout: 10000 },
        )
    })

    // ─── Detail Page Buttons ─────────────────────────────────

    test('TC39: Edit component button is visible', async ({ page }) => {
        await expect(page.locator(selectors.detailActions.editButton).first()).toBeVisible()
    })

    test('TC40: Edit component button navigates to edit page', async ({ page }) => {
        await page.locator(selectors.detailActions.editButton).first().click()
        await page.waitForURL(`**/components/edit/${componentId}**`, { timeout: 15000 })
    })

    test('TC41: Merge button is visible on detail page', async ({ page }) => {
        await expect(page.locator(selectors.detailActions.mergeButton).first()).toBeVisible()
    })

    test('TC42: Split button is visible on detail page', async ({ page }) => {
        await expect(page.locator(selectors.detailActions.splitButton).first()).toBeVisible()
    })

    test('TC43: Subscribe button is visible', async ({ page }) => {
        const subscribeBtn = page.locator(selectors.detailActions.subscribeButton)
        const unsubscribeBtn = page.locator(selectors.detailActions.unsubscribeButton)
        // One of subscribe/unsubscribe should be visible
        const isSubscribe = await subscribeBtn.isVisible().catch(() => false)
        const isUnsubscribe = await unsubscribeBtn.isVisible().catch(() => false)
        expect(isSubscribe || isUnsubscribe).toBeTruthy()
    })
})

test.describe('Release cleanup and deprecation', () => {
    test.use({ storageState: 'tests/.auth/clearingAdmin.json' })

    async function mockRelease(
        page: Page,
        userGroup: string,
        patchStatus = 200,
        deprecatedComponent = false,
    ): Promise<void> {
        let needsCleanup: boolean | undefined
        await page.route('**/api/auth/session**', async (route) => {
            await route.fulfill({
                json: {
                    user: { email: 'test@example.org', userGroup, access_token: 'test-token' },
                    expires: '2099-01-01T00:00:00.000Z',
                },
            })
        })
        await page.route('**/resource/api/**', async (route) => {
            const request = route.request()
            const path = new URL(request.url()).pathname
            if (path.endsWith('/releases/cleanup-test')) {
                if (request.method() === 'PATCH') {
                    if (patchStatus !== 200) {
                        await route.fulfill({ status: patchStatus, json: { message: 'Update failed' } })
                        return
                    }
                    const payload = request.postDataJSON() as { needsCleanup: boolean }
                    needsCleanup = payload.needsCleanup
                }
                await route.fulfill({
                    json: {
                        id: 'cleanup-test',
                        name: 'Cleanup test',
                        version: '1.0',
                        clearingState: 'NEW_CLEARING',
                        needsCleanup,
                        _links: { 'sw360:component': { href: '/components/component-test' } },
                        _embedded: {},
                    },
                })
            } else if (path.endsWith('/components/component-test')) {
                await route.fulfill({
                    json: {
                        id: 'component-test',
                        name: 'Associated Component Name',
                        deprecated: deprecatedComponent,
                        successorComponentId: deprecatedComponent ? 'successor-test' : undefined,
                    },
                })
            } else if (path.endsWith('/components/successor-test')) {
                await route.fulfill({
                    json: {
                        id: 'successor-test',
                        name: 'Replacement Component',
                    },
                })
            } else if (path.endsWith('/components/component-test/releases')) {
                await route.fulfill({ json: { _embedded: { 'sw360:releaseLinks': [] } } })
            } else if (path.endsWith('/licenseFileList')) {
                await route.fulfill({ status: 404 })
            } else {
                await route.fulfill({ json: { _embedded: {} } })
            }
        })
        await page.goto('/en/components/releases/detail/cleanup-test')
    }

    test('clearing admin can set and clear the flag, which survives reload', async ({ page }) => {
        await mockRelease(page, 'CLEARING_ADMIN')
        const checkbox = page.getByRole('switch', { name: 'Needs Cleanup' })
        await expect(checkbox).toBeEnabled()
        await expect(checkbox).not.toBeChecked()
        await checkbox.click()
        await expect(checkbox).toBeChecked()
        await page.reload()
        await expect(checkbox).toBeChecked()
        await checkbox.click()
        await expect(checkbox).not.toBeChecked()
        await page.reload()
        await expect(checkbox).not.toBeChecked()
    })

    for (const userGroup of ['USER', 'CLEARING_EXPERT', 'SW360_ADMIN']) {
        test(`${userGroup} can see but cannot edit the flag`, async ({ page }) => {
            await mockRelease(page, userGroup)
            const checkbox = page.getByRole('switch', { name: 'Needs Cleanup' })
            await expect(checkbox).toBeVisible()
            await expect(checkbox).not.toBeChecked()
            await expect(checkbox).toBeDisabled()
        })
    }

    test('a failed update leaves the flag unchanged', async ({ page }) => {
        await mockRelease(page, 'CLEARING_ADMIN', 403)
        const checkbox = page.getByRole('switch', { name: 'Needs Cleanup' })
        await expect(checkbox).toBeEnabled()
        await checkbox.click()
        await expect(page.getByRole('alert').filter({ hasText: 'Something went wrong' })).toBeVisible()
        await expect(checkbox).not.toBeChecked()
    })

    test('a moderation request does not change the displayed flag', async ({ page }) => {
        await mockRelease(page, 'CLEARING_ADMIN', 202)
        const checkbox = page.getByRole('switch', { name: 'Needs Cleanup' })
        await expect(checkbox).toBeEnabled()
        await checkbox.click()
        await expect(page.getByRole('alert').filter({ hasText: 'Moderation request is created' })).toBeVisible()
        await expect(checkbox).not.toBeChecked()
    })

    test('release breadcrumbs show the associated component name', async ({ page }) => {
        await mockRelease(page, 'USER')
        await expect(page.getByRole('link', { name: 'Associated Component Name' })).toHaveAttribute(
            'href',
            '/en/components/detail/component-test',
        )
    })

    test('release details show the deprecated component alternative by name', async ({ page }) => {
        await mockRelease(page, 'USER', 200, true)
        const deprecationMessage = page.getByRole('status')
        await expect(deprecationMessage).toContainText('Deprecated')
        await expect(deprecationMessage.getByRole('link', { name: 'Replacement Component' })).toHaveAttribute(
            'href',
            '/en/components/detail/successor-test',
        )
    })
})

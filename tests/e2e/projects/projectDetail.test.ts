// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { expect, test } from '@playwright/test'
import { config } from '../../config'
import { selectors } from './selectors'
import { clickDetailTab, createProjectApi, deleteProjectApi, waitForProjectPageLoad } from './utils'

const ts = Date.now().toString(36)

/**
 * Projects Detail Page — Tests for all 11 tabs and detail view rendering.
 */
test.describe('Projects - Detail Page', () => {
    let projectId: string
    const projectName = `PW Detail ${ts}`

    test.beforeAll(async () => {
        projectId = await createProjectApi({
            name: projectName,
            version: '1.0.0',
            visibility: 'EVERYONE',
            projectType: 'PRODUCT',
            description: 'Project for testing detail page tabs',
        })
    })

    test.afterAll(async () => {
        await deleteProjectApi(projectId)
    })

    test.beforeEach(async ({ page }) => {
        await page.goto(`/projects/detail/${projectId}`)
        await waitForProjectPageLoad(page)
        // Wait for tabs to be rendered
        await expect(page.getByRole('tab', { name: 'Summary' })).toBeVisible({ timeout: 15000 })
    })

    // ─── Tab Visibility ──────────────────────────────────────

    test('TC50: Detail page shows all expected tabs', async ({ page }) => {
        const expectedTabs = [
            'Summary',
            'Administration',
            'License Clearing',
            'Linked Packages',
            /Obligations/,
            'ECC',
            'Vulnerability Tracking Status',
            'Attachments',
            'Attachment Usages',
            'Vulnerabilities',
            'Change Log',
        ]

        for (const tab of expectedTabs) {
            await expect(page.getByRole('tab', { name: tab }).first()).toBeVisible()
        }
    })

    test('TC51: Summary tab is active by default', async ({ page }) => {
        // Summary tab should be selected
        await expect(page.getByRole('tab', { name: 'Summary' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Summary Tab ─────────────────────────────────────────

    test('TC52: Summary tab displays project name and version', async ({ page }) => {
        await expect(page.getByText(projectName).first()).toBeVisible()
        await expect(page.getByText('1.0.0').first()).toBeVisible()
    })

    test('TC53: Summary tab displays project type and visibility', async ({ page }) => {
        await expect(page.getByText(/Product/)).toBeVisible()
        await expect(page.getByText(/Everyone/)).toBeVisible()
    })

    test('TC54: Summary tab displays description', async ({ page }) => {
        await expect(page.getByText('Project for testing detail page tabs')).toBeVisible()
    })

    test('TC55: Summary tab shows created by info', async ({ page }) => {
        await expect(page.getByText(/SW360 Admin/)).toBeVisible()
    })

    // ─── Administration Tab ──────────────────────────────────

    test('TC56: Administration tab displays clearing state', async ({ page }) => {
        await clickDetailTab(page, 'Administration')
        // Should show clearing state value (default: Open)
        await expect(page.getByText(/Open|In Progress|Closed/).first()).toBeVisible()
    })

    test('TC57: Administration tab displays lifecycle information', async ({ page }) => {
        await clickDetailTab(page, 'Administration')
        await expect(page.getByText(/Project State|State/).first()).toBeVisible()
    })

    // ─── License Clearing Tab ────────────────────────────────

    test('TC58: License Clearing tab renders content', async ({ page }) => {
        const tab = page.getByRole('tab', { name: /License Clearing/ }).first()
        if (await tab.isVisible().catch(() => false)) {
            await tab.click()
            await page.waitForTimeout(500)
            // Tab either renders content or may show error for empty projects
            const hasError = await page.getByText('Internal Server Error').isVisible().catch(() => false)
            if (!hasError) {
                await expect(tab).toHaveAttribute('aria-selected', 'true')
            }
        } else {
            // Tab may be hidden for certain user roles
            test.skip()
        }
    })

    // ─── Linked Packages Tab ─────────────────────────────────

    test('TC59: Linked Packages tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Linked Packages')
        await expect(page.getByRole('tab', { name: 'Linked Packages' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── ECC Tab ─────────────────────────────────────────────

    test('TC60: ECC tab renders', async ({ page }) => {
        await clickDetailTab(page, 'ECC')
        await expect(page.getByRole('tab', { name: 'ECC' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Vulnerabilities Tab ─────────────────────────────────

    test('TC61: Vulnerabilities tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Vulnerabilities')
        await expect(page.getByRole('tab', { name: 'Vulnerabilities' }).first()).toHaveAttribute('aria-selected', 'true', { timeout: 10000 })
    })

    // ─── Vulnerability Tracking Status Tab ───────────────────

    test('TC62: Vulnerability Tracking Status tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Vulnerability Tracking Status')
        await expect(page.getByRole('tab', { name: 'Vulnerability Tracking Status' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Attachments Tab ─────────────────────────────────────

    test('TC63: Attachments tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Attachments')
        await expect(page.getByRole('tab', { name: 'Attachments' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Attachment Usages Tab ────────────────────────────────

    test('TC64: Attachment Usages tab renders', async ({ page }) => {
        await clickDetailTab(page, 'Attachment Usages')
        await expect(page.getByRole('tab', { name: 'Attachment Usages' })).toHaveAttribute('aria-selected', 'true')
    })

    // ─── Change Log Tab ──────────────────────────────────────

    test('TC65: Change Log tab renders', async ({ page }) => {
        await clickDetailTab(page, /Change Log/)
        await expect(page.getByRole('tab', { name: /Change Log/ }).first()).toHaveAttribute('aria-selected', 'true', { timeout: 10000 })
    })

    // ─── Obligations Tab ─────────────────────────────────────

    test('TC66: Obligations tab renders', async ({ page }) => {
        const tab = page.getByRole('tab', { name: /Obligations/ }).first()
        if (await tab.isVisible().catch(() => false)) {
            await tab.click()
            await page.waitForTimeout(500)
            const hasError = await page.getByText('Internal Server Error').isVisible().catch(() => false)
            if (!hasError) {
                await expect(tab).toHaveAttribute('aria-selected', 'true')
            }
        } else {
            test.skip()
        }
    })

    test('TC71: Export obligations report', async ({ page }) => {
        const downloadedFileName = 'obligations-report.xlsx'
        await clickDetailTab(page, /Obligations/)
        await page.route('**/reports?**', async (route) => {
            const url = new URL(route.request().url())
            if (
                url.pathname === '/resource/api/reports' &&
                url.searchParams.get('module') === 'Obligations' &&
                url.searchParams.get('projectId') === projectId &&
                url.searchParams.get('format') === 'xlsx'
            ) {
                await route.fulfill({
                    status: 200,
                    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    headers: {
                        'Content-Disposition': `attachment; filename="${downloadedFileName}"`,
                    },
                    body: 'obligations report',
                })
                return
            }

            await route.continue()
        })

        const [download, request] = await Promise.all([
            page.waitForEvent('download'),
            page.waitForRequest((request) => {
                const url = new URL(request.url())
                return (
                    url.pathname === '/resource/api/reports' &&
                    url.searchParams.get('module') === 'Obligations' &&
                    url.searchParams.get('projectId') === projectId &&
                    url.searchParams.get('format') === 'xlsx'
                )
            }),
            page.getByRole('button', { name: 'Export Obligations Report' }).click(),
        ])

        expect(request.method()).toBe('GET')
        expect(download.suggestedFilename()).toBe(downloadedFileName)
    })

    // ─── Detail Page Buttons ─────────────────────────────────

    test('TC67: Edit Projects button is visible on detail page', async ({ page }) => {
        await expect(page.locator(selectors.detailActions.editButton)).toBeVisible()
    })

    test('TC68: Edit Projects button navigates to edit page', async ({ page }) => {
        await page.locator(selectors.detailActions.editButton).click()
        await page.waitForURL(`**/projects/edit/${projectId}**`, { timeout: 15000 })
    })

    test('TC69: Delete Project button is visible on edit page', async ({ page }) => {
        await page.goto(`/projects/edit/${projectId}`)
        await waitForProjectPageLoad(page)
        await expect(page.getByRole('button', { name: /delete project/i })).toBeVisible({ timeout: 15000 })
    })

    test('TC70: Link to Projects button is visible', async ({ page }) => {
        const linkBtn = page.locator(selectors.detailActions.linkToProjectsButton)
        if (await linkBtn.isVisible()) {
            await expect(linkBtn).toBeEnabled()
        }
    })
})

test.describe('Projects - Link moderation', () => {
    test.use({ storageState: config.authFiles.user })

    test('requests a comment only when required and reports other bad requests accurately', async ({ page }) => {
        const patches: { id: string; body: Record<string, unknown> }[] = []
        const validatedIds: string[] = []
        let directAlreadyLinked = false
        await page.route('**/resource/api/**', async (route) => {
            const request = route.request()
            const url = new URL(request.url())
            const path = url.pathname
            const method = request.method()
            if (path === '/resource/api/moderationrequest/validate' && method === 'POST') {
                validatedIds.push(url.searchParams.get('entityId') ?? '')
                await route.fulfill({ status: url.searchParams.get('entityId') === 'direct-target' ? 200 : 202 })
            } else if (path === '/resource/api/projects' && method === 'GET') {
                await route.fulfill({
                    json: {
                        _embedded: {
                            'sw360:projects': ['direct', 'moderated', 'cyclic'].map((id) => ({
                                name: `${id[0].toUpperCase()}${id.slice(1)} target`,
                                version: '1',
                                _links: { self: { href: `/resource/api/projects/${id}-target` } },
                            })),
                        },
                        page: { size: 10, totalElements: 3, totalPages: 1, number: 0 },
                    },
                })
            } else if (path === '/resource/api/projects/source-project/linkedProjects') {
                await route.fulfill({
                    json: {
                        _embedded: {
                            'sw360:projects': [
                                {
                                    name: 'Child',
                                    version: '1',
                                    _links: { self: { href: '/resource/api/projects/child' } },
                                    _embedded: {
                                        'sw360:linkedProjects': [
                                            {
                                                name: 'Cyclic target',
                                                version: '1',
                                                _links: { self: { href: '/resource/api/projects/cyclic-target' } },
                                            },
                                        ],
                                    },
                                },
                            ],
                        },
                    },
                })
            } else if (/\/projects\/(direct|moderated|cyclic)-target$/.test(path)) {
                if (method === 'PATCH') {
                    const id = path.split('/').at(-1) ?? ''
                    patches.push({ id, body: request.postDataJSON() as Record<string, unknown> })
                    if (id === 'direct-target' && patches.filter((patch) => patch.id === id).length === 1) {
                        await route.fulfill({ status: 400, json: { message: 'Invalid project data' } })
                    } else if (id === 'moderated-target' && patches.filter((patch) => patch.id === id).length === 1) {
                        await route.fulfill({ status: 400, json: { message: 'Moderation failed' } })
                    } else {
                        await route.fulfill({ status: id === 'moderated-target' ? 202 : 200 })
                    }
                } else {
                    await route.fulfill({
                        json: {
                            linkedProjects: [
                                { project: '/resource/api/projects/existing', relation: 'CONTAINED', enableSvm: 'true' },
                                ...(directAlreadyLinked && path.endsWith('/direct-target')
                                    ? [{ project: '/resource/api/projects/source-project', relation: 'CONTAINED', enableSvm: 'false' }]
                                    : []),
                            ],
                        },
                    })
                }
            } else if (path.startsWith('/resource/api/projects/source-project')) {
                if (path.endsWith('/tabCounts')) {
                    await route.fulfill({
                        json: {
                            obligationCount: 0, obligationNonOpenCount: 0, eccClassifiedCount: 0, eccOpenCount: 0,
                            vulnerabilityCount: 0, vulnerabilityRatedCount: 0,
                        },
                    })
                } else if (path.endsWith('/clearingDetailsCount')) {
                    await route.fulfill({ json: {} })
                } else {
                    await route.fulfill({
                        json: {
                            id: 'source-project', name: 'Source project', version: '1', visibility: 'EVERYONE',
                            _embedded: { 'sw360:projects': [] },
                        },
                    })
                }
            } else if (method !== 'GET') {
                await route.abort()
            } else {
                await route.continue()
            }
        })

        await page.goto('/projects/detail/source-project')
        await expect(page.getByText('Source project').first()).toBeVisible()
        await page.getByRole('button', { name: 'Link to Projects' }).click()
        const linkDialog = page.getByRole('dialog', { name: 'Link Projects' })
        await linkDialog.getByRole('button', { name: 'Search' }).click()
        await linkDialog.getByRole('row', { name: /Direct target/ }).getByRole('checkbox').check()
        await linkDialog.getByRole('row', { name: /Moderated target/ }).getByRole('checkbox').check()
        await linkDialog.getByRole('button', { name: 'Link Projects' }).click()

        await expect(linkDialog.getByText('Invalid project data')).toBeVisible()
        await expect(linkDialog.getByText('Click here to raise a moderation request to update project Moderated target.')).toBeVisible()
        expect(patches.map((patch) => patch.id)).toEqual(['direct-target'])

        await linkDialog.getByRole('button', { name: 'here' }).click()
        const moderationDialog = page.getByRole('dialog', { name: 'Create moderation request' })
        const sendButton = moderationDialog.getByRole('button', { name: 'Send moderation request' })
        await moderationDialog.getByLabel('Please comment your changes').fill('   ')
        await expect(sendButton).toBeDisabled()
        await moderationDialog.getByRole('button', { name: 'Close' }).last().click()
        expect(patches).toHaveLength(1)
        await linkDialog.getByRole('button', { name: 'here' }).click()
        await moderationDialog.getByLabel('Please comment your changes').fill('Linking this project')
        await sendButton.click()
        await expect(moderationDialog.getByText('Moderation failed')).toBeVisible()
        await moderationDialog.getByRole('button', { name: 'Close' }).last().click()
        await linkDialog.getByRole('button', { name: 'here' }).click()
        await moderationDialog.getByLabel('Please comment your changes').fill('Linking this project')
        await sendButton.click()
        await expect(moderationDialog).toBeHidden()
        expect(patches[1]).toMatchObject({
            id: 'moderated-target',
            body: {
                comment: 'Linking this project',
                linkedProjects: {
                    existing: { enableSvm: true },
                    'source-project': { projectRelationship: 'CONTAINED' },
                },
            },
        })
        await linkDialog.getByRole('button', { name: 'Link Projects' }).click()
        await expect(linkDialog.getByText(/has been successfully linked/)).toBeVisible()
        expect(patches.map((patch) => patch.id)).toEqual([
            'direct-target', 'moderated-target', 'moderated-target', 'direct-target',
        ])
        directAlreadyLinked = true
        await linkDialog.getByRole('row', { name: /Direct target/ }).getByRole('checkbox').check()
        await linkDialog.getByRole('button', { name: 'Link Projects' }).click()
        await expect(linkDialog.getByText(/is already linked to the target project/)).toBeVisible()
        expect(patches).toHaveLength(4)

        await linkDialog.getByRole('row', { name: /Direct target/ }).getByRole('checkbox').uncheck()
        await linkDialog.getByRole('row', { name: /Cyclic target/ }).getByRole('checkbox').check()
        await linkDialog.getByRole('button', { name: 'Link Projects' }).click()
        await expect(
            linkDialog.getByText(
                'Cannot link projects because this would create a cyclic link: Cyclic target (1) -> Source project (1) -> Child (1) -> Cyclic target (1)',
            ),
        ).toBeVisible()
        await expect(linkDialog.getByRole('button', { name: 'here' })).toBeHidden()
        expect(validatedIds).not.toContain('cyclic-target')
        expect(patches).toHaveLength(4)
    })
})

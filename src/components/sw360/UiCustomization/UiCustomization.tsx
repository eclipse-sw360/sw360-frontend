// Copyright (C) Siemens Healthineers AG, 2026. Part of the SW360 Frontend Project.
//
// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/
//
// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { useSelectedLayoutSegment } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useTranslations } from 'next-intl'
import { type JSX, type ReactNode, useState } from 'react'
import { Button, Form, Modal } from 'react-bootstrap'
import { BsArrowCounterclockwise, BsLock, BsPencil, BsPencilSquare, BsUnlock, BsX } from 'react-icons/bs'
import { useUiConfigContext, useUiCustomization } from '@/contexts'
import { NavList, PROJECT_UI_CUSTOMIZATION_IDS } from '@/object-types'
import ApiUtils from '@/utils/api/authenticatedApi.util'

interface UiCustomizationTargetProps {
    id: string
    defaultLabel: string
    children: (label: string) => ReactNode
    layout?: 'inline' | 'block' | 'icon'
    field?: boolean
    forceEditable?: boolean
}

export const navigationCustomizationId = (id: string): string => `navigation.${id}`

const lockableActions: ReadonlySet<string> = new Set([
    ...[
        'linked-projects',
        'linked-releases',
        'linked-packages',
    ].flatMap((table) =>
        [
            'add',
            'delete',
            'add-child',
            'reload',
            'compare',
        ].map((action) => `projects.${table}.actions.${action}`),
    ),
    ...Object.values(PROJECT_UI_CUSTOMIZATION_IDS.list).filter(
        (id) => id !== PROJECT_UI_CUSTOMIZATION_IDS.list.attachmentAction,
    ),
    PROJECT_UI_CUSTOMIZATION_IDS.detail.editProject,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.linkProjects,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.importSbom,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.importReplace,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.importAdd,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.exportSbom,
    PROJECT_UI_CUSTOMIZATION_IDS.detail.exportCycloneDx,
    PROJECT_UI_CUSTOMIZATION_IDS.obligations.addFromLicenseDatabase,
    PROJECT_UI_CUSTOMIZATION_IDS.obligations.compare,
])

export function UiNavigationGuard({ children }: { children: ReactNode }): JSX.Element | null {
    const segment = useSelectedLayoutSegment()
    const { status } = useSession()
    const item = NavList().find((entry) => entry.href === `/${segment}`)

    if (!item || status === 'unauthenticated') {
        return <>{children}</>
    }
    if (status === 'loading') {
        return null
    }
    return <UiActionGuard id={navigationCustomizationId(item.id)}>{children}</UiActionGuard>
}

export function UiActionGuard({ id, children }: { id: string; children: ReactNode }): JSX.Element | null {
    const t = useTranslations('default')
    const { config, isLoading, refreshConfig } = useUiConfigContext()
    const { isHidden, isLocked, isReady } = useUiCustomization()

    if (!config && !isLoading) {
        return (
            <div className='container page-content'>
                <div
                    className='alert alert-warning mt-5'
                    role='alert'
                >
                    {t('Internal server error')}{' '}
                    <Button
                        type='button'
                        variant='outline-secondary'
                        onClick={() => void refreshConfig()}
                    >
                        {t('Retry')}
                    </Button>
                </div>
            </div>
        )
    }
    if (!config || !isReady) {
        return null
    }
    if (isHidden(id) || (lockableActions.has(id) && isLocked(id))) {
        return (
            <div className='container page-content'>
                <div
                    className='alert alert-warning mt-5'
                    role='alert'
                >
                    {t('User does not have required permission to view this page')}
                </div>
            </div>
        )
    }
    return <>{children}</>
}

export function UiCustomizationTarget({
    id,
    defaultLabel,
    children,
    layout = 'inline',
    field = false,
    forceEditable = false,
}: UiCustomizationTargetProps): JSX.Element | null {
    const t = useTranslations('default')
    const {
        isCustomizing,
        isHidden,
        isReadOnly,
        isLocked,
        getLabel,
        setHidden,
        setReadOnly,
        setLocked,
        setLabel,
        locale,
    } = useUiCustomization()
    const [renameOpen, setRenameOpen] = useState(false)
    const [labelValue, setLabelValue] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const hidden = !forceEditable && isHidden(id)
    const readOnly = isReadOnly(id)
    const locked = lockableActions.has(id) && isLocked(id)
    const label = getLabel(id, defaultLabel)

    if (!isCustomizing) {
        if (hidden) return null
        if (!locked) return <>{children(label)}</>
        return (
            <span
                className='ui-customization-locked'
                role='group'
                aria-label={`${label}: ${t('Action locked')}`}
                aria-disabled='true'
                tabIndex={0}
                title={t('Action locked')}
            >
                <span inert={true}>{children(label)}</span>
                <BsLock
                    className='ui-customization-lock-indicator'
                    aria-hidden='true'
                />
            </span>
        )
    }

    const runSave = async (save: () => Promise<boolean>) => {
        setIsSaving(true)
        try {
            await save()
        } catch (error) {
            ApiUtils.reportError(error)
        } finally {
            setIsSaving(false)
        }
    }

    if (hidden) {
        if (layout === 'icon') {
            return (
                <Button
                    className='ui-customization-icon-restore'
                    type='button'
                    size='sm'
                    variant='outline-secondary'
                    aria-label={`${t('Restore element')}: ${label}`}
                    title={`${t('Restore element')}: ${label}`}
                    disabled={isSaving}
                    onClick={() => void runSave(() => setHidden(id, false))}
                >
                    <BsArrowCounterclockwise aria-hidden='true' />
                </Button>
            )
        }
        return (
            <div
                className='border border-warning rounded p-2 d-flex align-items-center justify-content-between'
                style={{
                    display: layout === 'block' ? 'flex' : 'inline-flex',
                    gap: '0.5rem',
                }}
            >
                <span>{label}</span>
                <Button
                    type='button'
                    size='sm'
                    variant='outline-secondary'
                    disabled={isSaving}
                    onClick={() => void runSave(() => setHidden(id, false))}
                >
                    <BsArrowCounterclockwise aria-hidden='true' />
                    <span className='ms-1'>{t('Restore element')}</span>
                </Button>
            </div>
        )
    }

    return (
        <div
            className={`ui-customization-target ${layout === 'icon' ? 'ui-customization-icon-target d-inline-flex' : `${layout === 'block' ? 'd-flex' : 'd-inline-flex'} flex-column align-items-stretch`}`}
            role='group'
            aria-label={label}
            tabIndex={0}
            onTouchEndCapture={(event) => {
                const target = event.target
                if (
                    !(target instanceof Element) ||
                    !event.currentTarget.contains(target) ||
                    target.closest('.ui-customization-controls') ||
                    event.currentTarget.contains(document.activeElement)
                ) {
                    return
                }
                event.preventDefault()
                event.stopPropagation()
                event.currentTarget.focus()
            }}
        >
            <span
                className={`ui-customization-controls d-flex gap-1 justify-content-end ${layout === 'icon' ? 'ui-customization-icon-controls' : 'mb-1'}`}
            >
                {!forceEditable && (
                    <Button
                        type='button'
                        size='sm'
                        variant='danger'
                        aria-label={t('Hide this UI element')}
                        title={t('Hide this UI element')}
                        disabled={isSaving}
                        onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            void runSave(() => setHidden(id, true))
                        }}
                    >
                        <BsX aria-hidden='true' />
                    </Button>
                )}
                {field && !forceEditable && (
                    <Button
                        type='button'
                        size='sm'
                        variant='outline-secondary'
                        aria-label={t(readOnly ? 'Make field editable' : 'Make field read-only')}
                        title={t(readOnly ? 'Make field editable' : 'Make field read-only')}
                        disabled={isSaving}
                        onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            void runSave(() => setReadOnly(id, !readOnly))
                        }}
                    >
                        {readOnly ? <BsUnlock aria-hidden='true' /> : <BsLock aria-hidden='true' />}
                    </Button>
                )}
                {lockableActions.has(id) && (
                    <Button
                        type='button'
                        size='sm'
                        variant='outline-secondary'
                        aria-label={t(locked ? 'Unlock action' : 'Lock action')}
                        title={t(locked ? 'Unlock action' : 'Lock action')}
                        disabled={isSaving}
                        onClick={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            void runSave(() => setLocked(id, !locked))
                        }}
                    >
                        {locked ? <BsUnlock aria-hidden='true' /> : <BsLock aria-hidden='true' />}
                    </Button>
                )}
                <Button
                    type='button'
                    size='sm'
                    variant='secondary'
                    aria-label={t('Rename this UI element')}
                    title={t('Rename this UI element')}
                    disabled={isSaving}
                    onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        setLabelValue(label)
                        setRenameOpen(true)
                    }}
                >
                    <BsPencil aria-hidden='true' />
                </Button>
            </span>
            {locked ? (
                <span
                    className='ui-customization-locked'
                    role='group'
                    aria-label={`${label}: ${t('Action locked')}`}
                    aria-disabled='true'
                    title={t('Action locked')}
                >
                    <span inert={true}>{children(label)}</span>
                    <BsLock
                        className='ui-customization-lock-indicator'
                        aria-hidden='true'
                    />
                </span>
            ) : (
                children(label)
            )}
            <Modal
                show={renameOpen}
                onHide={() => setRenameOpen(false)}
                centered={true}
            >
                <Modal.Header closeButton={true}>
                    <Modal.Title>{t('Rename this UI element')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form.Label htmlFor={`ui-customization-label-${id}`}>
                        {t('Label for current language: {locale}', {
                            locale,
                        })}
                    </Form.Label>
                    <Form.Control
                        id={`ui-customization-label-${id}`}
                        value={labelValue}
                        onChange={(event) => setLabelValue(event.target.value)}
                        maxLength={120}
                        autoFocus={true}
                    />
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant='secondary'
                        onClick={() => setRenameOpen(false)}
                    >
                        {t('Cancel')}
                    </Button>
                    <Button
                        variant='primary'
                        disabled={isSaving}
                        onClick={() =>
                            void runSave(async () => {
                                const saved = await setLabel(id, labelValue)
                                if (saved) {
                                    setRenameOpen(false)
                                }
                                return saved
                            })
                        }
                    >
                        {t('Save')}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    )
}

export function UiCustomizationToggle({ iconOnly = false }: { iconOnly?: boolean }): JSX.Element | null {
    const t = useTranslations('default')
    const { isAdmin, isCustomizing, setIsCustomizing } = useUiCustomization()

    if (!isAdmin) {
        return null
    }

    return (
        <Button
            type='button'
            size='sm'
            variant={isCustomizing ? 'primary' : 'outline-secondary'}
            aria-label={t('Customize UI')}
            aria-pressed={isCustomizing}
            title={t(isCustomizing ? 'Finish customizing UI' : 'Customize UI')}
            onClick={() => setIsCustomizing(!isCustomizing)}
        >
            <BsPencilSquare aria-hidden='true' />
            {!iconOnly && <span className='ms-1'>{t(isCustomizing ? 'Finish customizing UI' : 'Customize UI')}</span>}
        </Button>
    )
}

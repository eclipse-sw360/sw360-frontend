// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { type JSX, useCallback, useEffect, useMemo, useState } from 'react'
import { OverlayTrigger, Spinner, Tooltip } from 'react-bootstrap'
import { BsFillTrashFill } from 'react-icons/bs'
import DeletePackageLinkConfirmationModal from '@/app/[locale]/projects/components/UnlinkPackageDialog'
import { SW360Table } from '@/components/sw360'
import LinkPackagesModal from '@/components/sw360/LinkedPackagesModal/LinkPackagesModal'
import {
    LinkedTableAction,
    useLinkedTableCustomization,
} from '@/components/sw360/UiCustomization/LinkedTableCustomization'
import { useUiCustomization } from '@/contexts'
import { LinkedPackageData } from '@/object-types'

interface HasLinkedPackages {
    packageIds?: Record<string, LinkedPackageData>
}

interface Props<T extends HasLinkedPackages> {
    header?: string
    projectId?: string
    payload: T
    setPayload: React.Dispatch<React.SetStateAction<T>>
}

export default function LinkedPackages<T extends HasLinkedPackages>({
    payload,
    setPayload,
    header,
}: Props<T>): JSX.Element {
    const t = useTranslations('default')
    const { customizations, isCustomizing, columnVisible, columnHeader, columnField, columnAction } =
        useLinkedTableCustomization('linked-packages')
    const { isHidden, isReadOnly, isLocked } = useUiCustomization()
    const addRestricted =
        isHidden('projects.linked-packages.actions.add') || isLocked('projects.linked-packages.actions.add')
    const deleteRestricted =
        isHidden('projects.linked-packages.actions.delete') ||
        isLocked('projects.linked-packages.actions.delete') ||
        isHidden('projects.linked-packages.columns.actions') ||
        isReadOnly('projects.linked-packages.columns.actions')
    const [showLinkedPackagesModal, setShowLinkedPackagesModal] = useState(false)
    const [tableData, setTableData] = useState<
        [
            string,
            LinkedPackageData,
        ][]
    >([])
    const [packageToBeDeleted, setPackageToBeDeleted] = useState<
        | [
              string,
              LinkedPackageData,
          ]
        | undefined
    >(undefined)

    const handleComments = useCallback(
        (packageId: string, updatedComment: string) => {
            setPayload((prev) => {
                const _newLinkedPackageData: {
                    [key: string]: LinkedPackageData
                } = {}

                for (const [pid, p] of Object.entries(prev.packageIds ?? {})) {
                    if (pid === packageId) {
                        _newLinkedPackageData[pid] = {
                            ...p,
                            comment: updatedComment,
                        }
                    } else {
                        _newLinkedPackageData[pid] = {
                            ...p,
                        }
                    }
                }
                return {
                    ...prev,
                    packageIds: _newLinkedPackageData,
                }
            })
        },
        [
            setPayload,
        ],
    )

    const columns = useMemo<
        ColumnDef<
            [
                string,
                LinkedPackageData,
            ]
        >[]
    >(
        () => [
            {
                id: 'name',
                header: () => columnHeader('name', t('Name')),
                cell: ({ row }) => {
                    const { packageId, name } = row.original[1]
                    return (
                        <Link
                            href={`/packages/detail/${packageId}`}
                            className='text-link'
                        >
                            {name}
                        </Link>
                    )
                },
            },
            {
                id: 'version',
                header: () => columnHeader('version', t('Version')),
                cell: ({ row }) => <>{row.original[1].version}</>,
            },
            {
                id: 'license',
                header: () => columnHeader('license', t('License')),
                cell: ({ row }) => {
                    const licenseIds = row.original[1].licenseIds ?? []
                    return (
                        <div>
                            {licenseIds.map((licenseId, index) => (
                                <span key={index}>
                                    <Link
                                        className='text-link'
                                        href={`/licenses/detail?id=${licenseId}`}
                                    >
                                        {licenseId}
                                    </Link>
                                    {index !== licenseIds.length - 1 && ', '}
                                </span>
                            ))}
                        </div>
                    )
                },
            },
            {
                id: 'packageManager',
                header: () => columnHeader('packageManager', t('Package Manager')),
                cell: ({ row }) => <>{row.original[1].packageManager}</>,
            },
            {
                id: 'comment',
                header: () => columnHeader('comment', t('Comments'), true),
                cell: ({ row }) =>
                    columnField(
                        'comment',
                        t('Comments'),
                        <div className='col-lg-9'>
                            <input
                                type='text'
                                className='form-control'
                                value={row.original[1]?.comment ?? ''}
                                onChange={(event) => {
                                    const updatedComment = event.target.value
                                    handleComments(row.original[0], updatedComment)
                                }}
                            />
                        </div>,
                    ),
            },
            {
                id: 'actions',
                header: () => columnHeader('actions', t('Actions'), true),
                cell: ({ row }) =>
                    columnAction('actions', 'delete', t('Delete'), (label) => (
                        <OverlayTrigger overlay={<Tooltip>{label}</Tooltip>}>
                            <span className='d-inline-block'>
                                <BsFillTrashFill
                                    className='btn-icon'
                                    aria-label={label}
                                    onClick={() => setPackageToBeDeleted(row.original)}
                                    style={{
                                        color: 'gray',
                                        fontSize: '18px',
                                    }}
                                    size={20}
                                />
                            </span>
                        </OverlayTrigger>
                    )),
            },
        ],
        [
            t,
            handleComments,
            customizations,
            isCustomizing,
        ],
    )

    useEffect(() => {
        const data = Object.entries(payload.packageIds ?? {})
        setTableData(data)
    }, [
        payload,
    ])

    const memoizedData = useMemo(
        () => tableData,
        [
            tableData,
        ],
    )
    const visibleColumns = useMemo(
        () => columns.filter((column) => columnVisible(column.id ?? '')),
        [
            columns,
            customizations,
            isCustomizing,
        ],
    )
    const table = useReactTable({
        data: memoizedData,
        columns: visibleColumns,
        getCoreRowModel: getCoreRowModel(),
    })

    return (
        <>
            <LinkPackagesModal
                payload={payload}
                setPayload={setPayload}
                show={showLinkedPackagesModal && !addRestricted}
                setShow={setShowLinkedPackagesModal}
                allowRemoveExisting={!deleteRestricted}
            />
            <DeletePackageLinkConfirmationModal
                pkg={deleteRestricted ? undefined : packageToBeDeleted}
                setPackage={setPackageToBeDeleted}
                setPayload={setPayload}
            />
            <div className='row mb-4'>
                <div className='row header-1'>
                    <h6
                        className='fw-medium'
                        style={{
                            color: '#5D8EA9',
                            paddingLeft: '0px',
                        }}
                    >
                        {header ?? t('LINKED PACKAGES')}
                        <hr
                            className='my-2 mb-2'
                            style={{
                                color: '#5D8EA9',
                            }}
                        />
                    </h6>
                </div>
                <div className='mb-3'>
                    {table ? (
                        <SW360Table
                            table={table}
                            showProcessing={false}
                        />
                    ) : (
                        <div className='col-12 mt-1 text-center'>
                            <Spinner className='spinner' />
                        </div>
                    )}
                </div>
                <div
                    className='row'
                    style={{
                        paddingLeft: '0px',
                    }}
                >
                    <div className='col-lg-4'>
                        <LinkedTableAction
                            table='linked-packages'
                            action='add'
                            label={t('Add Packages')}
                        >
                            {(label) => (
                                <button
                                    type='button'
                                    className='btn btn-secondary'
                                    onClick={() => setShowLinkedPackagesModal(true)}
                                >
                                    {label}
                                </button>
                            )}
                        </LinkedTableAction>
                    </div>
                </div>
            </div>
        </>
    )
}

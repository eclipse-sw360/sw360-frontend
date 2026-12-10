// Copyright (C) Siemens AG, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { ColumnDef, getCoreRowModel, getSortedRowModel, SortingState, useReactTable } from '@tanstack/react-table'
import { useTranslations } from 'next-intl'
import { type JSX, useCallback, useEffect, useMemo, useState } from 'react'
import { Spinner } from 'react-bootstrap'
import { FaTrashAlt } from 'react-icons/fa'
import DeleteProjectLinkConfirmationModal from '@/app/[locale]/projects/components/UnlinkProjectDialog'
import { SW360Table } from '@/components/sw360'
import LinkProjectsModal from '@/components/sw360/LinkedProjectsModal/LinkProjectsModal'
import {
    LinkedTableAction,
    useLinkedTableCustomization,
} from '@/components/sw360/UiCustomization/LinkedTableCustomization'
import { useUiCustomization } from '@/contexts'
import { LinkedProjectData, ProjectPayload, ProjectRelationship } from '@/object-types'
import { CommonUtils } from '@/utils'

interface Props {
    header?: string
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
}

export default function LinkedProjects({ projectPayload, setProjectPayload, header }: Props): JSX.Element {
    const t = useTranslations('default')
    const { customizations, isCustomizing, columnVisible, columnHeader, columnField, columnAction } =
        useLinkedTableCustomization('linked-projects')
    const { isHidden, isLocked, isReadOnly } = useUiCustomization()
    const [showLinkedProjectsModal, setShowLinkedProjectsModal] = useState(false)
    const [sorting, setSorting] = useState<SortingState>([
        {
            id: 'name',
            desc: false,
        },
    ])
    const [tableData, setTableData] = useState<
        [
            string,
            LinkedProjectData,
        ][]
    >([])
    const [projectToBeDeleted, setProjectToBeDeleted] = useState<
        | [
              string,
              LinkedProjectData,
          ]
        | undefined
    >(undefined)

    const updateProjectData = useCallback(
        (projectId: string, updatedProjectRelationship: string) => {
            setProjectPayload((prev) => {
                if (!prev.linkedProjects) return prev

                return {
                    ...prev,
                    linkedProjects: {
                        ...prev.linkedProjects,
                        [projectId]: {
                            ...prev.linkedProjects[projectId],
                            projectRelationship:
                                Object.values(ProjectRelationship).find(
                                    (relation) => relation === updatedProjectRelationship,
                                ) ?? ProjectRelationship.CONTAINED,
                        },
                    },
                }
            })
        },
        [
            setProjectPayload,
        ],
    )

    const handleEnableSvm = useCallback(
        (projectId: string) => {
            setProjectPayload((prev) => {
                if (!prev.linkedProjects) return prev

                return {
                    ...prev,
                    linkedProjects: {
                        ...prev.linkedProjects,
                        [projectId]: {
                            ...prev.linkedProjects[projectId],
                            enableSvm: !prev.linkedProjects[projectId].enableSvm,
                        },
                    },
                }
            })
        },
        [
            setProjectPayload,
        ],
    )

    useEffect(() => {
        const data = Object.entries(projectPayload.linkedProjects ?? {})
        setTableData(data)
    }, [
        projectPayload.linkedProjects,
    ])

    const columns = useMemo<
        ColumnDef<
            [
                string,
                LinkedProjectData,
            ]
        >[]
    >(
        () => [
            {
                id: 'name',
                header: () => columnHeader('name', t('Name')),
                accessorFn: (row) => row[1].name,
                cell: ({ row }) => <>{row.original[1].name}</>,
                meta: {
                    width: '25%',
                },
            },
            {
                id: 'version',
                header: () => columnHeader('version', t('Version')),
                cell: ({ row }) => <>{row.original[1].version}</>,
                meta: {
                    width: '20%',
                },
            },
            {
                id: 'projectRelationship',
                header: () => columnHeader('projectRelationship', t('Project Relationship'), true),
                cell: ({ row }) => {
                    return columnField(
                        'projectRelationship',
                        t('Project Relationship'),
                        <div className='form-dropdown'>
                            <select
                                className='form-select'
                                value={row.original[1].projectRelationship}
                                onChange={(event) => {
                                    updateProjectData(row.original[0], event.target.value)
                                }}
                                required
                            >
                                {Object.values(ProjectRelationship).map((rel) => {
                                    let tag = CommonUtils.Capitalize(rel)
                                    if (rel === ProjectRelationship.CONTAINED) {
                                        tag = 'Is a subproject'
                                    } else if (rel === ProjectRelationship.REFERRED) {
                                        tag = 'Related'
                                    }

                                    return (
                                        <option
                                            key={rel}
                                            value={rel}
                                            title={t(
                                                `project_relation_${rel ? rel.toLowerCase() : 'contained'}_tooltip`,
                                            )}
                                        >
                                            {tag}
                                        </option>
                                    )
                                })}
                            </select>
                        </div>,
                    )
                },
                meta: {
                    width: '25%',
                },
            },
            {
                id: 'enableSvm',
                header: () => columnHeader('enableSvm', t('Enable SVM'), true),
                cell: ({ row }) => {
                    return columnField(
                        'enableSvm',
                        t('Enable SVM'),
                        <div className='text-center'>
                            <div className='form-check d-flex justify-content-center'>
                                <input
                                    className='form-check-input'
                                    type='checkbox'
                                    checked={row.original[1].enableSvm ?? false}
                                    onChange={() => handleEnableSvm(row.original[0])}
                                />
                            </div>
                        </div>,
                    )
                },
                meta: {
                    width: '15%',
                },
            },
            {
                id: 'actions',
                header: () => columnHeader('actions', t('Delete'), true),
                cell: ({ row }) => (
                    <div className='d-flex justify-content-center'>
                        {columnAction('actions', 'delete', t('Delete'), (label) => (
                            <button
                                type='button'
                                className='btn btn-secondary'
                                style={{
                                    border: 'none',
                                    minWidth: 'fit-content',
                                }}
                                onClick={() => setProjectToBeDeleted(row.original)}
                                title={label}
                                aria-label={t('Delete linked project')}
                            >
                                <FaTrashAlt />
                            </button>
                        ))}
                    </div>
                ),
                meta: {
                    width: '15%',
                },
            },
        ],
        [
            t,
            updateProjectData,
            handleEnableSvm,
            customizations,
            isCustomizing,
        ],
    )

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
        state: {
            sorting,
        },
        data: memoizedData,
        columns: visibleColumns,
        getCoreRowModel: getCoreRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
    })

    return (
        <>
            <LinkProjectsModal
                projectPayload={projectPayload}
                setProjectPayload={setProjectPayload}
                show={
                    showLinkedProjectsModal &&
                    !isHidden('projects.linked-projects.actions.add') &&
                    !isLocked('projects.linked-projects.actions.add')
                }
                setShow={setShowLinkedProjectsModal}
                mode='SET'
            />
            <DeleteProjectLinkConfirmationModal
                project={
                    isHidden('projects.linked-projects.actions.delete') ||
                    isLocked('projects.linked-projects.actions.delete') ||
                    isHidden('projects.linked-projects.columns.actions') ||
                    isReadOnly('projects.linked-projects.columns.actions')
                        ? undefined
                        : projectToBeDeleted
                }
                setProject={setProjectToBeDeleted}
                setProjectPayload={setProjectPayload}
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
                        {header ?? t('LINKED PROJECTS')}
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
                            table='linked-projects'
                            action='add'
                            label={t('Add Projects')}
                        >
                            {(label) => (
                                <button
                                    type='button'
                                    className='btn btn-secondary'
                                    onClick={() => setShowLinkedProjectsModal(true)}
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

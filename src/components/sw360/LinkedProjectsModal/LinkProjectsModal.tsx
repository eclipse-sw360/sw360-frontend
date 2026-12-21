// Copyright (C) Siemens AG, 2023-2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { ColumnDef, getCoreRowModel, SortingState, useReactTable } from '@tanstack/react-table'
import { StatusCodes } from 'http-status-codes'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { PageSizeSelector, SW360Table, TableFooter } from 'next-sw360'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Modal, OverlayTrigger, Row, Spinner, Tooltip } from 'react-bootstrap'
import { BsInfoCircle } from 'react-icons/bs'
import {
    Embedded,
    ErrorDetails,
    LinkedProjectData,
    PageableQueryParam,
    PaginationMeta,
    Project,
    ProjectPayload,
} from '@/object-types'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'

interface AlertData {
    [k: string]: {
        variant?: string
        name?: string
        id?: string
        version?: string
        message?: JSX.Element
    }
}

interface Props {
    projectPayload: ProjectPayload
    setProjectPayload: React.Dispatch<React.SetStateAction<ProjectPayload>>
    show: boolean
    setShow: (show: boolean) => void
    mode: 'SET' | 'UPDATE'
}

type EmbeddedProjects = Embedded<Project, 'sw360:projects'>

export default function LinkProjectsModal({
    projectPayload,
    setProjectPayload,
    show,
    setShow,
    mode,
}: Props): JSX.Element {
    const t = useTranslations('default')
    const [linkProjects, setLinkProjects] = useState<Map<string, LinkedProjectData>>(new Map())
    const [alert, setAlert] = useState<AlertData[] | null>([])
    const [searchText, setSearchText] = useState<string | undefined>(undefined)
    const [byNameOnly, setByNameOnly] = useState(true)
    const [linking, setLinking] = useState(false)
    const [moderationTarget, setModerationTarget] = useState<string | null>(null)
    const [moderationComment, setModerationComment] = useState('')
    const [moderationError, setModerationError] = useState('')

    useEffect(() => {
        if (mode === 'SET') {
            setLinkProjects(new Map(Object.entries(projectPayload.linkedProjects ?? {})))
            return
        }

        // In update mode, the selected list should only contain user-picked parent projects from this modal session.
        setLinkProjects(new Map())
    }, [
        projectPayload,
        show,
        mode,
    ])

    const columns = useMemo<ColumnDef<Project>[]>(
        () => [
            {
                id: 'select',
                cell: ({ row }) => (
                    <div className='form-check'>
                        <input
                            className='form-check-input'
                            type='checkbox'
                            name='projectId'
                            value={row.original._links.self.href.split('/').at(-1) ?? ''}
                            id={row.original._links.self.href.split('/').at(-1) ?? ''}
                            title=''
                            placeholder='Project Id'
                            checked={linkProjects.has(row.original._links.self.href.split('/').at(-1) ?? '')}
                            disabled={linking}
                            onChange={() => handleCheckboxes(row.original)}
                        />
                    </div>
                ),
                meta: {
                    width: '7%',
                },
            },
            {
                id: 'name',
                header: t('Name'),
                accessorKey: 'name',
                cell: (info) => info.getValue(),
                meta: {
                    width: '15%',
                },
            },
            {
                id: 'version',
                header: t('Version'),
                accessorKey: 'version',
                cell: (info) => info.getValue(),
                meta: {
                    width: '15%',
                },
            },
            {
                id: 'state',
                header: t('State'),
                accessorKey: 'state',
                cell: ({ row }) => {
                    const { state, clearingState } = row.original
                    return (
                        <>
                            {state && clearingState && (
                                <div className='text-center'>
                                    <OverlayTrigger
                                        overlay={
                                            <Tooltip>{`${t('Project State')}: ${CommonUtils.Capitalize(state)}`}</Tooltip>
                                        }
                                    >
                                        {state === 'ACTIVE' ? (
                                            <span className='badge bg-success capsule-left overlay-badge'>{'PS'}</span>
                                        ) : (
                                            <span className='badge bg-secondary capsule-left overlay-badge'>
                                                {'PS'}
                                            </span>
                                        )}
                                    </OverlayTrigger>
                                    <OverlayTrigger
                                        overlay={
                                            <Tooltip>{`${t('Project Clearing State')}: ${CommonUtils.Capitalize(clearingState)}`}</Tooltip>
                                        }
                                    >
                                        {clearingState === 'OPEN' ? (
                                            <span className='badge bg-danger capsule-right overlay-badge'>{'CS'}</span>
                                        ) : clearingState === 'IN_PROGRESS' ? (
                                            <span className='badge bg-warning capsule-right overlay-badge'>{'CS'}</span>
                                        ) : (
                                            <span className='badge bg-success capsule-right overlay-badge'>{'CS'}</span>
                                        )}
                                    </OverlayTrigger>
                                </div>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '10%',
                },
            },
            {
                id: 'projectResponsible',
                header: t('Project Responsible'),
                accessorKey: 'projectResponsible',
                cell: ({ row }) => {
                    const { projectResponsible } = row.original
                    return (
                        <>
                            {projectResponsible && (
                                <Link
                                    href={`mailto:${projectResponsible}`}
                                    className='text-link'
                                >
                                    {projectResponsible}
                                </Link>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '13%',
                },
            },
            {
                id: 'description',
                header: t('Description'),
                accessorKey: 'description',
                cell: (info) => info.getValue(),
                meta: {
                    width: '40%',
                },
            },
        ],
        [
            t,
            linkProjects,
            linking,
        ],
    )
    const [pageableQueryParam, setPageableQueryParam] = useState<PageableQueryParam>({
        page: 0,
        page_entries: 10,
        sort: '',
    })
    const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | undefined>({
        size: 0,
        totalElements: 0,
        totalPages: 0,
        number: 0,
    })
    const [projectData, setProjectData] = useState<Project[]>(() => [])
    const memoizedData = useMemo(
        () => projectData,
        [
            projectData,
        ],
    )
    const [showProcessing, setShowProcessing] = useState(false)

    useEffect(() => {
        if (searchText === undefined) return
        const controller = new AbortController()
        const signal = controller.signal
        handleSearch(signal)
        return () => controller.abort()
    }, [
        pageableQueryParam,
    ])

    const table = useReactTable({
        data: memoizedData,
        columns,
        getCoreRowModel: getCoreRowModel(),

        // table state config
        state: {
            pagination: {
                pageIndex: pageableQueryParam.page,
                pageSize: pageableQueryParam.page_entries,
            },
            sorting: [
                {
                    id: pageableQueryParam.sort.split(',')[0],
                    desc: pageableQueryParam.sort.split(',')[1] === 'desc',
                },
            ],
        },

        // server side sorting config
        manualSorting: true,
        onSortingChange: (updater) => {
            setPageableQueryParam((prev) => {
                const prevSorting: SortingState = [
                    {
                        id: prev.sort.split(',')[0],
                        desc: prev.sort.split(',')[1] === 'desc',
                    },
                ]

                const nextSorting = typeof updater === 'function' ? updater(prevSorting) : updater

                if (nextSorting.length > 0) {
                    const { id, desc } = nextSorting[0]
                    return {
                        ...prev,
                        sort: `${id},${desc ? 'desc' : 'asc'}`,
                    }
                }

                return {
                    ...prev,
                    sort: '',
                }
            })
        },

        // server side pagination config
        manualPagination: true,
        pageCount: paginationMeta?.totalPages ?? 1,
        onPaginationChange: (updater) => {
            const next =
                typeof updater === 'function'
                    ? updater({
                          pageIndex: pageableQueryParam.page,
                          pageSize: pageableQueryParam.page_entries,
                      })
                    : updater

            setPageableQueryParam((prev) => ({
                ...prev,
                page: next.pageIndex + 1,
                page_entries: next.pageSize,
            }))
        },

        meta: {
            rowHeightConstant: true,
        },
    })

    const handleSearch = async (signal?: AbortSignal) => {
        try {
            setShowProcessing(true)

            let filterFieldName: string

            if (byNameOnly || CommonUtils.isNullEmptyOrUndefinedString(searchText)) {
                filterFieldName = 'name'
            } else {
                filterFieldName = 'searchText'
            }
            // Search using /projects endpoint
            const queryUrl = CommonUtils.createUrlWithParams(
                `projects`,
                Object.fromEntries(
                    Object.entries({
                        ...pageableQueryParam,
                        ...(searchText && searchText !== ''
                            ? {
                                  [filterFieldName]: searchText,
                                  luceneSearch: true,
                              }
                            : {}),
                        allDetails: true,
                    }).map(([key, value]) => [
                        key,
                        String(value),
                    ]),
                ),
            )
            const response = await ApiUtils.GET(queryUrl, signal)
            if (response.status !== StatusCodes.OK) {
                const err = (await response.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: response.status,
                })
            }

            const data = (await response.json()) as EmbeddedProjects
            setPaginationMeta(data.page)
            setProjectData(
                CommonUtils.isNullOrUndefined(data['_embedded']['sw360:projects'])
                    ? []
                    : data['_embedded']['sw360:projects'],
            )
        } catch (error) {
            ApiUtils.reportError(error)
        } finally {
            setShowProcessing(false)
        }
    }

    const projectPayloadSetter = () => {
        setProjectPayload({
            ...projectPayload,
            linkedProjects: Object.fromEntries(linkProjects),
        })
    }

    const handleCheckboxes = (project: Project) => {
        const m = new Map(linkProjects)
        if (linkProjects.has(project._links.self.href.split('/').at(-1) ?? '')) {
            const id = project._links.self.href.split('/').at(-1) ?? ''
            m.delete(id)
            setAlert((previous) => previous?.filter((item) => !(id in item)) ?? [])
        } else {
            m.set(project._links.self.href.split('/').at(-1) ?? '', {
                enableSvm: project.enableSvm ?? false,
                name: project.name ?? '',
                projectRelationship: 'CONTAINED',
                version: project.version ?? '',
            } as LinkedProjectData)
        }
        setLinkProjects(m)
    }

    const toLinkedProjectsPayload = (project: Project): Record<string, LinkedProjectData> =>
        Object.fromEntries(
            (project.linkedProjects ?? []).flatMap((linkedProject) => {
                const linkedProjectId = linkedProject.project.split('/').at(-1)
                if (!linkedProjectId) return []

                return [
                    [
                        linkedProjectId,
                        {
                            enableSvm: linkedProject.enableSvm === 'true',
                            name: '',
                            projectRelationship: linkedProject.relation,
                            version: '',
                        } satisfies LinkedProjectData,
                    ],
                ]
            }),
        )

    const setProjectAlert = (id: string, data: AlertData[string]) => {
        setAlert((previous) => [
            ...(previous ?? []).filter((item) => !(id in item)),
            {
                [id]: data,
            },
        ])
    }

    const getProjectLabel = (name?: string, version?: string): string =>
        CommonUtils.isNullEmptyOrUndefinedString(version) ? (name ?? '') : `${name ?? ''} (${version})`

    const findLinkedProjectPath = (projects: Project[], targetProjectId: string): string[] | null => {
        for (const project of projects) {
            const id = project.id ?? CommonUtils.getIdFromUrl(project._links?.self?.href)
            const label = getProjectLabel(project.name, project.version)
            if (id === targetProjectId)
                return [
                    label,
                ]
            const childPath = findLinkedProjectPath(project._embedded?.['sw360:linkedProjects'] ?? [], targetProjectId)
            if (childPath)
                return [
                    label,
                    ...childPath,
                ]
        }
        return null
    }

    const handleLinkProjects = async (projectId: string, targetId?: string, comment?: string): Promise<boolean> => {
        setLinking(true)
        let succeeded = false
        try {
            const sourceProjectName = projectPayload.name
            const sourceProjectVersion = projectPayload.version
            let sourceLinkedProjects: Project[] | null = null
            const selectedProjects = targetId
                ? Array.from(linkProjects.entries()).filter(([id]) => id === targetId)
                : Array.from(linkProjects.entries())
            for (const [targetProjectId, targetProjectData] of selectedProjects) {
                let singleAlertData: AlertData = {}
                const targetProjectResponse = await ApiUtils.GET(`projects/${targetProjectId}`)
                if (targetProjectResponse.status !== StatusCodes.OK) {
                    const err = (await targetProjectResponse.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: targetProjectResponse.status,
                    })
                }

                const targetProject = (await targetProjectResponse.json()) as Project
                const selectedProjectLinkedProjects = toLinkedProjectsPayload(targetProject)
                if (selectedProjectLinkedProjects[projectId]) {
                    setProjectAlert(targetProjectId, {
                        variant: 'danger',
                        message: (
                            <p>
                                The project{' '}
                                <span className='fw-bold'>
                                    {sourceProjectName} ({sourceProjectVersion})
                                </span>{' '}
                                is already linked to the target project{' '}
                                <span className='fw-bold'>
                                    {targetProjectData.name} ({targetProjectData.version})
                                </span>
                                .
                            </p>
                        ),
                    })
                    if (comment !== undefined) setModerationError(t('Error while processing'))
                    continue
                }

                if (sourceLinkedProjects === null) {
                    const sourceLinkedProjectsResponse = await ApiUtils.GET(
                        `projects/${projectId}/linkedProjects?transitive=true`,
                    )
                    if (sourceLinkedProjectsResponse.status === StatusCodes.OK) {
                        const data = (await sourceLinkedProjectsResponse.json()) as EmbeddedProjects
                        sourceLinkedProjects = data._embedded?.['sw360:projects'] ?? []
                    } else if (sourceLinkedProjectsResponse.status === StatusCodes.NO_CONTENT) {
                        sourceLinkedProjects = []
                    } else {
                        const err = (await sourceLinkedProjectsResponse.json()) as ErrorDetails
                        throw new ApiError(err.message, {
                            status: sourceLinkedProjectsResponse.status,
                        })
                    }
                }

                const cyclicPath =
                    targetProjectId === projectId ? [] : findLinkedProjectPath(sourceLinkedProjects, targetProjectId)
                if (cyclicPath) {
                    const targetLabel = getProjectLabel(targetProjectData.name, targetProjectData.version)
                    const message = t('Cyclic project link', {
                        path: [
                            targetLabel,
                            getProjectLabel(sourceProjectName, sourceProjectVersion),
                            ...cyclicPath,
                        ].join(' -> '),
                    })
                    setProjectAlert(targetProjectId, {
                        variant: 'danger',
                        message: <p>{message}</p>,
                    })
                    if (comment !== undefined) setModerationError(message)
                    continue
                }

                if (comment === undefined) {
                    const validationUrl = CommonUtils.createUrlWithParams('moderationrequest/validate', {
                        entityType: 'PROJECT',
                        entityId: targetProjectId,
                    })
                    const validationResponse = await ApiUtils.POST(validationUrl, {})
                    if (validationResponse.status === StatusCodes.ACCEPTED) {
                        setProjectAlert(targetProjectId, {
                            variant: 'danger',
                            message: (
                                <>
                                    {t.rich('Raise project link moderation request', {
                                        name: targetProjectData.name,
                                        link: (chunks) => (
                                            <Button
                                                variant='link'
                                                className='p-0 align-baseline'
                                                onClick={() => {
                                                    setModerationComment('')
                                                    setModerationError('')
                                                    setModerationTarget(targetProjectId)
                                                }}
                                            >
                                                {chunks}
                                            </Button>
                                        ),
                                    })}
                                </>
                            ),
                        })
                        continue
                    }
                    if (validationResponse.status !== StatusCodes.OK) {
                        const message = await validationResponse.text()
                        throw new ApiError(message || t('Error while processing'), {
                            status: validationResponse.status,
                        })
                    }
                }

                selectedProjectLinkedProjects[projectId] = {
                    enableSvm: false,
                    name: '',
                    projectRelationship: targetProjectData.projectRelationship,
                    version: '',
                }

                const patchResponse = await ApiUtils.PATCH(`projects/${targetProjectId}`, {
                    linkedProjects: selectedProjectLinkedProjects,
                    ...(comment !== undefined
                        ? {
                              comment,
                          }
                        : {}),
                })

                if (patchResponse.status === StatusCodes.FORBIDDEN) {
                    if (comment !== undefined) setModerationError(t('Access Denied'))
                    singleAlertData = {
                        [targetProjectId]: {
                            variant: 'danger',
                            name: targetProjectData.name,
                            id: targetProjectId,
                            version: targetProjectData.version,
                            message: (
                                <>
                                    <p>
                                        You do not have permission to link the project
                                        <span className='fw-bold'>
                                            {sourceProjectName} ({sourceProjectVersion})
                                        </span>{' '}
                                        to the target project{' '}
                                        <span className='fw-bold'>
                                            {targetProjectData.name} ({targetProjectData.version})
                                        </span>
                                        .
                                    </p>
                                </>
                            ),
                        },
                    }
                }
                if (patchResponse.status === StatusCodes.BAD_REQUEST) {
                    const err = (await patchResponse.json()) as ErrorDetails
                    if (comment !== undefined) setModerationError(err.message || t('Error while processing'))
                    singleAlertData = {
                        [targetProjectId]: {
                            variant: 'danger',
                            name: targetProjectData.name,
                            id: targetProjectId,
                            version: targetProjectData.version,
                            message: <p>{err.message || t('Error while processing')}</p>,
                        },
                    }
                }
                if (patchResponse.status === StatusCodes.ACCEPTED) {
                    succeeded = true
                    singleAlertData = {
                        [targetProjectId]: {
                            variant: 'success',
                            name: targetProjectData.name,
                            id: targetProjectId,
                            version: targetProjectData.version,
                            message: (
                                <>
                                    <p>
                                        Moderation request is created to link the project
                                        <span className='fw-bold'>
                                            {sourceProjectName} ({sourceProjectVersion})
                                        </span>{' '}
                                        to the target project
                                        <span className='fw-bold'>
                                            {targetProjectData.name} ({targetProjectData.version})
                                        </span>
                                        .
                                    </p>
                                </>
                            ),
                        },
                    }
                }
                if (patchResponse.status === StatusCodes.OK) {
                    succeeded = true
                    singleAlertData = {
                        [targetProjectId]: {
                            variant: 'success',
                            name: targetProjectData.name,
                            id: targetProjectId,
                            version: targetProjectData.version,
                            message: (
                                <>
                                    <p>
                                        The project{' '}
                                        <span className='fw-bold'>
                                            {sourceProjectName} ({sourceProjectVersion})
                                        </span>{' '}
                                        has been successfully linked to project{' '}
                                        <span className='fw-bold'>
                                            {targetProjectData.name} ({targetProjectData.version})
                                        </span>
                                        .
                                    </p>
                                    <p>
                                        {t('Click')}{' '}
                                        <Link
                                            href={`/projects/edit/${targetProjectId}?tab=linkedProjectsAndReleases`}
                                            className='text-link'
                                        >
                                            {t('here')}
                                        </Link>{' '}
                                        {t('to edit the project relation')}.
                                    </p>
                                </>
                            ),
                        },
                    }
                }
                if (
                    patchResponse.status !== StatusCodes.OK &&
                    patchResponse.status !== StatusCodes.ACCEPTED &&
                    patchResponse.status !== StatusCodes.BAD_REQUEST &&
                    patchResponse.status !== StatusCodes.FORBIDDEN
                ) {
                    const err = (await patchResponse.json()) as ErrorDetails
                    throw new ApiError(err.message || t('Error while processing'), {
                        status: patchResponse.status,
                    })
                }
                if (
                    comment === undefined ||
                    patchResponse.status === StatusCodes.OK ||
                    patchResponse.status === StatusCodes.ACCEPTED
                ) {
                    setProjectAlert(targetProjectId, singleAlertData[targetProjectId])
                }
                if (patchResponse.status === StatusCodes.OK || patchResponse.status === StatusCodes.ACCEPTED) {
                    setLinkProjects((previous) => {
                        const next = new Map(previous)
                        next.delete(targetProjectId)
                        return next
                    })
                }
            }
        } catch (error) {
            if (error instanceof ApiError && error.isAborted) {
                return false
            }
            if (comment !== undefined) {
                setModerationError(error instanceof Error ? error.message : t('Error while processing'))
            }
            ApiUtils.reportError(error)
        } finally {
            setLinking(false)
        }
        return succeeded
    }

    const submitModerationRequest = async () => {
        if (!moderationTarget || !moderationComment.trim()) return
        setModerationError('')
        const succeeded = await handleLinkProjects(projectPayload.id ?? '', moderationTarget, moderationComment)
        if (succeeded) {
            setModerationTarget(null)
            setModerationComment('')
            setModerationError('')
        }
    }

    const closeModal = () => {
        setShow(false)
        setProjectData([])
        setAlert(null)
        setByNameOnly(true)
        setPaginationMeta({
            size: 0,
            totalElements: 0,
            totalPages: 0,
            number: 0,
        })
        setPageableQueryParam({
            page: 0,
            page_entries: 10,
            sort: '',
        })
        setSearchText(undefined)
        setLinkProjects(new Map())
        setModerationTarget(null)
        setModerationComment('')
    }

    return (
        <Modal
            size='lg'
            centered
            show={show}
            onHide={() => {
                if (!linking) closeModal()
            }}
            aria-labelledby='linked-projects-modal'
            scrollable
        >
            <Modal.Header closeButton>
                <Modal.Title id='linked-projects-modal'>{t('Link Projects')}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {alert?.map((alertData) =>
                    Object.entries(alertData).map(([targetProjectId, targetAlert]) => (
                        <Alert
                            key={`linkProjects.alert.${targetProjectId}`}
                            variant={targetAlert.variant}
                            id={`linkProjects.alert.${targetProjectId}`}
                        >
                            {targetAlert.message}
                        </Alert>
                    )),
                )}
                <Form>
                    <Col>
                        <Row className='mb-3'>
                            <Col xs={6}>
                                <Form.Control
                                    type='text'
                                    placeholder={`${t('Enter Search Text')}...`}
                                    name='searchValue'
                                    onChange={(event) => {
                                        setSearchText(event.target.value)
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault()
                                            if (!searchText) setSearchText('')
                                            setPageableQueryParam((prev) => ({
                                                ...prev,
                                                page: 0,
                                                sort: 'score,asc',
                                            }))
                                            handleSearch()
                                        }
                                    }}
                                />
                            </Col>
                            <Col xs='auto'>
                                <Form.Group>
                                    <Form.Check
                                        inline
                                        name='by-name-only'
                                        type='checkbox'
                                        id='by-name-only'
                                        checked={byNameOnly}
                                        onChange={() => setByNameOnly(!byNameOnly)}
                                    />
                                    <Form.Label className='pt-2'>
                                        {t('By Name Only')}{' '}
                                        <OverlayTrigger
                                            overlay={
                                                <Tooltip>
                                                    <div>
                                                        {t(
                                                            'Keep this checkbox checked to search elements only by name field',
                                                        )}
                                                    </div>
                                                    {t(
                                                        'Uncheck it to search for elements where other fields like description matches the search terms',
                                                    )}
                                                </Tooltip>
                                            }
                                            placement='top'
                                        >
                                            <sup>
                                                <BsInfoCircle size={20} />
                                            </sup>
                                        </OverlayTrigger>
                                    </Form.Label>
                                </Form.Group>
                            </Col>
                            <Col xs='auto'>
                                <Button
                                    variant='secondary'
                                    onClick={() => {
                                        if (!searchText) setSearchText('')
                                        setPageableQueryParam((prev) => ({
                                            ...prev,
                                            page: 0,
                                            sort: 'score,asc',
                                        }))
                                        handleSearch()
                                    }}
                                    className='mt-2'
                                >
                                    {t('Search')}
                                </Button>
                            </Col>
                        </Row>
                        <Row>
                            <div className='mb-3'>
                                {pageableQueryParam && table && paginationMeta ? (
                                    <>
                                        <PageSizeSelector
                                            pageableQueryParam={pageableQueryParam}
                                            setPageableQueryParam={setPageableQueryParam}
                                        />
                                        <SW360Table
                                            table={table}
                                            showProcessing={showProcessing}
                                        />
                                        <TableFooter
                                            pageableQueryParam={pageableQueryParam}
                                            setPageableQueryParam={setPageableQueryParam}
                                            paginationMeta={paginationMeta}
                                        />
                                    </>
                                ) : (
                                    <div className='col-12 mt-1 text-center'>
                                        <Spinner className='spinner' />
                                    </div>
                                )}
                            </div>
                        </Row>
                    </Col>
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <Button
                    variant='dark'
                    disabled={linking}
                    onClick={() => {
                        closeModal()
                    }}
                >
                    {t('Close')}
                </Button>
                <Button
                    variant='primary'
                    onClick={() => {
                        mode === 'SET' ? projectPayloadSetter() : void handleLinkProjects(projectPayload.id ?? '')
                        mode === 'SET' && closeModal()
                    }}
                    disabled={linkProjects.size === 0 || linking}
                >
                    {t('Link Projects')}
                </Button>
            </Modal.Footer>
            <Modal
                show={moderationTarget !== null}
                onHide={() => {
                    if (!linking) setModerationTarget(null)
                }}
                aria-labelledby='link-project-moderation-title'
                backdrop='static'
                centered
                size='lg'
            >
                <Modal.Header closeButton>
                    <Modal.Title id='link-project-moderation-title'>{t('Create moderation request')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {moderationError && <Alert variant='danger'>{moderationError}</Alert>}
                    <Form.Group controlId='link-project-moderation-comment'>
                        <Form.Label>{t('Please comment your changes')}</Form.Label>
                        <Form.Control
                            as='textarea'
                            value={moderationComment}
                            placeholder={t('Leave a comment on your moderation request')}
                            onChange={(event) => setModerationComment(event.target.value)}
                        />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        variant='light'
                        disabled={linking}
                        onClick={() => setModerationTarget(null)}
                    >
                        {t('Close')}
                    </Button>
                    <Button
                        variant='primary'
                        disabled={linking || !moderationComment.trim()}
                        onClick={() => void submitModerationRequest()}
                    >
                        {t('Send moderation request')}
                    </Button>
                </Modal.Footer>
            </Modal>
        </Modal>
    )
}

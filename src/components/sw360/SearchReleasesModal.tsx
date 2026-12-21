// Copyright (C) TOSHIBA CORPORATION, 2024. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2024. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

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
import {
    ClientSidePageSizeSelector,
    ClientSideTableFooter,
    PageSizeSelector,
    SW360Table,
    TableFooter,
} from 'next-sw360'
import { type JSX, useEffect, useMemo, useState } from 'react'
import { Button, Col, Form, Modal, OverlayTrigger, Row, Spinner, Tooltip } from 'react-bootstrap'
import { BsInfoCircle } from 'react-icons/bs'
import { Embedded, ErrorDetails, PageableQueryParam, PaginationMeta, ReleaseDetail } from '@/object-types'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'

interface SearchReleasesModalProps {
    show: boolean
    setShow: (show: boolean) => void
    onSelect: (releases: ReleaseDetail[]) => void
    multiSelect?: boolean
    preSelectedReleases?: ReleaseDetail[]
    projectId?: string
    showSubProjectReleases?: boolean
}

type EmbeddedReleases = Embedded<ReleaseDetail, 'sw360:releases'>

export default function SearchReleasesModal({
    show,
    setShow,
    onSelect,
    multiSelect = true,
    preSelectedReleases = [],
    projectId,
    showSubProjectReleases = false,
}: SearchReleasesModalProps): JSX.Element {
    const t = useTranslations('default')
    const [selectedReleases, setSelectedReleases] = useState<Array<ReleaseDetail>>([])
    const [searchText, setSearchText] = useState<string | undefined>(undefined)
    const [byNameOnly, setByNameOnly] = useState(true)
    const [onlySubProjectReleases, setOnlySubProjectReleases] = useState(false)

    const handleSelectRelease = (releaseDetail: ReleaseDetail) => {
        if (!multiSelect) {
            setSelectedReleases([
                releaseDetail,
            ])
            return
        }

        const selectedReleaseIds = selectedReleases.map((rel) => rel.id)
        if (selectedReleaseIds.includes(releaseDetail.id)) {
            setSelectedReleases(selectedReleases.filter((release) => release.id !== releaseDetail.id))
            return
        }

        setSelectedReleases([
            ...selectedReleases,
            releaseDetail,
        ])
    }

    const columns = useMemo<ColumnDef<ReleaseDetail>[]>(
        () => [
            {
                id: 'selectReleaseCheckbox',
                cell: ({ row }) => {
                    const { id: releaseId } = row.original
                    return (
                        <div className='form-check'>
                            <input
                                className='form-check-input'
                                type={multiSelect ? 'checkbox' : 'radio'}
                                value={releaseId ?? ''}
                                checked={
                                    selectedReleases.findIndex((r: ReleaseDetail) => r.id === (releaseId ?? '')) !== -1
                                }
                                onChange={() => handleSelectRelease(row.original)}
                            />
                        </div>
                    )
                },
                meta: {
                    width: '8%',
                },
            },
            {
                id: 'vendor',
                header: t('Vendor'),
                accessorFn: (row) => row.vendor?.fullName ?? '',
                cell: ({ row }) => <>{row.original.vendor ? (row.original.vendor.fullName ?? '') : ''}</>,
                meta: {
                    width: '22%',
                },
            },
            {
                id: 'name',
                header: t('Component Name'),
                accessorKey: 'name',
                cell: ({ row }) => {
                    const componentId = row.original['_links']?.['sw360:component']?.['href']?.split('/').pop()
                    return (
                        <>
                            {componentId ? (
                                <Link
                                    className='text-link'
                                    href={`/components/detail/${componentId}`}
                                >
                                    {row.original.name}
                                </Link>
                            ) : (
                                row.original.name
                            )}
                            {row.original._embedded?.['sw360:component']?.deprecated && (
                                <span className='badge bg-warning text-dark ms-2'>{t('Deprecated')}</span>
                            )}
                        </>
                    )
                },
                meta: {
                    width: '20%',
                },
            },
            {
                id: 'version',
                header: t('Release version'),
                accessorKey: 'version',
                cell: ({ row }) => {
                    const { id, version } = row.original
                    return (
                        <Link
                            className='text-link'
                            href={`/components/releases/detail/${id}`}
                        >
                            {version}
                        </Link>
                    )
                },
                meta: {
                    width: '20%',
                },
            },
            {
                id: 'clearingState',
                header: t('Clearing State'),
                accessorKey: 'clearingState',
                cell: ({ row }) => <>{CommonUtils.Capitalize(row.original.clearingState ?? '')}</>,
                meta: {
                    width: '15%',
                },
            },
            {
                id: 'mainlineState',
                header: t('Mainline State'),
                accessorKey: 'mainlineState',
                cell: ({ row }) => <>{CommonUtils.Capitalize(row.original.mainlineState ?? '')}</>,
                meta: {
                    width: '15%',
                },
            },
        ],
        [
            t,
            selectedReleases,
            multiSelect,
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
    const [releaseData, setReleaseData] = useState<ReleaseDetail[]>(() => [])
    const memoizedData = useMemo(
        () => releaseData,
        [
            releaseData,
        ],
    )
    const [showProcessing, setShowProcessing] = useState(false)

    useEffect(() => {
        if (!show || !preSelectedReleases || preSelectedReleases.length === 0) {
            return
        }

        setSelectedReleases(preSelectedReleases)
        setReleaseData(preSelectedReleases)
        setPaginationMeta({
            size: preSelectedReleases.length,
            totalElements: preSelectedReleases.length,
            totalPages: 1,
            number: 0,
        })
        setPageableQueryParam((prev) => ({
            ...prev,
            page: 0,
            page_entries: Math.max(prev.page_entries, preSelectedReleases.length),
        }))
    }, [
        show,
        preSelectedReleases,
    ])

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
            // Search using /releases endpoint
            const queryUrl = CommonUtils.createUrlWithParams(
                `releases`,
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
                        includeComponentDeprecation: true,
                    }).map(([key, value]) => [
                        key,
                        String(value),
                    ]),
                ),
            )
            const response = await ApiUtils.GET(queryUrl, signal)
            if (response.status !== StatusCodes.OK && response.status !== StatusCodes.NO_CONTENT) {
                const err = (await response.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: response.status,
                })
            }
            if (response.status === StatusCodes.NO_CONTENT) {
                setPaginationMeta({
                    size: 0,
                    totalElements: 0,
                    totalPages: 0,
                    number: 0,
                })
                setReleaseData([])
                return
            }
            const data = (await response.json()) as EmbeddedReleases
            setPaginationMeta(data.page)
            setReleaseData(
                CommonUtils.isNullOrUndefined(data['_embedded']['sw360:releases'])
                    ? []
                    : data['_embedded']['sw360:releases'],
            )
        } catch (error) {
            ApiUtils.reportError(error)
        } finally {
            setShowProcessing(false)
        }
    }

    const getLinkedReleasesOfSubProjects = async () => {
        setOnlySubProjectReleases(true)
        setShowProcessing(true)
        try {
            const response = await ApiUtils.GET(`projects/${projectId}/subProjects/releases`)
            if (response.status !== StatusCodes.OK) {
                const err = (await response.json()) as ErrorDetails
                throw new ApiError(err.message, {
                    status: response.status,
                })
            }

            const data = (await response.json()) as EmbeddedReleases
            setReleaseData(
                CommonUtils.isNullOrUndefined(data['_embedded']['sw360:releases'])
                    ? []
                    : data['_embedded']['sw360:releases'],
            )
        } catch (error) {
            ApiUtils.reportError(error)
        } finally {
            setShowProcessing(false)
        }
    }

    const closeModal = () => {
        setShow(false)
        setReleaseData([])
        setSelectedReleases([])
        setByNameOnly(true)
        setOnlySubProjectReleases(false)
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
    }

    const handleLinkReleases = () => {
        onSelect(selectedReleases)
        closeModal()
    }

    return (
        <Modal
            size='lg'
            centered
            show={show}
            onHide={closeModal}
            aria-labelledby={t('Link Releases')}
            scrollable
        >
            <Modal.Header closeButton>
                <Modal.Title id='linked-projects-modal'>{t('Link Releases')}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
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
                                        }))
                                        handleSearch()
                                    }
                                }}
                            />
                        </Col>
                        {showSubProjectReleases && projectId && (
                            <Col ls='auto'>
                                <Button
                                    type='button'
                                    variant='secondary'
                                    onClick={() => void getLinkedReleasesOfSubProjects()}
                                >
                                    {t(`Releases of linked projects`)}
                                </Button>
                            </Col>
                        )}
                        <Col xs='auto'>
                            <Form.Group controlId='by-name-only-group'>
                                <Form.Check
                                    inline
                                    name='by-name-only'
                                    type='checkbox'
                                    id='by-name-only-release'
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
                                type='button'
                                variant='secondary'
                                onClick={() => {
                                    if (!searchText) setSearchText('')
                                    setPageableQueryParam((prev) => ({
                                        ...prev,
                                        page: 0,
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
                        {onlySubProjectReleases ? (
                            <div className='mb-3'>
                                {table ? (
                                    <>
                                        <ClientSidePageSizeSelector table={table} />
                                        <SW360Table
                                            table={table}
                                            showProcessing={showProcessing}
                                        />
                                        <ClientSideTableFooter table={table} />
                                    </>
                                ) : (
                                    <div className='col-12 mt-1 text-center'>
                                        <Spinner className='spinner' />
                                    </div>
                                )}
                            </div>
                        ) : (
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
                        )}
                    </Row>
                </Col>
            </Modal.Body>
            <Modal.Footer>
                <Button
                    variant='dark'
                    onClick={closeModal}
                >
                    {t('Close')}
                </Button>
                <Button
                    variant='primary'
                    onClick={handleLinkReleases}
                    disabled={selectedReleases.length === 0}
                >
                    {t('Link Releases')}
                </Button>
            </Modal.Footer>
        </Modal>
    )
}

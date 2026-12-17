// Copyright (C) Siemens AG, 2026. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { type ColumnDef, getCoreRowModel, type SortingState, useReactTable } from '@tanstack/react-table'
import { StatusCodes } from 'http-status-codes'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { PageSizeSelector, SW360Table, TableFooter } from 'next-sw360'
import { type FormEvent, type JSX, useEffect, useMemo, useState } from 'react'
import { Button, Col, Form, Modal, OverlayTrigger, Row, Tooltip } from 'react-bootstrap'
import { BsInfoCircle } from 'react-icons/bs'
import { Component, Embedded, ErrorDetails, PageableQueryParam, PaginationMeta } from '@/object-types'
import { ApiError, CommonUtils } from '@/utils'
import ApiUtils from '@/utils/api/authenticatedApi.util'

type EmbeddedComponents = Embedded<Component, 'sw360:components'>

interface Props {
    show: boolean
    onHide: () => void
    excludeComponentId: string
    onSelect: (component: Component) => void
}

const emptyPage: PaginationMeta = {
    size: 0,
    totalElements: 0,
    totalPages: 0,
    number: 0,
}

export default function SearchComponentsModal({ show, onHide, excludeComponentId, onSelect }: Props): JSX.Element {
    const t = useTranslations('default')
    const [searchText, setSearchText] = useState('')
    const [byNameOnly, setByNameOnly] = useState(true)
    const [query, setQuery] = useState<{
        text: string
        byNameOnly: boolean
    } | null>(null)
    const [pageable, setPageable] = useState<PageableQueryParam>({
        page: 0,
        page_entries: 10,
        sort: '',
    })
    const [pagination, setPagination] = useState<PaginationMeta>(emptyPage)
    const [components, setComponents] = useState<Component[]>([])
    const [selectedComponent, setSelectedComponent] = useState<Component | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!show || !query) return
        const controller = new AbortController()

        const fetchComponents = async () => {
            setLoading(true)
            try {
                const searchParams: Record<string, string> = {
                    page: String(pageable.page),
                    page_entries: String(pageable.page_entries),
                    sort: pageable.sort,
                }
                if (query.text) {
                    searchParams[query.byNameOnly ? 'name' : 'searchText'] = query.text
                    searchParams.luceneSearch = 'true'
                }
                const response = await ApiUtils.GET(
                    CommonUtils.createUrlWithParams('components', searchParams),
                    controller.signal,
                )
                if (response.status !== StatusCodes.OK && response.status !== StatusCodes.NO_CONTENT) {
                    const err = (await response.json()) as ErrorDetails
                    throw new ApiError(err.message, {
                        status: response.status,
                    })
                }
                if (controller.signal.aborted) return
                if (response.status === StatusCodes.NO_CONTENT) {
                    setComponents([])
                    setPagination(emptyPage)
                    return
                }
                const data = (await response.json()) as EmbeddedComponents
                if (controller.signal.aborted) return
                setComponents(data._embedded?.['sw360:components'] ?? [])
                if (!data.page) {
                    throw new Error('Component search response is missing pagination metadata')
                }
                setPagination(data.page)
            } catch (error) {
                if (!controller.signal.aborted) {
                    setComponents([])
                    setPagination(emptyPage)
                    ApiUtils.reportError(error)
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        void fetchComponents()
        return () => controller.abort()
    }, [
        show,
        query,
        pageable,
    ])

    const columns = useMemo<ColumnDef<Component>[]>(
        () => [
            {
                id: 'select',
                enableSorting: false,
                cell: ({ row }) => (
                    <Form.Check
                        type='radio'
                        name='successor-component'
                        aria-label={row.original.name}
                        checked={selectedComponent?.id === row.original.id}
                        disabled={row.original.id === excludeComponentId}
                        onChange={() => setSelectedComponent(row.original)}
                    />
                ),
                meta: {
                    width: '8%',
                },
            },
            {
                id: 'vendor',
                header: t('Vendor'),
                enableSorting: false,
                cell: ({ row }) => row.original.defaultVendor?.fullName ?? row.original.defaultVendor?.shortName ?? '',
                meta: {
                    width: '25%',
                },
            },
            {
                id: 'name',
                header: t('Component Name'),
                accessorKey: 'name',
                enableSorting: true,
                cell: ({ row }) => (
                    <>
                        <Link
                            className='text-link'
                            href={`/components/detail/${row.original.id}`}
                        >
                            {row.original.name}
                        </Link>
                        {row.original.id === excludeComponentId && (
                            <span className='badge bg-secondary ms-2'>{t('Current Component')}</span>
                        )}
                    </>
                ),
                meta: {
                    width: '42%',
                },
            },
            {
                id: 'type',
                header: t('Component Type'),
                accessorKey: 'componentType',
                enableSorting: false,
                meta: {
                    width: '25%',
                },
            },
        ],
        [
            t,
            selectedComponent,
            excludeComponentId,
        ],
    )

    const sorting: SortingState = pageable.sort
        ? [
              {
                  id: pageable.sort.split(',')[0],
                  desc: pageable.sort.split(',')[1] === 'desc',
              },
          ]
        : []
    const table = useReactTable({
        data: components,
        columns,
        getCoreRowModel: getCoreRowModel(),
        manualSorting: true,
        state: {
            sorting,
        },
        onSortingChange: (updater) => {
            const next = typeof updater === 'function' ? updater(sorting) : updater
            setPageable((prev) => ({
                ...prev,
                page: 0,
                sort: next.length ? `${next[0].id},${next[0].desc ? 'desc' : 'asc'}` : '',
            }))
        },
    })

    const searchComponents = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setSelectedComponent(null)
        setComponents([])
        setPagination(emptyPage)
        setPageable((prev) => ({
            ...prev,
            page: 0,
        }))
        setQuery({
            text: searchText.trim(),
            byNameOnly,
        })
    }

    const close = () => {
        setSearchText('')
        setByNameOnly(true)
        setQuery(null)
        setPageable({
            page: 0,
            page_entries: 10,
            sort: '',
        })
        setPagination(emptyPage)
        setComponents([])
        setSelectedComponent(null)
        setLoading(false)
        onHide()
    }

    return (
        <Modal
            show={show}
            onHide={close}
            centered
            size='lg'
            scrollable
            aria-labelledby='search-components-title'
        >
            <Form onSubmit={searchComponents}>
                <Modal.Header closeButton>
                    <Modal.Title id='search-components-title'>{t('Search Components')}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Row className='mb-3 align-items-center'>
                        <Col md={6}>
                            <Form.Control
                                autoFocus
                                value={searchText}
                                aria-label={t('Enter Search Text')}
                                placeholder={`${t('Enter Search Text')}...`}
                                onChange={(event) => setSearchText(event.target.value)}
                            />
                        </Col>
                        <Col xs='auto'>
                            <Form.Check
                                inline
                                id='successor-by-name-only'
                                label={t('By Name Only')}
                                checked={byNameOnly}
                                onChange={(event) => setByNameOnly(event.target.checked)}
                            />
                            <OverlayTrigger
                                placement='top'
                                overlay={
                                    <Tooltip>
                                        <div>
                                            {t('Keep this checkbox checked to search elements only by name field')}
                                        </div>
                                        {t(
                                            'Uncheck it to search for elements where other fields like description matches the search terms',
                                        )}
                                    </Tooltip>
                                }
                            >
                                <span>
                                    <BsInfoCircle />
                                </span>
                            </OverlayTrigger>
                        </Col>
                        <Col xs='auto'>
                            <Button
                                type='submit'
                                variant='secondary'
                            >
                                {t('Search')}
                            </Button>
                        </Col>
                    </Row>
                    <PageSizeSelector
                        pageableQueryParam={pageable}
                        setPageableQueryParam={setPageable}
                    />
                    <SW360Table
                        table={table}
                        showProcessing={loading}
                    />
                    <TableFooter
                        pageableQueryParam={pageable}
                        setPageableQueryParam={setPageable}
                        paginationMeta={pagination}
                    />
                </Modal.Body>
                <Modal.Footer>
                    <Button
                        type='button'
                        variant='dark'
                        onClick={close}
                    >
                        {t('Close')}
                    </Button>
                    <Button
                        type='button'
                        variant='primary'
                        disabled={!selectedComponent || loading}
                        onClick={() => {
                            if (selectedComponent) {
                                onSelect(selectedComponent)
                                close()
                            }
                        }}
                    >
                        {t('Select Successor Component')}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    )
}

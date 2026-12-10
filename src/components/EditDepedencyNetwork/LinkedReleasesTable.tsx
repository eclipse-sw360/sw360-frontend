// Copyright (C) TOSHIBA CORPORATION, 2024. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2024. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

import { useTranslations } from 'next-intl'
import { ShowInfoOnHover } from 'next-sw360'
import type { JSX, ReactNode } from 'react'
import { Table } from 'react-bootstrap'
import { MainlineState, ReleaseRelationship } from '@/object-types'

interface Props {
    children: ReactNode
    headers?: Partial<Record<string, ReactNode>>
    visibleColumns?: string[]
}

const LinkedReleasesTable = ({ children, headers, visibleColumns }: Props): JSX.Element => {
    return (
        <Table>
            <TableHeader
                headers={headers}
                visibleColumns={visibleColumns}
            />
            {children}
        </Table>
    )
}

const TableHeader = ({ headers, visibleColumns }: Omit<Props, 'children'>) => {
    const t = useTranslations('default')
    const visible = (column: string) => !visibleColumns || visibleColumns.includes(column)
    return (
        <thead>
            <tr>
                {visible('name') && <th className='text-capitalize'>{headers?.name ?? t('Release name')}</th>}
                {visible('version') && <th className='text-capitalize'>{headers?.version ?? t('Release version')}</th>}
                {visible('reload') && (
                    <th
                        style={{
                            width: '5%',
                        }}
                    >
                        <div>
                            <span>{headers?.reload ?? t('Reload Info')}</span>{' '}
                            <ShowInfoOnHover text={t('Load default child releases')} />
                        </div>
                    </th>
                )}
                {visible('releaseRelation') && (
                    <th>
                        <div>
                            <span className='text-capitalize'>
                                {headers?.releaseRelation ?? t('Release Relation')}{' '}
                            </span>
                            <ShowInfoOnHover
                                text={Object.values(ReleaseRelationship).map((rel) => {
                                    let tag = rel.toString()
                                    if (rel === ReleaseRelationship.REFERRED) {
                                        tag = 'Related'
                                    }
                                    return (
                                        <>
                                            <b>{t(tag)}</b>: {t(`release_relation_${rel.toLowerCase()}_tooltip`)}
                                            <br />
                                        </>
                                    )
                                })}
                            />
                        </div>
                    </th>
                )}
                {visible('mainlineState') && (
                    <th>
                        <div>
                            <span className='text-capitalize'>
                                {headers?.mainlineState ?? t('Project Mainline State')}{' '}
                            </span>
                            <ShowInfoOnHover
                                text={Object.values(MainlineState).map((state) => (
                                    <>
                                        <b>{t(state)}</b>: {t(`mainline_state_${state.toLowerCase()}_tooltip`)}
                                        <br />
                                    </>
                                ))}
                            />
                        </div>
                    </th>
                )}
                {visible('comment') && <th>{headers?.comment ?? t('Comments')}</th>}
                {visible('actions') && (
                    <th
                        style={{
                            width: '5%',
                        }}
                    >
                        {headers?.actions ?? ''}
                    </th>
                )}
            </tr>
        </thead>
    )
}

export default LinkedReleasesTable

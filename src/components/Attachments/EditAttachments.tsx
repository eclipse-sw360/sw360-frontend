// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.
// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { useTranslations } from 'next-intl'
import { Dispatch, type JSX, SetStateAction, useCallback, useMemo, useState } from 'react'
import { Modal } from 'react-bootstrap'
import { BsExclamationTriangle, BsFillTrashFill, BsQuestionCircle } from 'react-icons/bs'
import { SW360Table, UpdateCommentModal } from '@/components/sw360'
import { Attachment, AttachmentTypes, UpdateCommentModalMetadata } from '@/object-types'
import { CommonUtils } from '@/utils'
import SelectAttachment from './SelectAttachment/SelectAttachment'

interface DocumentPayloadWithAttachments {
    attachments?: Attachment[] | null
}

const EMPTY_ATTACHMENTS: Attachment[] = []

interface Props<T extends DocumentPayloadWithAttachments> {
    documentPayload: T
    setDocumentPayload: React.Dispatch<React.SetStateAction<T>>
}

interface DeletingAttachment {
    attachment: Attachment
    index: number
}

const DeleteAttachmentModal = ({
    deletingAttachment,
    setAttachmentsData,
    setDeletingAttachment,
}: {
    deletingAttachment: DeletingAttachment | undefined
    setAttachmentsData: Dispatch<SetStateAction<Attachment[]>>
    setDeletingAttachment: Dispatch<SetStateAction<DeletingAttachment | undefined>>
}) => {
    const t = useTranslations('default')

    const handleClickDelete = () => {
        if (CommonUtils.isNullOrUndefined(deletingAttachment)) return
        setAttachmentsData((previousAttachments) =>
            previousAttachments.filter((_, index) => index !== deletingAttachment.index),
        )
        setDeletingAttachment(undefined)
    }

    return (
        <Modal
            show={deletingAttachment !== undefined}
            onHide={() => setDeletingAttachment(undefined)}
            backdrop='static'
            centered
            size='lg'
            dialogClassName={
                deletingAttachment?.attachment.checkStatus === 'ACCEPTED' ? 'modal-warning' : 'modal-danger'
            }
        >
            <Modal.Header closeButton>
                <Modal.Title>
                    {deletingAttachment?.attachment.checkStatus === 'ACCEPTED' ? (
                        <>
                            <BsExclamationTriangle size={20} />
                            {t('Warning')}
                        </>
                    ) : (
                        <>
                            <BsQuestionCircle size={20} /> {t('Delete Attachment')}?
                        </>
                    )}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {deletingAttachment?.attachment.checkStatus === 'ACCEPTED' ? (
                    <p>{t('An attachment cannot be deleted while it is approved')}.</p>
                ) : (
                    <p className='confirm-delete-message'>
                        {t('Do you really want to delete attachment')}{' '}
                        <b>{`${deletingAttachment?.attachment.filename} (${deletingAttachment?.attachment.attachmentContentId})`}</b>
                        ?
                    </p>
                )}
            </Modal.Body>
            <Modal.Footer className='justify-content-end'>
                {deletingAttachment?.attachment.checkStatus === 'ACCEPTED' ? (
                    <>
                        <button
                            type='button'
                            data-bs-dismiss='modal'
                            className='me-2 btn btn-light'
                            onClick={() => setDeletingAttachment(undefined)}
                        >
                            {t('OK')}
                        </button>
                    </>
                ) : (
                    <>
                        <button
                            type='button'
                            data-bs-dismiss='modal'
                            className='me-2 btn btn-light'
                            onClick={() => setDeletingAttachment(undefined)}
                        >
                            {t('Cancel')}
                        </button>
                        <button
                            type='submit'
                            className='btn btn-danger'
                            onClick={() => handleClickDelete()}
                        >
                            {t('Delete Attachment')}
                        </button>
                    </>
                )}
            </Modal.Footer>
        </Modal>
    )
}

function EditAttachments<T extends DocumentPayloadWithAttachments>({
    documentPayload,
    setDocumentPayload,
}: Props<T>): JSX.Element {
    const t = useTranslations('default')
    const [dialogOpenSelectAttachment, setDialogOpenSelectAttachment] = useState(false)
    const handleClickSelectAttachment = useCallback(() => setDialogOpenSelectAttachment(true), [])
    const [updateCommentModalData, setUpdateCommentModalData] = useState<UpdateCommentModalMetadata | null>(null)

    const attachmentsData = documentPayload.attachments ?? EMPTY_ATTACHMENTS
    const setAttachmentsData: Dispatch<SetStateAction<Attachment[]>> = useCallback(
        (value) => {
            setDocumentPayload((currentPayload) => ({
                ...currentPayload,
                attachments: typeof value === 'function' ? value(currentPayload.attachments ?? []) : value,
            }))
        },
        [
            setDocumentPayload,
        ],
    )
    const [deletingAttachment, setDeletingAttachment] = useState<DeletingAttachment | undefined>(undefined)

    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>, index: number) => {
            setAttachmentsData((previousAttachments) =>
                previousAttachments.map((attachment, attachmentIndex) => {
                    if (attachmentIndex !== index) return attachment

                    const updatedAttachment = {
                        ...attachment,
                    }
                    // @ts-expect-error: value is a valid
                    updatedAttachment[e.target.name as keyof Attachment] = e.target.value
                    return updatedAttachment
                }),
            )
        },
        [
            setAttachmentsData,
        ],
    )

    const columns = useMemo<ColumnDef<Attachment>[]>(
        () => [
            {
                id: 'attachments',
                header: t('Attachments'),
                columns: [
                    {
                        id: 'filename',
                        header: t('File name'),
                        cell: ({ row }) => row.original.filename,
                        meta: {
                            width: '20%',
                        },
                    },
                    {
                        id: 'attachmentType',
                        header: t('Type'),
                        cell: ({ row }) => (
                            <div className='form-group'>
                                <select
                                    name='attachmentType'
                                    className='form-control'
                                    value={row.original.attachmentType ?? ''}
                                    onChange={(e) => handleInputChange(e, row.index)}
                                >
                                    {Object.keys(AttachmentTypes).map((type: string) => (
                                        <option
                                            key={type}
                                            value={type}
                                        >
                                            {type}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ),
                        meta: {
                            width: '10%',
                        },
                    },
                    {
                        id: 'upload',
                        header: t('Upload'),
                        columns: [
                            {
                                id: 'createdComment',
                                header: t('Comment'),
                                cell: ({ row }) => (
                                    <input
                                        type='text'
                                        className='form-control cursor-pointer'
                                        placeholder='Enter comments'
                                        name='createdComment'
                                        value={row.original.createdComment ?? ''}
                                        onClick={() =>
                                            setUpdateCommentModalData({
                                                id: `createdComment:${row.index}`,
                                                initialCommentValue: row.original.createdComment ?? '',
                                            })
                                        }
                                        readOnly
                                    />
                                ),
                                meta: {
                                    width: '12.5%',
                                },
                            },
                            {
                                id: 'createdTeam',
                                header: t('Group'),
                                cell: ({ row }) => <>{row.original.createdTeam ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                            {
                                id: 'createdBy',
                                header: t('Name'),
                                cell: ({ row }) => <>{row.original.createdBy ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                            {
                                id: 'createdOn',
                                header: t('Date'),
                                cell: ({ row }) => <>{row.original.createdOn ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                        ],
                        meta: {
                            width: '27.5%',
                        },
                    },
                    {
                        id: 'approval',
                        header: t('Approval'),
                        columns: [
                            {
                                id: 'checkStatus',
                                header: t('Status'),
                                cell: ({ row }) => (
                                    <div className='form-group'>
                                        <select
                                            name='checkStatus'
                                            className='form-control'
                                            value={row.original.checkStatus}
                                            onChange={(e) => handleInputChange(e, row.index)}
                                        >
                                            <option
                                                className='textlabel'
                                                value='NOTCHECKED'
                                            >
                                                {t('NOT_CHECKED')}
                                            </option>
                                            <option
                                                className='textlabel'
                                                value='ACCEPTED'
                                            >
                                                {t('ACCEPTED')}
                                            </option>
                                            <option
                                                className='textlabel'
                                                value='REJECTED'
                                            >
                                                {t('REJECTED')}
                                            </option>
                                        </select>
                                    </div>
                                ),
                                meta: {
                                    width: '10%',
                                },
                            },
                            {
                                id: 'checkedComment',
                                header: t('Comment'),
                                cell: ({ row }) => (
                                    <div className='form-group'>
                                        <input
                                            type='text'
                                            name='checkedComment'
                                            className='form-control cursor-pointer'
                                            placeholder='Enter comments'
                                            value={row.original.checkedComment ?? ''}
                                            onClick={() =>
                                                setUpdateCommentModalData({
                                                    id: `checkedComment:${row.index}`,
                                                    initialCommentValue: row.original.checkedComment ?? '',
                                                })
                                            }
                                            readOnly
                                        />
                                    </div>
                                ),
                                meta: {
                                    width: '12.5%',
                                },
                            },
                            {
                                id: 'checkedTeam',
                                header: t('Group'),
                                cell: ({ row }) => <>{row.original.checkedTeam ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                            {
                                id: 'checkedBy',
                                header: t('Name'),
                                cell: ({ row }) => <>{row.original.checkedBy ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                            {
                                id: 'checkedOn',
                                header: t('Date'),
                                cell: ({ row }) => <>{row.original.checkedOn ?? ''}</>,
                                meta: {
                                    width: '5%',
                                },
                            },
                        ],
                        meta: {
                            width: '37.5%',
                        },
                    },
                    {
                        id: 'actions',
                        header: '',
                        cell: ({ row }) => (
                            <span
                                role='button'
                                data-testid={`delete-attachment-${row.index}`}
                                onClick={() =>
                                    setDeletingAttachment({
                                        attachment: row.original,
                                        index: row.index,
                                    })
                                }
                            >
                                <BsFillTrashFill size={20} />
                            </span>
                        ),
                    },
                ],
            },
        ],
        [
            t,
            handleInputChange,
        ],
    )

    const table = useReactTable({
        data: attachmentsData,
        columns,
        getCoreRowModel: getCoreRowModel(),
    })

    return (
        <>
            <UpdateCommentModal
                modalMetaData={updateCommentModalData}
                setModalMetaData={setUpdateCommentModalData}
                setCommentInPayload={(comment: string) => {
                    if (updateCommentModalData) {
                        setAttachmentsData((prev) => {
                            const separatorIndex = updateCommentModalData.id.lastIndexOf(':')
                            const field = updateCommentModalData.id.slice(0, separatorIndex)
                            const index = Number(updateCommentModalData.id.slice(separatorIndex + 1))
                            return prev.map((attachment, attachmentIndex) => {
                                if (attachmentIndex !== index) return attachment

                                const updatedAttachment = {
                                    ...attachment,
                                }
                                // @ts-expect-error: value is a valid
                                updatedAttachment[field as keyof Attachment] = comment
                                return updatedAttachment
                            })
                        })
                    }
                }}
            />
            <DeleteAttachmentModal
                deletingAttachment={deletingAttachment}
                setAttachmentsData={setAttachmentsData}
                setDeletingAttachment={setDeletingAttachment}
            />
            <SelectAttachment
                attachmentsData={attachmentsData}
                setAttachmentsData={setAttachmentsData}
                show={dialogOpenSelectAttachment}
                setShow={setDialogOpenSelectAttachment}
            />
            <div className='col mb-3'>
                <SW360Table
                    table={table}
                    showProcessing={false}
                />
            </div>
            <div className='mb-3'>
                <button
                    type='button'
                    onClick={handleClickSelectAttachment}
                    className={`fw-bold btn btn-secondary`}
                >
                    {t('Add Attachment')}
                </button>
            </div>
        </>
    )
}

export default EditAttachments

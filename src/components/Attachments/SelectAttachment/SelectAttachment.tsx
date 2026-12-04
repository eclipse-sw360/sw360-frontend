// Copyright (C) TOSHIBA CORPORATION, 2023. Part of the SW360 Frontend Project.
// Copyright (C) Toshiba Software Development (Vietnam) Co., Ltd., 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'

import { StatusCodes } from 'http-status-codes'

import { useTranslations } from 'next-intl'
import React, { type JSX, useRef, useState } from 'react'
import { Button, Modal, Spinner } from 'react-bootstrap'

import { Attachment, Embedded } from '@/object-types'
import MessageService from '@/services/message.service'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import CommonUtils from '@/utils/common.utils'
import { dispatchSessionExpiredEvent } from '@/utils/sessionExpiry.utils'

interface Props {
    show: boolean
    setShow: React.Dispatch<React.SetStateAction<boolean>>
    attachmentsData: Array<Attachment>
    setAttachmentsData: React.Dispatch<React.SetStateAction<Array<Attachment>>>
}

type EmbeddedAttachments = Embedded<Attachment, 'sw360:attachments'>

function SelectAttachment({ show, setShow, attachmentsData, setAttachmentsData }: Props): JSX.Element {
    const t = useTranslations('default')
    const [files, setFiles] = useState<Array<File>>([])
    const inputRef = useRef<HTMLInputElement>(null)
    const [uploading, setUploading] = useState(false)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files == null || e.target.files.length === 0) {
            setFiles([])
            return
        }
        const files = Array.prototype.slice.call(e.target.files) as Array<File>
        setFiles(files)
    }

    const handleButtonClick = () => {
        inputRef.current?.click()
    }
    const handleCloseDialog = () => {
        setShow(!show)
        setFiles([])
    }

    const handleUploadFiles = async () => {
        setUploading(true)
        try {
            const formData = new FormData()

            for (const iterator of files) {
                formData.append('files', iterator)
            }
            const uploadAttachmentResponse = await ApiUtils.POST('attachments', formData)
            if (uploadAttachmentResponse.status === StatusCodes.UNAUTHORIZED) {
                MessageService.error(t('Session has expired'))
                return dispatchSessionExpiredEvent()
            }

            if (uploadAttachmentResponse.status !== StatusCodes.OK) {
                MessageService.error(t('Something went wrong'))
                return
            }

            const uploadedAttachment = (await uploadAttachmentResponse.json()) as EmbeddedAttachments

            uploadedAttachment._embedded['sw360:attachments'].forEach((attachment) => {
                attachmentsData.push({
                    attachmentContentId: CommonUtils.getIdFromUrl(attachment._links?.self.href),
                    filename: attachment.filename,
                    attachmentType: 'SOURCE',
                    createdComment: attachment.createdComment,
                    createdTeam: attachment.createdTeam,
                    createdBy: attachment.createdBy,
                    createdOn: attachment.createdOn,
                    checkedComment: '',
                    checkedTeam: '',
                    checkedBy: '',
                    checkedOn: '',
                })
            })
            setAttachmentsData([
                ...attachmentsData,
            ])
            handleCloseDialog()
        } catch (error: unknown) {
            ApiUtils.reportError(error)
        } finally {
            setUploading(false)
        }
    }

    const handleRemoveClick = (index: number) => {
        const list = [
            ...files,
        ]
        list.splice(index, 1)
        setFiles(list)
    }

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
    }

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        if (e.dataTransfer.items.length !== 0) {
            const droppedFiles = Array.from(e.dataTransfer.items)
                .filter((item) => item.kind === 'file')
                .map((item) => item.getAsFile())
                .filter((file): file is File => !CommonUtils.isNullOrUndefined(file))

            if (droppedFiles.length === 0) {
                return
            }

            setFiles((prev) => [
                ...prev,
                ...droppedFiles,
            ])
        } else if (e.dataTransfer.files.length !== 0) {
            const droppedFiles = Array.from(e.dataTransfer.files)
            setFiles((prev) => [
                ...prev,
                ...droppedFiles,
            ])
        } else {
            return
        }
    }

    return (
        <Modal
            show={show}
            onHide={handleCloseDialog}
            backdrop='static'
            centered
            size='lg'
        >
            <Modal.Header closeButton>
                <Modal.Title>{t('Upload Attachment')}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className='modal-body-bordered'>
                    <div
                        className='text-center'
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                    >
                        <span>{t('Drop a File Here')}</span>
                        <br />
                        {t('Or')}
                        <br />
                        <input
                            className='d-none'
                            ref={inputRef}
                            type='file'
                            placeholder={t('Upload Attachment')}
                            multiple
                            onChange={handleFileChange}
                        />
                        <button
                            className='btn btn-secondary'
                            onClick={handleButtonClick}
                        >
                            {t('Browse')}
                        </button>
                    </div>
                </div>
                <br />
                <br />
                <div style={{}}>
                    {files.map((file, j) => (
                        <div key={file.name}>
                            <div className='position-relative'>
                                <div className='position-absolute bottom-0 start-0'>
                                    {file.name} ({file.size}b)
                                </div>
                                <Button
                                    variant='danger'
                                    size='sm'
                                    onClick={() => handleRemoveClick(j)}
                                    className='position-absolute bottom-0 end-0'
                                >
                                    Delete
                                </Button>
                            </div>
                            <br />
                            <br />
                        </div>
                    ))}
                </div>
            </Modal.Body>
            <Modal.Footer className='justify-content-end'>
                <Button
                    type='button'
                    data-bs-dismiss='modal'
                    variant='secondary'
                    className={`fw-bold button-plain me-2`}
                    onClick={handleCloseDialog}
                    disabled={uploading}
                >
                    {t('Close')}
                </Button>
                <Button
                    type='button'
                    className={`fw-bold btn btn-light button-plain me-2`}
                    disabled
                >
                    {t('Pause')}
                </Button>
                {uploading === false ? (
                    <Button
                        type='button'
                        variant='primary'
                        className='upload-btn'
                        disabled={files.length === 0}
                        onClick={() => void handleUploadFiles()}
                    >
                        {t('Upload')}
                    </Button>
                ) : (
                    <Button
                        type='button'
                        variant='primary'
                        disabled={true}
                    >
                        {t('Upload')}{' '}
                        <Spinner
                            animation='border'
                            size='sm'
                        />
                    </Button>
                )}
            </Modal.Footer>
        </Modal>
    )
}

export default SelectAttachment

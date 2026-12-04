// Copyright (c) Helio Chissini de Castro, 2023. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

/* eslint-disable @typescript-eslint/no-unsafe-member-access */
'use client'

import { MD5 } from 'crypto-js'
import { StatusCodes } from 'http-status-codes'
import { useTranslations } from 'next-intl'
import { type JSX, useEffect, useEffectEvent, useState } from 'react'
import { Alert, Form, Image } from 'react-bootstrap'
import { BsArrowCounterclockwise } from 'react-icons/bs'

import sw360ProfileIcon from '@/assets/images/profile.svg'

import { useLocalStorage } from '@/hooks'

function Gravatar({ email }: { email: string }): JSX.Element {
    const t = useTranslations('default')
    const [gravatarImage, setGravatarImage] = useLocalStorage<string | null>('gravatarImage', null)
    const [useGravatar, setUseGravatar] = useLocalStorage<boolean>('useGravatar', false)
    const [alert, setAlert] = useState<'not-found' | 'error' | null>(null)
    const [refreshCount, setRefreshCount] = useState(0)
    const gravatarUrl = `https://www.gravatar.com/avatar/${MD5(email).toString()}?d=404`
    const showGravatar = useGravatar && gravatarImage === gravatarUrl

    const applyResult = useEffectEvent((image: string | null, error: typeof alert) => {
        setGravatarImage(image)
        setAlert(error)
    })

    useEffect(() => {
        setAlert(null)
        if (!useGravatar) {
            return
        }

        const controller = new AbortController()
        const { signal } = controller

        async function downloadGravatarImage() {
            try {
                const response = await fetch(gravatarUrl, {
                    signal,
                })
                if (signal.aborted) {
                    return
                }

                if (response.ok) {
                    applyResult(gravatarUrl, null)
                } else {
                    applyResult(null, response.status === StatusCodes.NOT_FOUND ? 'not-found' : 'error')
                }
            } catch (error) {
                if (!signal.aborted) {
                    console.error('Error downloading Gravatar image:', error)
                    applyResult(null, 'error')
                }
            }
        }

        void downloadGravatarImage()
        return () => controller.abort()
    }, [
        useGravatar,
        gravatarUrl,
        refreshCount,
    ])

    const iconSize = 64

    return (
        <>
            <div className='d-flex justify-content-between align-items-center'>
                <div>
                    <Form.Check
                        type='checkbox'
                        checked={useGravatar}
                        id='gravatar'
                        onChange={(event) => setUseGravatar(event.target.checked)}
                        label='Use Gravatar Profile Images'
                    />
                </div>
                <div className='gap-2 d-flex align-items-center justify-contents-end'>
                    <Image
                        src={showGravatar ? gravatarUrl : (sw360ProfileIcon.src as string)}
                        width={iconSize}
                        height={iconSize}
                        alt='Gravatar'
                        roundedCircle
                        onError={() => {
                            if (showGravatar) {
                                setGravatarImage(null)
                                setAlert((currentAlert) => currentAlert ?? 'error')
                            }
                        }}
                    />
                    {useGravatar && (
                        <BsArrowCounterclockwise
                            size={20}
                            onClick={() => setRefreshCount((count) => count + 1)}
                        />
                    )}
                </div>
            </div>
            {useGravatar && alert && (
                <Alert
                    variant={alert === 'not-found' ? 'warning' : 'danger'}
                    className='mt-2 mb-0'
                    onClose={() => setAlert(null)}
                    dismissible
                >
                    {alert === 'not-found'
                        ? t('Gravatar returned 404 falling back to default profile icon')
                        : t('Failed to fetch Gravatar image falling back to default profile icon')}
                </Alert>
            )}
        </>
    )
}

export default Gravatar

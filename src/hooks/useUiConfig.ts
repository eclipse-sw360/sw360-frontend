// Copyright (C) Siemens AG, 2025. Part of the SW360 Frontend Project.

// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

'use client'
import { StatusCodes } from 'http-status-codes'
import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
    ConfigurationContainers,
    ProcessedUiConfig,
    parseRawUiConfig,
    UIConfigKeys,
    UiConfiguration,
} from '@/object-types'
import ApiUtils from '@/utils/api/authenticatedApi.util'
import { dispatchSessionExpiredEvent } from '@/utils/sessionExpiry.utils'
import { useLocalStorage } from './index'

interface CachedUiConfig {
    data: ProcessedUiConfig
    timestamp: number
}

export function useUiConfig() {
    const [processedConfig, setProcessedConfig] = useLocalStorage<CachedUiConfig | null>('uiConfig', null)
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [liveCustomizationUpdates, setLiveCustomizationUpdates] = useState<boolean | null>(null)
    const liveUpdatesRef = useRef<boolean | null>(null)
    const fetchSequence = useRef(0)
    const { status } = useSession()
    const apiEndpoint = `configurations/container/${ConfigurationContainers.UI_CONFIGURATION}`
    const hasFetchedRef = useRef(false)

    const CACHE_TTL = 15 * 60 * 1000

    const isConfigExpired = useCallback(() => {
        if (!processedConfig || !processedConfig.timestamp) return true
        return Date.now() - processedConfig.timestamp > CACHE_TTL
    }, [
        processedConfig,
    ])

    const fetchAndProcessUiConfig = useCallback(
        async (force = false, adoptMode = false) => {
            if (status !== 'authenticated') {
                setIsLoading(false)
                return
            }

            if (!force && processedConfig && !isConfigExpired()) {
                setIsLoading(false)
                return
            }

            if (!force && hasFetchedRef.current) {
                return
            }

            const firstFetch = !hasFetchedRef.current
            const sequence = ++fetchSequence.current
            setIsLoading(true)
            hasFetchedRef.current = true
            try {
                const response = await ApiUtils.GET(apiEndpoint)
                if (sequence !== fetchSequence.current) return
                if (response.status == StatusCodes.OK) {
                    const rawData = (await response.json()) as UiConfiguration
                    if (sequence !== fetchSequence.current) return
                    const processedData = parseRawUiConfig(rawData)
                    if (firstFetch || adoptMode || liveUpdatesRef.current !== false) {
                        const live = processedData[UIConfigKeys.UI_CUSTOMIZATION_LIVE_UPDATES]
                        liveUpdatesRef.current = live
                        setLiveCustomizationUpdates(live)
                    }
                    setProcessedConfig({
                        data: processedData,
                        timestamp: Date.now(),
                    })
                } else if (response.status == StatusCodes.UNAUTHORIZED) {
                    dispatchSessionExpiredEvent()
                } else {
                    if (firstFetch) setProcessedConfig(null)
                    ApiUtils.reportError(new Error(`Unable to load UI configuration (${response.status})`))
                }
            } catch (error) {
                if (sequence === fetchSequence.current) {
                    if (firstFetch) setProcessedConfig(null)
                    ApiUtils.reportError(error)
                }
            } finally {
                if (sequence === fetchSequence.current) setIsLoading(false)
            }
        },
        [
            status,
            processedConfig,
            isConfigExpired,
            setProcessedConfig,
        ],
    )
    const refreshConfigRef = useRef(fetchAndProcessUiConfig)
    useEffect(() => {
        if (status === 'authenticated' && !hasFetchedRef.current) {
            fetchAndProcessUiConfig(true)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        status,
    ])

    useEffect(() => {
        refreshConfigRef.current = fetchAndProcessUiConfig
    }, [
        fetchAndProcessUiConfig,
    ])

    useEffect(() => {
        if (status !== 'authenticated' || liveCustomizationUpdates !== true) return

        const controller = new AbortController()
        let reconnectTimer: ReturnType<typeof setTimeout> | undefined
        let reconnectDelay = 3000
        const connect = async () => {
            try {
                const response = await ApiUtils.GET('configurations/ui-customization/events', controller.signal, {
                    Accept: 'text/event-stream',
                })
                if (response.status === StatusCodes.UNAUTHORIZED) {
                    dispatchSessionExpiredEvent()
                    return
                }
                if (!response.ok || !response.body) {
                    throw new Error(`Unable to subscribe to UI configuration events (${response.status})`)
                }
                const reader = response.body.getReader()
                const decoder = new TextDecoder()
                let buffer = ''
                while (!controller.signal.aborted) {
                    const { value, done } = await reader.read()
                    if (done) break
                    buffer += decoder.decode(value, {
                        stream: true,
                    })
                    const blocks = buffer.split(/\r?\n\r?\n/)
                    buffer = blocks.pop() ?? ''
                    for (const block of blocks) {
                        const name = block
                            .split(/\r?\n/)
                            .find((line) => line.startsWith('event:'))
                            ?.slice(6)
                            .trim()
                        if (name === 'connected' || name === 'ui-config-changed') {
                            void refreshConfigRef.current(true)
                        }
                    }
                }
                reconnectDelay = 3000
            } catch (error) {
                if (!controller.signal.aborted) {
                    ApiUtils.reportError(error)
                    reconnectDelay = Math.min(reconnectDelay * 2, 30000)
                }
            }
            if (!controller.signal.aborted) reconnectTimer = setTimeout(() => void connect(), reconnectDelay)
        }

        void connect()
        return () => {
            controller.abort()
            if (reconnectTimer) clearTimeout(reconnectTimer)
        }
    }, [
        status,
        liveCustomizationUpdates,
    ])

    useEffect(() => {
        const intervalId = setInterval(() => {
            if (status === 'authenticated' && isConfigExpired()) {
                fetchAndProcessUiConfig(true)
            }
        }, CACHE_TTL)

        return () => clearInterval(intervalId)
    }, [
        status,
        fetchAndProcessUiConfig,
        isConfigExpired,
    ])

    return {
        config: processedConfig?.data || null,
        isLoading,
        liveCustomizationUpdates,
        refreshConfig: (adoptMode = false) => fetchAndProcessUiConfig(true, adoptMode),
    }
}

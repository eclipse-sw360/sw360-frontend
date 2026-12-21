// This program and the accompanying materials are made
// available under the terms of the Eclipse Public License 2.0
// which is available at https://www.eclipse.org/legal/epl-2.0/

// SPDX-License-Identifier: EPL-2.0
// License-Filename: LICENSE

export interface NavigationClickEvent {
    button: number
    metaKey: boolean
    ctrlKey: boolean
    shiftKey: boolean
    altKey: boolean
}

export function canNavigateBack(historyLength: number, referrer = '', currentOrigin = ''): boolean {
    if (!Number.isFinite(historyLength) || historyLength <= 1) {
        return false
    }
    if (historyLength > 2) {
        return true
    }
    return currentOrigin !== '' && referrer.startsWith(currentOrigin)
}

export function isPlainPrimaryClick(event: NavigationClickEvent): boolean {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

export function shouldUseHistoryBack(
    event: NavigationClickEvent,
    historyLength: number,
    referrer = '',
    currentOrigin = '',
): boolean {
    return isPlainPrimaryClick(event) && canNavigateBack(historyLength, referrer, currentOrigin)
}

import React from 'react';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ErVeilederContext } from '../../Provider';
import useSidetittel from './useSidetittel';

const wrapper = (erVeileder: boolean) => {
    return ({ children }: { children: React.ReactNode }) => (
        <ErVeilederContext.Provider value={erVeileder}>{children}</ErVeilederContext.Provider>
    );
};

describe('useSidetittel', () => {
    beforeEach(() => {
        document.title = 'Aktivitetsplan';
    });

    afterEach(() => {
        document.title = '';
    });

    it('setter sidetittel for bruker', () => {
        renderHook(() => useSidetittel('Mitt mål'), { wrapper: wrapper(false) });
        expect(document.title).toBe('Mitt mål - Aktivitetsplan');
    });

    it('endrer ikke sidetittel for veileder', () => {
        document.title = 'Modia';
        renderHook(() => useSidetittel('Mitt mål'), { wrapper: wrapper(true) });
        expect(document.title).toBe('Modia');
    });

    it('endrer ikke sidetittel uten tittel', () => {
        renderHook(() => useSidetittel(undefined), { wrapper: wrapper(false) });
        expect(document.title).toBe('Aktivitetsplan');
    });

    it('tilbakestiller sidetittel når komponenten fjernes', () => {
        const { unmount } = renderHook(() => useSidetittel('Mitt mål'), { wrapper: wrapper(false) });
        expect(document.title).toBe('Mitt mål - Aktivitetsplan');

        unmount();
        expect(document.title).toBe('Aktivitetsplan');
    });
});

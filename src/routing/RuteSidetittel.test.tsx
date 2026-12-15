import React from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { ErVeilederContext } from '../Provider';
import { gitt } from '../testUtils/store/mockStoreBuilder';
import { MoteAktivitet, VeilarbAktivitetType } from '../datatypes/internAktivitetTypes';
import { AktivitetsId } from '../datatypes/brandedTypes';
import { aktivVeilarbOppfolgingMockPeriode } from '../testUtils/store/defaultInitialStore';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { WrappedHovedside } from '../testUtils/WrappedHovedside';
import RuteSidetittel from './RuteSidetittel';

const renderSidetittel = (erVeileder: boolean, handle?: { sidetittel: string }) => {
    const router = createMemoryRouter([{ path: '/', element: <RuteSidetittel />, handle }]);
    return render(
        <ErVeilederContext.Provider value={erVeileder}>
            <Provider store={gitt().createStore()}>
                <RouterProvider router={router} />
            </Provider>
        </ErVeilederContext.Provider>,
    );
};

describe('Sidetittel', () => {
    beforeEach(() => {
        document.title = 'Aktivitetsplan';
    });

    afterEach(() => {
        document.title = '';
    });

    it('setter sidetittel for bruker', async () => {
        renderSidetittel(false, { sidetittel: 'Mitt mål' });
        await waitFor(() => expect(document.title).toBe('Mitt mål - Aktivitetsplan'));
    });

    it('endrer ikke sidetittel for veileder', () => {
        document.title = 'Modia';
        renderSidetittel(true, { sidetittel: 'Mitt mål' });
        expect(document.title).toBe('Modia');
    });

    it('endrer ikke sidetittel uten tittel', () => {
        renderSidetittel(false);
        expect(document.title).toBe('Aktivitetsplan');
    });

    it('Setter sidetittel til aktivitetens tittel når bruker åpner en aktivitet', async () => {
        const aktivitet = {
            tittel: 'Aktivitet tittel',
            type: VeilarbAktivitetType.EGEN_AKTIVITET_TYPE,
            id: '1' as AktivitetsId,
            oppfolgingsperiodeId: aktivVeilarbOppfolgingMockPeriode.id,
            avtalt: false,
        } as unknown as MoteAktivitet;

        const store = gitt().aktiviteter.medAktivitet(aktivitet).createStore();
        const routeRef: { current: ReturnType<typeof createMemoryRouter> | undefined } = { current: undefined };
        render(<WrappedHovedside store={store} routerRef={routeRef} />);

        await act(() => routeRef.current!.navigate('/aktivitet/vis/1'));

        await waitFor(() => expect(document.title).toBe('Aktivitet tittel - Aktivitetsplan'));
    });

    it('tilbakestiller sidetittel når komponenten fjernes', async () => {
        const { unmount } = renderSidetittel(false, { sidetittel: 'Mitt mål' });
        await waitFor(() => expect(document.title).toBe('Mitt mål - Aktivitetsplan'));

        unmount();
        await waitFor(() => expect(document.title).toBe('Aktivitetsplan'));
    });
});
